(function () {
  'use strict';

  const A = 'static/img/avatars/';

  // API'dan kelgan matn HTML sifatida emas, oddiy matn sifatida chiqishi uchun.
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));
  }

  // Faqat http(s), nisbiy va data:image manzillar — `javascript:` kabi sxemalar o‘tmaydi.
  function safeSrc(value) {
    const raw = String(value || '').trim();
    if (!raw) return '';
    if (/^data:image\//i.test(raw)) return raw;
    if (/^[a-z][a-z0-9+.-]*:/i.test(raw) && !/^https?:/i.test(raw)) return '';
    return raw;
  }
  const DEFAULT_MONTH = '';
  const VIEW_META = {
    all: {
      eyebrow: 'Tanlangan oy natijalari',
      title: 'Umumiy oy qahramonlari',
      count: count => `${count} qahramon`,
      summaryLabel: 'umumiy qahramon',
      note: 'Umumiy natija bo‘yicha'
    },
    directions: {
      eyebrow: 'Har bir kursning yetakchisi',
      title: 'Yo‘nalish qahramonlari',
      count: count => `${count} qahramon`,
      summaryLabel: 'yo‘nalish qahramoni',
      note: 'Har bir yo‘nalish bo‘yicha'
    },
    branches: {
      eyebrow: 'Filiallar faxri',
      title: 'Filial qahramonlari',
      count: count => `${count} filial`,
      summaryLabel: 'filial qahramoni',
      note: 'Har bir filial bo‘yicha'
    }
  };

  let MONTHS=[{id:'',label:'—',short:'—',featured:[],directions:[],branches:[]}];
  const state = {month: DEFAULT_MONTH, view: 'all', query: ''};
  const ui = {};
  const carousel = {index: 0, perView: 4, maxIndex: 0};
  const courseClass = course => course.toLocaleLowerCase('uz').replace(/[^a-z]/g, '');
  const matches = hero => !state.query || `${hero.name} ${hero.course} ${hero.branch} ${hero.mentor} ${hero.category || ''}`.toLocaleLowerCase('uz').includes(state.query);

  function monthData() {
    return MONTHS.find(month => month.id === state.month) || MONTHS.find(month => month.id === DEFAULT_MONTH) || MONTHS[0];
  }

  function activeHeroes(month) {
    if (state.view === 'directions') return month.directions.filter(matches);
    if (state.view === 'branches') return month.branches.filter(matches);
    return month.featured.filter(matches);
  }

  function viewConfig() {
    return VIEW_META[state.view] || VIEW_META.all;
  }

  function monthOption(month, index) {
    const button = document.createElement('button');
    button.type = 'button';
    button.role = 'option';
    button.dataset.month = month.id;
    button.className = month.id === state.month ? 'is-active' : '';
    button.setAttribute('aria-selected', String(month.id === state.month));
    button.tabIndex = month.id === state.month ? 0 : -1;
    button.innerHTML = `<span>${String(index + 1).padStart(2, '0')}</span><strong>${esc(month.short)}</strong>`;
    return button;
  }

  function heroCard(hero) {
    const cls = courseClass(hero.course);
    const chipLabel = state.view === 'branches' ? hero.category : hero.course;
    const chipClass = state.view === 'branches' ? 'branch' : cls;
    const card = document.createElement('article');
    card.className = 'hero-general-card';
    card.dataset.course = hero.course;
    card.innerHTML = `
      <div class="hero-general-top"><span class="hero-general-badge"><i aria-hidden="true">★</i> Oy qahramoni</span><span class="hero-course-chip ${esc(chipClass)}">${esc(chipLabel)}</span></div>
      <div class="hero-general-person"><img src="${esc(safeSrc(hero.image))}" alt="${esc(hero.name)}"/><div><h4>${esc(hero.name)}</h4><p>${esc(hero.branch)} filiali</p></div></div>
      <div class="hero-general-details">
        <div><span>Filial</span><strong>${esc(hero.branch)}</strong></div>
        <div><span>Yo‘nalish</span><strong>${esc(hero.course)}</strong></div>
        <div><span>Ustoz</span><strong>${esc(hero.mentor)}</strong></div>
      </div>`;
    return card;
  }

  function getHeroesPerView() {
    const width = window.innerWidth || document.documentElement.clientWidth || 1280;
    if (width < 620) return 1;
    if (width < 900) return 2;
    if (width < 1180) return 3;
    return 4;
  }

  function renderHeroesDots(totalPages) {
    if (!ui.pagination) return;
    const pages = Math.max(1, totalPages);
    ui.pagination.innerHTML = Array.from({length: pages}, (_, index) => (
      `<button type="button" class="${index === carousel.index ? 'active' : ''}" aria-label="${index + 1}-sahifa" aria-current="${index === carousel.index ? 'true' : 'false'}" data-heroes-page="${index}"></button>`
    )).join('');
    ui.pagination.style.display = pages > 1 ? 'flex' : 'none';
    ui.pagination.querySelectorAll('[data-heroes-page]').forEach(button => {
      button.addEventListener('click', () => updateHeroesCarousel(Number(button.dataset.heroesPage)));
    });
  }

  function updateHeroesCarousel(requestedIndex = carousel.index) {
    const root = ui.carousel;
    const viewport = ui.viewport;
    const track = ui.track;
    if (!root || !viewport || !track) return;

    const cards = [...track.querySelectorAll('.hero-general-card')];
    if (!cards.length) {
      root.classList.add('is-static');
      if (ui.prev) ui.prev.disabled = true;
      if (ui.next) ui.next.disabled = true;
      renderHeroesDots(1);
      return;
    }

    const perView = Math.min(getHeroesPerView(), cards.length);
    const gap = parseFloat(window.getComputedStyle(track).gap || '16') || 16;
    const viewportStyle = window.getComputedStyle(viewport);
    const paddingLeft = parseFloat(viewportStyle.paddingLeft || '0') || 0;
    const paddingRight = parseFloat(viewportStyle.paddingRight || '0') || 0;
    const contentWidth = Math.max(0, (viewport.clientWidth || root.clientWidth || 0) - paddingLeft - paddingRight);
    const available = Math.max(220, contentWidth - gap * (perView - 1));
    const cardWidth = Math.max(220, Math.floor((available / perView) * 100) / 100);

    cards.forEach(card => {
      const widthValue = `${cardWidth}px`;
      card.style.setProperty('width', widthValue, 'important');
      card.style.setProperty('min-width', widthValue, 'important');
      card.style.setProperty('max-width', widthValue, 'important');
      card.style.setProperty('flex', `0 0 ${widthValue}`, 'important');
    });

    carousel.perView = perView;
    carousel.maxIndex = Math.max(0, cards.length - perView);
    carousel.index = Math.max(0, Math.min(carousel.maxIndex, requestedIndex));

    const rawOffset = carousel.index * (cardWidth + gap);
    const trackWidth = cards.length * cardWidth + Math.max(0, cards.length - 1) * gap;
    const maxOffset = Math.max(0, trackWidth - contentWidth);
    const offset = Math.min(rawOffset, maxOffset);
    track.style.transform = `translate3d(${-offset}px,0,0)`;

    const visibleStart = carousel.index;
    const visibleEnd = Math.min(cards.length - 1, carousel.index + perView - 1);
    const featured = visibleStart + Math.floor((visibleEnd - visibleStart) / 2);
    cards.forEach((card, index) => {
      const visible = index >= visibleStart && index <= visibleEnd;
      card.classList.toggle('is-visible', visible);
      card.classList.toggle('is-featured', index === featured && visible);
      card.setAttribute('aria-hidden', visible ? 'false' : 'true');
      card.tabIndex = visible ? 0 : -1;
    });

    root.classList.toggle('is-static', carousel.maxIndex === 0);
    if (ui.prev) ui.prev.disabled = carousel.index === 0;
    if (ui.next) ui.next.disabled = carousel.index === carousel.maxIndex;
    renderHeroesDots(carousel.maxIndex + 1);
  }

  function moveHeroesCarousel(direction) {
    updateHeroesCarousel(carousel.index + direction);
  }

  function updateViewTabs() {
    ui.viewTabs.querySelectorAll('[data-view]').forEach(button => {
      const active = button.dataset.view === state.view;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
    });
  }

  function updateMonthOptions() {
    ui.selectedMonth.textContent = monthData().label;
    ui.monthMenu.querySelectorAll('[data-month]').forEach(button => {
      const active = button.dataset.month === state.month;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
    });
  }

  function setMonthMenu(open) {
    ui.monthMenu.hidden = !open;
    ui.monthTrigger.setAttribute('aria-expanded', String(open));
    ui.monthPicker.classList.toggle('is-open', open);
  }

  function render() {
    const month = monthData();
    const heroes = activeHeroes(month);
    const config = viewConfig();

    ui.track.replaceChildren(...heroes.map(heroCard));
    ui.empty.hidden = heroes.length > 0;
    ui.carousel.hidden = heroes.length === 0;

    ui.eyebrow.textContent = config.eyebrow;
    ui.title.textContent = config.title;
    ui.resultCount.textContent = config.count(heroes.length);
    ui.summaryCount.textContent = heroes.length;
    ui.summaryCountLabel.textContent = config.summaryLabel;
    ui.summaryNote.textContent = config.note;
    ui.summaryMonth.textContent = month.label;

    updateMonthOptions();
    updateViewTabs();
    updateHeroesCarousel(0);
    document.title = `${month.label} oy qahramonlari — PDP JUNIOR`;
  }

  function normalizeHero(hero){
    return {...hero,image:hero.image||hero.avatar||A+'student-custom.webp',points:Number(hero.points||hero.score||0)};
  }

  let latest=0;
  async function loadHeroes(){
    const stamp=++latest;
    if(!window.PDPApi){render();return;}
    try{
      const payload=await window.PDPApi.public.heroes({month:state.month,view:state.view,q:state.query});
      if(stamp!==latest)return;
      const data=payload?.data||{};
      document.getElementById('heroes-error')?.remove();
      document.querySelector('.heroes-results-panel').hidden=false;
      if(Array.isArray(data.months)&&data.months.length){
        MONTHS=data.months.map((month,index)=>({
          ...month,
          id:month.id||month.month,
          label:month.label||month.id||`Oy ${index+1}`,
          short:month.short||month.label||month.id,
          featured:(month.featured||month.heroes||[]).map(normalizeHero),
          directions:(month.directions||[]).map(normalizeHero),
          branches:(month.branches||[]).map(normalizeHero)
        }));
        const active=data.active_month;
        if(active?.id) state.month=active.id;
        ui.monthMenu.replaceChildren(...MONTHS.map(monthOption));
      }else if(Array.isArray(data.heroes)){
        const active=monthData();
        const mapped=data.heroes.map(normalizeHero);
        if(state.view==='all') active.featured=mapped;
        else active[state.view]=mapped;
      }
     }catch(e){
      if(stamp!==latest)return;
      const box=document.querySelector('.heroes-results-panel');
      box.hidden=true;
      document.getElementById('heroes-error')?.remove();
      document.getElementById('summary-count').textContent='—';
      box.insertAdjacentHTML('beforebegin','<p id="heroes-error" role="alert" class="widget-error">Natijalar yuklanmadi. <a href="heroes.html">Qayta urinish</a></p>');
      return;
    }
    render();
  }

  function focusMonthOption(offset) {
    const options = Array.from(ui.monthMenu.querySelectorAll('[data-month]'));
    if (!options.length) return;
    const currentIndex = Math.max(0, options.indexOf(document.activeElement));
    const next = options[(currentIndex + offset + options.length) % options.length];
    options.forEach(option => { option.tabIndex = option === next ? 0 : -1; });
    next.focus();
  }

  function init() {
    ui.monthPicker = document.getElementById('heroes-month-picker');
    ui.monthTrigger = document.getElementById('heroes-month-trigger');
    ui.monthMenu = document.getElementById('heroes-month-menu');
    ui.selectedMonth = document.getElementById('heroes-selected-month');
    ui.viewTabs = document.getElementById('heroes-view-tabs');
    ui.search = document.getElementById('heroes-search-input');
    ui.track = document.getElementById('heroes-cards-track');
    ui.carousel = document.getElementById('heroesCarousel');
    ui.viewport = document.querySelector('#heroesCarousel .heroes-viewport');
    ui.prev = document.getElementById('heroesPrev');
    ui.next = document.getElementById('heroesNext');
    ui.pagination = document.getElementById('heroes-pagination');
    ui.eyebrow = document.getElementById('heroes-results-eyebrow');
    ui.title = document.getElementById('heroes-results-title');
    ui.resultCount = document.getElementById('heroes-result-count');
    ui.summaryMonth = document.getElementById('summary-month');
    ui.summaryCount = document.getElementById('summary-count');
    ui.summaryCountLabel = document.getElementById('summary-count-label');
    ui.summaryNote = document.getElementById('summary-note');
    ui.empty = document.getElementById('heroes-empty');

    if (!ui.monthMenu || !ui.viewTabs || !ui.track) return;

    ui.monthMenu.replaceChildren(...MONTHS.map(monthOption));

    ui.monthTrigger.addEventListener('click', () => {
      const willOpen = ui.monthMenu.hidden;
      setMonthMenu(willOpen);
      if (willOpen) {
        const active = ui.monthMenu.querySelector('[aria-selected="true"]');
        if (active) window.requestAnimationFrame(() => active.focus());
      }
    });

    ui.monthMenu.addEventListener('click', event => {
      const button = event.target.closest('[data-month]');
      if (!button) return;
      state.month = button.dataset.month;
      setMonthMenu(false);
      ui.monthTrigger.focus();
      loadHeroes();
    });

    ui.monthMenu.addEventListener('keydown', event => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        event.preventDefault();
        focusMonthOption(1);
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        event.preventDefault();
        focusMonthOption(-1);
      } else if (event.key === 'Escape') {
        event.preventDefault();
        setMonthMenu(false);
        ui.monthTrigger.focus();
      } else if (event.key === 'Enter' || event.key === ' ') {
        const button = event.target.closest('[data-month]');
        if (!button) return;
        event.preventDefault();
        button.click();
      }
    });

    ui.viewTabs.addEventListener('click', event => {
      const button = event.target.closest('[data-view]');
      if (!button) return;
      state.view = button.dataset.view;
      loadHeroes();
    });

    let delay;
    ui.search.addEventListener('input', () => {
      state.query = ui.search.value.trim().toLocaleLowerCase('uz');
      clearTimeout(delay);delay=setTimeout(loadHeroes,240);
    });

    if (ui.prev) ui.prev.addEventListener('click', () => moveHeroesCarousel(-1));
    if (ui.next) ui.next.addEventListener('click', () => moveHeroesCarousel(1));

    if (ui.viewport) ui.viewport.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        moveHeroesCarousel(-1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        moveHeroesCarousel(1);
      }
    });

    window.addEventListener('resize', () => updateHeroesCarousel(carousel.index), {passive: true});

    document.addEventListener('click', event => {
      if (!ui.monthPicker.contains(event.target)) setMonthMenu(false);
    });

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !ui.monthMenu.hidden) {
        setMonthMenu(false);
        ui.monthTrigger.focus();
      }
    });

    loadHeroes();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
}());
