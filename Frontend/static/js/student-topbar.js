(function () {
  'use strict';

  const STORAGE_KEY = 'pdp_student_topbar_v2';
  const FALLBACK_IMAGE = 'static/img/avatars/student-custom.webp';
  // Backend'dan ma’lumot kelmaguncha ko‘rinadigan neytral qiymatlar.
  const DEFAULT_DATA = {
    fullName: 'O‘quvchi',
    groupName: '',
    courseName: '',
    image: FALLBACK_IMAGE,
    avatar: 'O‘'
  };

  function safeParse(value) {
    try { return JSON.parse(value); } catch (error) { return null; }
  }

  function initials(name) {
    return String(name || 'O‘quvchi')
      .trim().split(/\s+/).filter(Boolean).slice(0, 2)
      .map((part) => part.charAt(0)).join('').toUpperCase() || 'O‘';
  }

  function identity() {
    return window.PDPApi?.identity?.get?.() || null;
  }

  function normalize(payload) {
    const root = payload && payload.data ? payload.data : (payload || {});
    const student = root.student || root;
    const course = root.course || {};
    const cached = identity() || {};
    // Ustuvorlik: joriy payload → keshlangan identity → neytral fallback.
    const rawName = student.full_name || student.fullName || student.name || '';
    const fullName = (rawName && rawName !== DEFAULT_DATA.fullName ? rawName : '') || cached.full_name || DEFAULT_DATA.fullName;
    const groupName = student.group_name || student.groupName || student.group || root.groupName || cached.group_name || DEFAULT_DATA.groupName;
    const courseName = course.name || root.course_name || root.courseName || student.course_name || cached.course_name || DEFAULT_DATA.courseName;
    const image = student.image || student.avatar_url || root.image || cached.image || window.KTAuth?.avatarSource?.() || FALLBACK_IMAGE;
    const avatar = student.avatar || root.avatar || cached.avatar || initials(fullName);
    return { fullName, groupName, courseName, image, avatar };
  }

  function readStoredData() {
    try {
      const stored = safeParse(localStorage.getItem(STORAGE_KEY));
      return stored && typeof stored === 'object' ? normalize(stored) : null;
    } catch (error) {
      return null;
    }
  }

  let currentData = readStoredData() || normalize({});

  function setText(selector, value) {
    document.querySelectorAll(selector).forEach((element) => { element.textContent = value; });
  }

  function setAvatar(data) {
    document.querySelectorAll('.sp-topbar .tb-avatar-shell').forEach((shell) => {
      const image = shell.querySelector('img');
      const fallback = shell.querySelector('.tb-avatar-fallback');
      if (fallback) {
        fallback.textContent = data.avatar || initials(data.fullName);
        fallback.hidden = false;
      }
      if (!image) return;

      let fallbackTried = false;
      image.hidden = false;
      image.onload = function () {
        image.hidden = false;
        if (fallback) fallback.hidden = true;
      };
      image.onerror = function () {
        if (!fallbackTried && image.getAttribute('src') !== FALLBACK_IMAGE) {
          fallbackTried = true;
          image.src = FALLBACK_IMAGE;
          return;
        }
        image.hidden = true;
        if (fallback) fallback.hidden = false;
      };
      image.src = data.image || FALLBACK_IMAGE;
    });
  }

  function render(payload) {
    if (payload) currentData = { ...currentData, ...normalize(payload) };
    currentData = { ...currentData, ...normalize(currentData) };
    setText('.sp-topbar .tb-name', currentData.fullName);
    const level = [currentData.groupName, currentData.courseName].filter(Boolean).join(' • ');
    setText('.sp-topbar .tb-level', level || 'PDP Junior o‘quvchisi');
    setAvatar(currentData);
  }

  function setData(payload, options) {
    const persist = !options || options.persist !== false;
    currentData = { ...DEFAULT_DATA, ...normalize(payload) };
    if (persist) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(currentData)); } catch (error) { /* no-op */ }
    }
    render();
    return { ...currentData };
  }


  function initGlobalControls() {
    window.PDPGlobalControls?.mount?.();
    window.PDPGlobalControls?.refresh?.();
  }

  window.PDPStudentTopbar = {
    render,
    setData,
    getData: function () { return { ...currentData }; }
  };

  window.addEventListener('storage', function (event) {
    if (event.key !== STORAGE_KEY || !event.newValue) return;
    const next = safeParse(event.newValue);
    if (!next) return;
    currentData = { ...DEFAULT_DATA, ...normalize(next) };
    render();
  });

  document.addEventListener('pdp:student-data', function (event) {
    if (event.detail) setData(event.detail);
  });

  document.addEventListener('pdp:avatar-changed', function () { render(); });
  document.addEventListener('pdp:identity-changed', function () {
    // Backend identity yangilandi — placeholder qiymatlar o‘rniga uni olamiz.
    currentData = normalize({});
    render();
  });
  document.addEventListener('pdp:settings-changed', function () { window.PDPGlobalControls?.refresh?.(); });
  window.addEventListener('storage', function (event) {
    if (event.key === window.KTSettings?.KEY) window.PDPGlobalControls?.refresh?.();
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { initGlobalControls(); render(); });
  else { initGlobalControls(); render(); }
})();
