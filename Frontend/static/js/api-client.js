(function () {
  'use strict';

  // Backend manzili faqat static/js/config.js da (window.PDP_API_BASE_URL).
  const BASE_URL = String(window.PDP_API_BASE_URL || '').replace(/\/$/, '');
  const AUTH_KEY = 'pdp_auth_result';
  const IDENTITY_KEY = 'pdp_student_identity';
  const NETWORK_ERROR_MESSAGE = 'Internet aloqasi yo‘q yoki server javob bermayapti. Birozdan so‘ng qayta urinib ko‘ring.';
  let refreshPromise = null;

  function readJson(storage, key) {
    try {
      const raw = storage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function authResult() {
    return readJson(localStorage, AUTH_KEY) || readJson(sessionStorage, AUTH_KEY) || {};
  }

  function migrateAuthToLocalStorage() {
    try {
      if (localStorage.getItem(AUTH_KEY)) return;
      const sessionRaw = sessionStorage.getItem(AUTH_KEY);
      if (!sessionRaw) return;
      localStorage.setItem(AUTH_KEY, sessionRaw);
      sessionStorage.removeItem(AUTH_KEY);
    } catch (_) { /* storage unavailable */ }
  }

  migrateAuthToLocalStorage();

  function accessToken() {
    const auth = authResult();
    return auth.access_token || auth.access || auth.data?.access_token || auth.result?.access_token || '';
  }

  function refreshToken() {
    const auth = authResult();
    return auth.refresh_token || auth.refresh || auth.data?.refresh_token || auth.result?.refresh_token || '';
  }

  function saveTokens(payload) {
    const current = authResult();
    const next = {
      ...current,
      access_token: payload.access || payload.access_token || accessToken(),
      refresh_token: payload.refresh || payload.refresh_token || refreshToken(),
      authenticated_at: current.authenticated_at || Date.now(),
      remember: true
    };
    try {
      localStorage.setItem(AUTH_KEY, JSON.stringify(next));
      try { sessionStorage.removeItem(AUTH_KEY); } catch (_) { /* ignore */ }
    } catch (_) {
      try { sessionStorage.setItem(AUTH_KEY, JSON.stringify(next)); } catch (__) { /* ignore */ }
    }
    return next;
  }

  function readIdentity() {
    return readJson(localStorage, IDENTITY_KEY) || null;
  }

  function normalizeIdentity(student, course) {
    const src = student && typeof student === 'object' ? student : {};
    const fullName = String(src.full_name || src.fullName || src.name || [src.first_name, src.last_name].filter(Boolean).join(' ') || '').trim();
    const parts = fullName.split(/\s+/).filter(Boolean);
    const firstName = String(src.first_name || parts[0] || '').trim();
    const lastName = String(src.last_name || parts.slice(1).join(' ') || '').trim();
    const initials = (parts.slice(0, 2).map((part) => part.charAt(0)).join('') || 'O‘').toUpperCase();
    return {
      id: String(src.id || ''),
      full_name: fullName,
      first_name: firstName,
      last_name: lastName,
      phone_number: String(src.phone_number || src.phone || ''),
      group_name: String(src.group_name || src.level || ''),
      course_name: String((course && course.name) || src.course_name || src.course || ''),
      branch_name: String(src.branch_name || src.branch || ''),
      image: String(src.image || src.avatar_url || src.image_url || ''),
      avatar: String(src.avatar && src.avatar.length <= 3 ? src.avatar : initials),
      updated_at: Date.now()
    };
  }

  function saveIdentity(student, course) {
    const previous = readIdentity() || {};
    const next = normalizeIdentity(student, course);
    // Bo‘sh qiymatlar avvalgi ma’lumotni o‘chirib yubormasin.
    const merged = { ...previous };
    Object.entries(next).forEach(([key, value]) => { if (value !== '' && value !== null && value !== undefined) merged[key] = value; });
    try { localStorage.setItem(IDENTITY_KEY, JSON.stringify(merged)); } catch (_) { /* storage unavailable */ }
    document.dispatchEvent(new CustomEvent('pdp:identity-changed', { detail: merged }));
    return merged;
  }

  function clearIdentity() {
    try { localStorage.removeItem(IDENTITY_KEY); } catch (_) { /* ignore */ }
  }

  function queryString(params) {
    const search = new URLSearchParams();
    Object.entries(params || {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
    });
    const result = search.toString();
    return result ? `?${result}` : '';
  }

  function flattenErrors(value) {
    if (value == null || value === '') return '';
    if (typeof value === 'string') return value.trim();
    if (Array.isArray(value)) return value.map(flattenErrors).filter(Boolean).join(' ');
    if (typeof value === 'object') {
      if (typeof value.msg === 'string' && value.msg.trim()) return value.msg.trim();
      if (typeof value.message === 'string' && value.message.trim()) return value.message.trim();
      return Object.values(value).map(flattenErrors).filter(Boolean).join(' ');
    }
    return String(value);
  }

  function errorMessage(body, status) {
    if (typeof body === 'string' && body.trim() && !body.includes('<') && body.length<250) return body.trim();
    if (!body || typeof body !== 'object') return `Server xatosi (${status})`;
    const primary = flattenErrors(body.detail)
      || flattenErrors(body.non_field_errors)
      || (typeof body.message === 'string' ? body.message.trim() : '')
      || (typeof body.error === 'string' ? body.error.trim() : '')
      || flattenErrors(body.error?.message);
    if (primary) return primary;
    const skip = new Set(['success', 'status', 'code', 'error', 'message', 'detail', 'non_field_errors']);
    const fieldErrors = Object.entries(body)
      .filter(([key]) => !skip.has(key))
      .map(([, value]) => flattenErrors(value))
      .filter(Boolean);
    if (fieldErrors.length) return fieldErrors.join(' ');
    return `Server xatosi (${status})`;
  }

  async function parseResponse(response) {
    const type = response.headers.get('content-type') || '';
    if (type.includes('application/json')) { try { return await response.json(); } catch (_) { throw new Error('Server noto‘g‘ri JSON javob qaytardi.'); } }
    const text = await response.text();
    try { return JSON.parse(text); } catch (_) { return text; }
  }

  async function refreshAccessToken() {
    if (refreshPromise) return refreshPromise;
    const token = refreshToken();
    if (!token) throw new Error('Sessiya muddati tugagan. Qayta kiring.');
    refreshPromise = fetch(`${BASE_URL}/api/token/refresh/`, {
      signal: window.AbortSignal?.timeout?.(18000),
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh: token })
    }).catch(() => { throw new Error(NETWORK_ERROR_MESSAGE); }).then(async (response) => {
      const body = await parseResponse(response);
      if (!response.ok) {
        if ([400,401,403].includes(response.status)) document.dispatchEvent(new CustomEvent('pdp:auth-expired'));
        throw new Error(errorMessage(body, response.status));
      }
      saveTokens(body);
      return body.access || body.access_token;
    }).finally(() => { refreshPromise = null; });
    return refreshPromise;
  }

  async function request(path, options) {
    const config = { ...(options || {}) };
    const isPublic = Boolean(config.public);
    const retry = config.retry !== false;
    delete config.public;
    delete config.retry;
    const headers = new Headers(config.headers || {});
    headers.set('Accept', 'application/json');
    if (!isPublic) {
      const token = accessToken();
      if (token) headers.set('Authorization', `Bearer ${token}`);
    }
    if (config.body && !(config.body instanceof FormData) && typeof config.body !== 'string') {
      headers.set('Content-Type', 'application/json');
      config.body = JSON.stringify(config.body);
    }
    let response;
    try {
      response = await fetch(`${BASE_URL}${path}`, { signal:window.AbortSignal?.timeout?.(20000), ...config, headers });
    } catch (networkError) {
      const error = new Error(NETWORK_ERROR_MESSAGE);
      error.status = 0;
      error.cause = networkError;
      throw error;
    }
    if (response.status === 401 && !isPublic && retry && refreshToken()) {
      await refreshAccessToken();
      return request(path, { ...(options || {}), retry: false });
    }
    const body = await parseResponse(response);
    if (!response.ok || body?.success === false) {
      const error = new Error(errorMessage(body, response.status));
      error.status = response.status;
      error.data = body;
      if (response.status === 401 && !isPublic) document.dispatchEvent(new CustomEvent('pdp:auth-expired'));
      throw error;
    }
    return body;
  }

  const get = (path, params, isPublic) => request(`${path}${queryString(params)}`, { public: isPublic });
  const post = (path, body, isPublic) => request(path, { method: 'POST', body, public: isPublic });
  const patch = (path, body) => request(path, { method: 'PATCH', body });

  window.PDPApi = {
    BASE_URL,
    NETWORK_ERROR_MESSAGE,
    request,
    accessToken,
    refreshAccessToken,
    identity: { get: readIdentity, set: saveIdentity, clear: clearIdentity, normalize: normalizeIdentity },
    auth: {
      token: (phoneNumber, password) => post('/api/token/', { phone_number: phoneNumber, password }, true),
      refresh: (refresh) => post('/api/token/refresh/', { refresh }, true),
      login: (body) => post('/auth/login', body, true),
      verifyLogin: (body) => post('/auth/login/verify', body, true),
      forgotPassword: (body) => post('/auth/forgot-password', body, true),
      verifyForgotPassword: (body) => post('/auth/forgot-password/verify', body, true),
      resetPassword: (body) => post('/auth/reset-password', body, true),
      resendSms: (body) => post('/auth/sms/resend', body, true),
      // Chiqishda refresh tokenni backend qora ro‘yxatga kiritadi — aks holda
      // o‘g‘irlangan token chiqib ketilgandan keyin ham 30 kun ishlardi.
      logout: () => {
        const refresh = refreshToken();
        if (!refresh) return Promise.resolve(null);
        return fetch(`${BASE_URL}/auth/logout`, {
          method: 'POST',
          keepalive: true,
          headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh_token: refresh })
        }).catch(() => null);
      }
    },
    public: {
      branches: (params) => get('/api/branches', params, true),
      courses: () => get('/api/courses', null, true),
      // Saytdagi “Kursga yozilish” va kontakt formasi.
      createLead: (body) => post('/api/leads', body, true),
      gallery: () => get('/api/gallery', null, true),
      galleryPost: (id) => get(`/api/gallery/${encodeURIComponent(id)}/`, null, true),
      heroes: (params) => get('/api/heroes', params, true),
      mentors: (params) => get('/api/mentors', params, true),
      monthHeroes: (params) => get('/api/month-heroes', params, true),
      portfolios: () => get('/api/portfolios', null, true),
      ranking: (params) => get('/api/ranking', params, true)
    },
    student: {
      dashboard: () => get('/api/student/dashboard'),
      modules: (params) => get('/api/student/modules', params),
      module: (id) => get(`/api/student/modules/${encodeURIComponent(id)}/`),
      lessons: (params) => get('/api/student/lessons', params),
      lesson: (id) => get(`/api/student/lessons/${encodeURIComponent(id)}/`),
      lessonQuestions: (id, lang) => get(`/api/student/lessons/${encodeURIComponent(id)}/questions`, { lang }),
      testLessons: () => get('/api/student/tests/lessons'),
      startTest: (body, lang) => post(`/api/student/tests/start/${queryString({ lang })}`, body),
      testSession: (id, lang) => get(`/api/student/tests/during/${encodeURIComponent(id)}/`, { lang }),
      answerTest: (id, body) => post(`/api/student/tests/during/${encodeURIComponent(id)}/answer/`, body),
      testResult: (id, lang) => get(`/api/student/tests/sessions/${encodeURIComponent(id)}/result/`, { lang }),
      paymentHistories: () => get('/api/student/payment-histories'),
      invoices: () => get('/api/student/invoices'),
      marks: (params) => get('/api/student/marks', params),
      profile: () => get('/api/student/profile'),
      updateProfileImage: (file) => {
        const form = new FormData();
        form.append('image', file);
        return patch('/api/student/profile/image/', form);
      },
      changePassword: (body) => patch('/api/student/profile/password/', body),
      rankingMe: (params) => get('/api/student/ranking/me', params),
      shop: (params) => get('/api/student/shop', params),
      shopBalance: () => get('/api/student/shop/balance'),
      shopOrders: () => get('/api/student/shop/orders'),
      createShopOrder: (productId) => post('/api/student/shop/orders/create/', { product_id: productId }),
      shopProduct: (id) => get(`/api/student/shop/products/${encodeURIComponent(id)}/`),
      coinProducts: () => get('/api/student/coin-products'),
      coinProduct: (id) => get(`/api/student/coin-products/${encodeURIComponent(id)}/`)
    }
  };

  document.addEventListener('pdp:auth-expired', () => {
    try {
      sessionStorage.removeItem(AUTH_KEY);
      localStorage.removeItem(AUTH_KEY);
      localStorage.removeItem(IDENTITY_KEY);
      localStorage.setItem('kt_after_login', location.pathname.split('/').pop() || 'dashboard.html');
    } catch (_) { /* storage unavailable */ }
    if (!/login\.html$/i.test(location.pathname)) location.href = 'login.html?expired=1';
  });
})();
