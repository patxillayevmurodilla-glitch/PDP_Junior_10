(function () {
  'use strict';

  // Reyting faqat backend (/api/ranking, /api/student/ranking/me) dan olinadi.

  const PAGE_SIZE = 5;
  const state = { scope: 'all', period: 'total', context: '', query: '', visibleCount: PAGE_SIZE };
  const elements = {};
  let students = [];
  let currentStudentId = '';
  let apiRank = null; // backend bergan haqiqiy o‘rin (to‘liq ro‘yxat bo‘yicha)

  function optionalNumber(...values) {
    const value = values.find((item) => item !== undefined && item !== null && item !== '' && Number.isFinite(Number(item)));
    return value === undefined ? null : Number(value);
  }

  function firstNumber(...values) {
    return optionalNumber(...values) ?? 0;
  }

  function normalizeStudent(item) {
    return {
      id: String(item.id || ''),
      name: String(item.name || 'O‘quvchi'),
      course: String(item.course || 'Kurs'),
      branch: String(item.branch || 'PDP Junior'),
      mentor: String(item.mentor || ''),
      avatar: String(item.avatar || 'static/img/avatars/student-custom.webp'),
      totalPoints: firstNumber(item.totalPoints, item.total_points, item.points, item.total_coin, item.coins, item.balance, item.score),
      monthlyPoints: firstNumber(item.monthlyPoints, item.monthly_points, item.month_points, item.monthly_score),
      streak: Number(item.streak || 0),
      level: String(item.level || '')
    };
  }

  const contexts={course:new Set(),branch:new Set()};
  let latest=0;
  async function loadRanking() {
    const stamp=++latest;
    if (!window.PDPApi) return;
    const params = { scope: state.scope, period: state.period, context: state.context, q: state.query };
    try {
      const [rankingPayload, mePayload] = await Promise.all([
        window.PDPApi.public.ranking(params),
        window.PDPApi.student.rankingMe(params).catch(() => null)
      ]);
      if(stamp!==latest)return;
      students = (rankingPayload?.data?.students || []).map(normalizeStudent);
      students.forEach(s=>{contexts.course.add(s.course);contexts.branch.add(s.branch)});
      elements.empty.textContent='O‘quvchi topilmadi';
      const mine = mePayload?.data?.student ? normalizeStudent(mePayload.data.student) : null;
      apiRank = Number(mePayload?.data?.rank) > 0 ? Number(mePayload.data.rank) : null;
      currentStudentId = mine?.id || '';
      if (mine) {
        const currentIndex = students.findIndex((item) => item.id === mine.id);
        if (currentIndex >= 0) students[currentIndex] = { ...students[currentIndex], ...mine };
        else students.push({ ...mine, isOutsideList: true });
        window.PDPApi.identity?.set?.({ full_name: mine.name, group_name: mine.level, course_name: mine.course, branch_name: mine.branch, image: mine.avatar });
      }
      elements.empty.hidden = true;
      render();
    } catch (error) {
      if(stamp!==latest)return;
      students = [];
      render();
      elements.empty.textContent = error.message || 'Reytingni yuklab bo‘lmadi.';
      elements.empty.hidden = false;
    }
  }

  function scoreOf(student) {
    return state.period === 'month' ? student.monthlyPoints : student.totalPoints;
  }

  function formatNumber(value) {
    return Number(value || 0).toLocaleString('uz-UZ');
  }

  function uniqueValues(key) {
    return Array.from(new Set(students.map((item) => item[key]))).sort((a, b) => a.localeCompare(b, 'uz'));
  }

  function defaultContext(scope) {
    const current = students.find((student) => student.id === currentStudentId);
    if (scope === 'course') return current ? current.course : (students[0]?.course || '');
    if (scope === 'branch') return current ? current.branch : (students[0]?.branch || '');
    return '';
  }

  function syncContextControl() {
    const visible = state.scope !== 'all';
    elements.contextWrap.hidden = !visible;
    elements.toolbar.classList.toggle('has-context', visible);
    if (!visible) {
      state.context = '';
      return;
    }
    const key = state.scope === 'course' ? 'course' : 'branch';
    const label = state.scope === 'course' ? 'Yo‘nalishni tanlang' : 'Filialni tanlang';
    elements.contextLabel.textContent = label;
    const options = Array.from(contexts[key]).sort((a,b)=>a.localeCompare(b,'uz'));
    if (!state.context || !options.includes(state.context)) state.context = defaultContext(state.scope);
    elements.contextSelect.replaceChildren(...options.map((value) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = value;
      option.selected = value === state.context;
      return option;
    }));
  }

  function filteredStudents() {
    const query = state.query.trim().toLocaleLowerCase('uz');
    const key = state.scope === 'course' ? 'course' : state.scope === 'branch' ? 'branch' : '';
    return students
      .filter((student) => !key || student[key] === state.context)
      .filter((student) => !query || `${student.name} ${student.course} ${student.branch}`.toLocaleLowerCase('uz').includes(query))
      .sort((a, b) => scoreOf(b) - scoreOf(a) || b.monthlyPoints - a.monthlyPoints || a.name.localeCompare(b.name, 'uz'));
  }

  function scopeCopy() {
    if (state.scope === 'course') return `${state.context} yo‘nalishida`;
    if (state.scope === 'branch') return `${state.context} filialida`;
    return 'Umumiy reytingda';
  }

  function createPodiumCard(student, rank) {
    const card = document.createElement('article');
    const rankClass = rank === 1 ? 'is-first' : rank === 2 ? 'is-second' : 'is-third';
    card.className = `podium-card ${rankClass}`;
    card.style.animationDelay = `${rank * 80}ms`;

    const avatarWrap = document.createElement('div');
    avatarWrap.className = 'podium-avatar-wrap';

    const image = document.createElement('img');
    image.className = 'podium-avatar';
    image.decoding = 'async';
    image.src = student.avatar;
    image.alt = `${student.name} rasmi`;

    const rankBadge = document.createElement('span');
    rankBadge.className = 'podium-rank';
    rankBadge.textContent = String(rank);

    const medal = document.createElement('span');
    medal.className = 'podium-medal';
    medal.setAttribute('aria-hidden', 'true');
    medal.textContent = rank === 1 ? '★' : rank === 2 ? '◆' : '●';

    avatarWrap.append(image, rankBadge, medal);

    if (rank === 1) {
      const crown = document.createElement('span');
      crown.className = 'podium-crown';
      crown.setAttribute('aria-hidden', 'true');
      crown.textContent = '👑';
      avatarWrap.appendChild(crown);
    }

    const name = document.createElement('h4');
    name.textContent = student.name;
    const meta = document.createElement('p');
    meta.className = 'podium-meta';
    meta.textContent = `${student.course} • ${student.branch}`;
    const points = document.createElement('div');
    points.className = 'podium-points';
    points.innerHTML = `<span aria-hidden="true">⚡</span><strong>${formatNumber(scoreOf(student))}</strong> ball`;
    card.append(avatarWrap, name, meta, points);
    return card;
  }

  function renderPodium(list) {
    elements.podium.replaceChildren();
    const top = list.slice(0, 3);
    if (!top.length) return;
    const visualOrder = top.length === 3 ? [top[1], top[0], top[2]] : top;
    visualOrder.forEach((student) => {
      const rank = top.indexOf(student) + 1;
      elements.podium.appendChild(createPodiumCard(student, rank));
    });
  }

  function displayRank(student, index) {
    // O‘quvchi TOP ro‘yxatdan tashqarida bo‘lsa, backend bergan haqiqiy o‘rin ko‘rsatiladi.
    if (student.id === currentStudentId && student.isOutsideList && apiRank && state.scope === 'all' && !state.query) return apiRank;
    return index + 1;
  }

  function createRankingRow(student, index, isPinnedCurrent = false) {
    const row = document.createElement('article');
    row.className = `ranking-row${student.id === currentStudentId ? ' is-current' : ''}${isPinnedCurrent ? ' is-pinned-current' : ''}`;
    row.style.animationDelay = `${Math.min(index, 12) * 28}ms`;

    const studentCell = document.createElement('div');
    studentCell.className = 'ranking-student';

    const avatarBlock = document.createElement('div');
    avatarBlock.className = 'ranking-avatar-block';
    const position = document.createElement('div');
    position.className = 'ranking-position';
    const positionBadge = document.createElement('span');
    positionBadge.textContent = String(displayRank(student, index));
    position.appendChild(positionBadge);
    const image = document.createElement('img');
    image.loading = 'lazy';
    image.decoding = 'async';
    image.src = student.avatar;
    image.alt = '';
    avatarBlock.append(position, image);

    const copy = document.createElement('div');
    copy.className = 'ranking-student-copy';
    const name = document.createElement('strong');
    name.textContent = student.name;
    if (student.id === currentStudentId) {
      const you = document.createElement('span');
      you.className = 'ranking-you';
      you.textContent = 'Siz';
      name.appendChild(you);
    }
    const meta = document.createElement('small');
    meta.textContent = [student.level, student.streak > 0 ? `${student.streak} kunlik faollik` : ''].filter(Boolean).join(' • ') || student.branch;
    copy.append(name, meta);
    studentCell.append(avatarBlock, copy);

    const course = document.createElement('span');
    course.className = 'ranking-chip course';
    course.textContent = student.course;
    const branch = document.createElement('span');
    branch.className = 'ranking-chip branch';
    branch.textContent = student.branch;
    const score = document.createElement('div');
    score.className = 'ranking-score';
    const scoreValue = document.createElement('strong');
    scoreValue.textContent = `${formatNumber(scoreOf(student))} ball`;
    const scoreHint = document.createElement('small');
    scoreHint.textContent = state.period === 'month' ? 'so‘nggi 30 kun' : `+${formatNumber(student.monthlyPoints)} bu oy`;
    score.append(scoreValue, scoreHint);
    row.append(studentCell, course, branch, score);
    return row;
  }

  function updatePersonal(list) {
    const fullList = students
      .filter((student) => state.scope === 'all' || student[state.scope] === state.context)
      .sort((a, b) => scoreOf(b) - scoreOf(a));
    const currentIndex = fullList.findIndex((student) => student.id === currentStudentId);
    const current = students.find((student) => student.id === currentStudentId);
    const rank = (state.scope === 'all' && !state.query && apiRank) ? apiRank : (currentIndex >= 0 ? currentIndex + 1 : null);
    elements.personalRank.textContent = rank ? `${rank}-o‘rin` : '—';
    elements.personalPoints.textContent = current ? formatNumber(scoreOf(current)) : '0';
    elements.personalScope.textContent = scopeCopy();
    elements.podiumEyebrow.textContent = `${state.period === 'month' ? 'Oxirgi oy' : 'Barcha vaqt'} • ${scopeCopy()}`;
    elements.count.textContent = `${list.length} o‘quvchi`;
  }

  function render() {
    syncContextControl();
    const list = filteredStudents();
    renderPodium(list);
    const currentIndex = list.findIndex((student) => student.id === currentStudentId);
    const showPinnedCurrent = currentIndex >= state.visibleCount;
    const currentStudent = showPinnedCurrent ? list[currentIndex] : null;
    const regularStudents = showPinnedCurrent
      ? list.filter((student) => student.id !== currentStudentId)
      : list;
    const visibleStudents = regularStudents.slice(0, state.visibleCount);
    const rows = visibleStudents.map((student) => createRankingRow(student, list.indexOf(student)));
    if (currentStudent) {
      rows.push(createRankingRow(currentStudent, currentIndex, true));
    }
    elements.list.replaceChildren(...rows);
    elements.empty.hidden = Boolean(list.length);
    elements.list.hidden = !list.length;
    const remainingCount = Math.max(0, regularStudents.length - visibleStudents.length);
    elements.loadMoreWrap.hidden = remainingCount === 0;
    elements.loadMore.textContent = `Yana ${Math.min(PAGE_SIZE, remainingCount)} ta o‘quvchini ko‘rsatish`;
    updatePersonal(list);
  }

  function setActiveButton(container, key, value) {
    container.querySelectorAll('button').forEach((button) => {
      const active = button.dataset[key] === value;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
    });
  }

  function bindEvents() {
    elements.scopeTabs.addEventListener('click', (event) => {
      const button = event.target.closest('[data-scope]');
      if (!button) return;
      state.scope = button.dataset.scope;
      state.context = defaultContext(state.scope);
      state.visibleCount = PAGE_SIZE;
      setActiveButton(elements.scopeTabs, 'scope', state.scope);
      loadRanking();
    });
    elements.periodTabs.addEventListener('click', (event) => {
      const button = event.target.closest('[data-period]');
      if (!button) return;
      state.period = button.dataset.period;
      state.visibleCount = PAGE_SIZE;
      setActiveButton(elements.periodTabs, 'period', state.period);
      loadRanking();
    });
    elements.contextSelect.addEventListener('change', () => {
      state.context = elements.contextSelect.value;
      state.visibleCount = PAGE_SIZE;
      loadRanking();
    });
    let searchTimer = 0;
    elements.search.addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = window.setTimeout(() => {
        state.query = elements.search.value;
        state.visibleCount = PAGE_SIZE;
        loadRanking();
      }, 120);
    });
    elements.loadMore.addEventListener('click', () => {
      state.visibleCount += PAGE_SIZE;
      render();
    });
  }

  function init() {
    elements.toolbar = document.getElementById('ranking-toolbar');
    elements.scopeTabs = document.getElementById('ranking-scope-tabs');
    elements.periodTabs = document.getElementById('ranking-period-tabs');
    elements.contextWrap = document.getElementById('ranking-context-filter');
    elements.contextLabel = document.getElementById('ranking-context-label');
    elements.contextSelect = document.getElementById('ranking-context-select');
    elements.search = document.getElementById('ranking-search-input');
    elements.podium = document.getElementById('ranking-podium');
    elements.list = document.getElementById('ranking-list');
    elements.empty = document.getElementById('ranking-empty');
    elements.count = document.getElementById('ranking-count');
    elements.loadMoreWrap = document.getElementById('ranking-load-more-wrap');
    elements.loadMore = document.getElementById('ranking-load-more');
    elements.personalRank = document.getElementById('personal-rank');
    elements.personalPoints = document.getElementById('personal-points');
    elements.personalScope = document.getElementById('personal-scope');
    elements.podiumEyebrow = document.getElementById('podium-eyebrow');
    if (!elements.list) return;
    bindEvents();
    loadRanking();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
