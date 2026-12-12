(function () {
  'use strict';

  // O‘quvchi portali uchun sessiya qo‘riqchisi.
  // Autentifikatsiya faqat backend (JWT) orqali — brauzerda hech qanday
  // foydalanuvchi/parol ro‘yxati saqlanmaydi.

  const AFTER_LOGIN_KEY = 'kt_after_login';
  const API_SESSION_KEY = 'pdp_auth_result';
  const DEFAULT_AVATAR = 'static/img/avatars/student-custom.webp';
  const DEFAULT_NAME = 'O‘quvchi';
  const PORTAL_PAGES = ['dashboard.html', 'lessons.html', 'bilim.html', 'coin.html', 'shop.html', 'profile.html', 'payment.html', 'ranking.html'];

  function readJsonFrom(storage, key, fallback) {
    try {
      const raw = storage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function firstName(fullName) {
    return String(fullName || DEFAULT_NAME).trim().split(/\s+/)[0] || DEFAULT_NAME;
  }

  function getApiAuthResult() {
    return readJsonFrom(localStorage, API_SESSION_KEY, null) || readJsonFrom(sessionStorage, API_SESSION_KEY, null);
  }

  function apiValue(source, paths) {
    for (const path of paths) {
      let current = source;
      path.split('.').forEach((part) => { current = current && current[part]; });
      if (current !== undefined && current !== null && current !== '') return current;
    }
    return null;
  }

  function identity() {
    return window.PDPApi?.identity?.get?.() || null;
  }

  /**
   * Joriy o‘quvchi. Manba ustuvorligi:
   * 1) backend'dan olingan va keshlangan identity (dashboard/profile javobi),
   * 2) login javobidagi `user` obyekti,
   * 3) neytral fallback.
   */
  function currentUser() {
    const result = getApiAuthResult();
    const token = apiValue(result, ['access_token', 'access', 'accessToken', 'data.access_token', 'result.access_token']);
    if (!result || !token) return null;
    const loginUser = apiValue(result, ['user', 'data.user', 'result.user', 'profile', 'data.profile']) || {};
    const cached = identity() || {};
    const phone = String(cached.phone_number || loginUser.phone_number || loginUser.phone || result.phone_number || '');
    const name = String(cached.full_name || loginUser.full_name || loginUser.name || loginUser.first_name || '').trim();
    return {
      id: String(cached.id || loginUser.id || loginUser.user_id || phone.replace(/\D/g, '') || 'api_student'),
      name: name || DEFAULT_NAME,
      hasName: Boolean(name),
      email: String(loginUser.email || ''),
      phone,
      className: String(cached.group_name || loginUser.group_name || ''),
      courseName: String(cached.course_name || ''),
      branch: String(cached.branch_name || loginUser.branch || ''),
      avatar: String(cached.image || loginUser.image || loginUser.avatar_url || loginUser.avatar || DEFAULT_AVATAR),
      initials: String(cached.avatar || ''),
      apiAuthenticated: true
    };
  }

  function clearSession() {
    ['kt_auth_session', API_SESSION_KEY, 'pdp_student_topbar_v2', 'kt_auth_users'].forEach((key) => {
      try { localStorage.removeItem(key); } catch (error) { /* no-op */ }
      try { sessionStorage.removeItem(key); } catch (error) { /* no-op */ }
    });
    window.PDPApi?.identity?.clear?.();
  }

  function safeDestination(value) {
    return PORTAL_PAGES.includes(value) ? value : 'dashboard.html';
  }

  function takeAfterLogin() {
    let destination = 'dashboard.html';
    try {
      destination = safeDestination(localStorage.getItem(AFTER_LOGIN_KEY));
      localStorage.removeItem(AFTER_LOGIN_KEY);
    } catch (error) { /* no-op */ }
    return destination;
  }

  function logout() {
    const finish = () => {
      clearSession();
      location.href = 'login.html';
    };
    let call = null;
    try { call = window.PDPApi?.auth?.logout?.(); } catch (error) { call = null; }
    if (call && typeof call.then === 'function') {
      // Server javobini ko‘pi bilan 1.5 soniya kutamiz — chiqish sekinlashmasin.
      Promise.race([call, new Promise((resolve) => setTimeout(resolve, 1500))]).finally(finish);
    } else {
      finish();
    }
  }

  function storageKey(key) {
    const user = currentUser();
    return user ? `${key}_${user.id}` : key;
  }

  function avatarStorageKey(user) {
    return `kt_profile_avatar_${user?.id || 'guest'}`;
  }

  function isAllowedImageSource(value) {
    return /^data:image\//i.test(value) || /^https?:\/\//i.test(value) || /^\.{0,2}\//.test(value) || /^static\//i.test(value);
  }

  function avatarSource() {
    const user = currentUser();
    if (!user) return DEFAULT_AVATAR;
    try {
      const saved = localStorage.getItem(avatarStorageKey(user));
      if (saved && isAllowedImageSource(saved)) return saved;
    } catch (error) { /* no-op */ }
    return user.avatar || DEFAULT_AVATAR;
  }

  function saveAvatar(source) {
    const user = currentUser();
    if (!user) return { ok: false, message: 'Avval hisobga kiring.' };
    const value = String(source || '').trim();
    if (!isAllowedImageSource(value)) return { ok: false, message: 'Rasm manzili noto‘g‘ri.' };
    try {
      localStorage.setItem(avatarStorageKey(user), value);
      window.PDPApi?.identity?.set?.({ image: value });
      applyStudentAvatar(document);
      document.dispatchEvent(new CustomEvent('pdp:avatar-changed', { detail: { image: value } }));
      return { ok: true, message: 'Profil rasmi yangilandi ✓' };
    } catch (error) {
      return { ok: false, message: 'Rasmni saqlab bo‘lmadi. Kichikroq rasm tanlang.' };
    }
  }

  function applyStudentAvatar(root) {
    const scope = root || document;
    const source = avatarSource();
    scope.querySelectorAll('.tb-user img,.prof-av-wrap img,.profile-avatar-button img,.pay-user img,#hero-avatar,[data-student-avatar]').forEach((image) => {
      if (image.getAttribute('src') !== source) image.src = source;
    });
  }

  function applyStudentUser() {
    const user = currentUser();
    if (!user) return;
    // Ism backend'dan kelmagan bo‘lsa, HTML dagi neytral matn saqlanib qoladi.
    if (user.hasName) {
      document.querySelectorAll('.tb-name,[data-student-name]').forEach((element) => { element.textContent = user.name; });
    }
    document.querySelectorAll('[data-student-first-name]').forEach((element) => { element.textContent = user.hasName ? firstName(user.name) : DEFAULT_NAME; });
    if (user.className || user.courseName) {
      const level = [user.className, user.courseName].filter(Boolean).join(' • ');
      document.querySelectorAll('.tb-level').forEach((element) => { element.textContent = level; });
    }
    applyStudentAvatar(document);
  }

  function bindControls() {
    document.querySelectorAll('[data-auth-logout]').forEach((button) => {
      button.addEventListener('click', logout);
    });
  }

  window.KTAuth = {
    logout, currentUser, applyStudentUser, applyStudentAvatar, avatarSource, saveAvatar, storageKey, firstName, takeAfterLogin
  };

  document.addEventListener('pdp:identity-changed', function () { applyStudentUser(); });

  // Har bir portal sahifasida o‘quvchi ismi/guruhi backend'dan bir marta olinadi
  // (dashboard ochilmagan bo‘lsa ham topbar to‘g‘ri ko‘rinishi uchun).
  async function ensureIdentity() {
    const api = window.PDPApi;
    if (!api?.student?.profile || !api.identity) return;
    const cached = api.identity.get();
    if (cached && cached.full_name && Date.now() - Number(cached.updated_at || 0) < 6 * 60 * 60 * 1000) return;
    try {
      const payload = await api.student.profile();
      const root = payload?.data ?? payload ?? {};
      const profile = root.student || root.profile || root.user || root;
      if (profile && (profile.full_name || profile.first_name)) api.identity.set(profile, root.course);
    } catch (error) { /* tarmoq xatosi — sahifa o‘z xabarini ko‘rsatadi */ }
  }

  document.addEventListener('DOMContentLoaded', function () {
    const page = location.pathname.split('/').pop() || '';
    if (PORTAL_PAGES.includes(page) && !currentUser()) {
      try { localStorage.setItem(AFTER_LOGIN_KEY, page); } catch (error) { /* no-op */ }
      location.replace('login.html');
      return;
    }
    bindControls();
    applyStudentUser();
    ensureIdentity();
  });
})();
