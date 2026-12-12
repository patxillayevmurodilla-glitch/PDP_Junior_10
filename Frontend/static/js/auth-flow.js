(function () {
  'use strict';

  const DEFAULT_CONFIG = {
    baseUrl: '',
    loginSuccessUrl: 'dashboard.html',
    endpoints: {
      login: '/auth/login',
      demo: '/auth/demo',
      verifyLogin: '/auth/login/verify',
      forgotPassword: '/auth/forgot-password',
      verifyForgotPassword: '/auth/forgot-password/verify',
      resetPassword: '/auth/reset-password',
      resendSms: '/auth/sms/resend'
    }
  };

  const externalConfig = window.PDP_AUTH_CONFIG || {};
  const CONFIG = {
    ...DEFAULT_CONFIG,
    ...externalConfig,
    endpoints: { ...DEFAULT_CONFIG.endpoints, ...(externalConfig.endpoints || {}) }
  };

  const STORAGE = {
    loginChallenge: 'pdp_auth_login_challenge',
    forgotChallenge: 'pdp_auth_forgot_challenge',
    preResetToken: 'pdp_auth_pre_reset_token',
    authResult: 'pdp_auth_result'
  };

  const $ = (selector, root) => (root || document).querySelector(selector);
  const $$ = (selector, root) => Array.from((root || document).querySelectorAll(selector));

  function readSession(key) {
    try {
      const raw = sessionStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      return null;
    }
  }

  function writeSession(key, value) {
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      return false;
    }
  }

  function removeSession(key) {
    try { sessionStorage.removeItem(key); } catch (error) { /* storage unavailable */ }
  }

  /** Persistent auth (JWT) — survives tab/browser close for ~backend token lifetime. */
  function readPersistent(key) {
    try {
      const raw = localStorage.getItem(key) || sessionStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      return null;
    }
  }

  function writePersistent(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      try { sessionStorage.removeItem(key); } catch (error) { /* ignore */ }
      return true;
    } catch (error) {
      try {
        sessionStorage.setItem(key, JSON.stringify(value));
        return true;
      } catch (fallbackError) {
        return false;
      }
    }
  }

  function removePersistent(key) {
    try { localStorage.removeItem(key); } catch (error) { /* ignore */ }
    try { sessionStorage.removeItem(key); } catch (error) { /* ignore */ }
  }

  function normalizeAuthResult(payload, phoneNumber) {
    const source = payload && typeof payload === 'object' ? payload : {};
    const nested = source.data || source.result || source;
    const access =
      nestedValue(source, ['access_token', 'access', 'accessToken', 'data.access_token', 'data.access', 'result.access_token', 'result.access']) ||
      nestedValue(nested, ['access_token', 'access']);
    const refresh =
      nestedValue(source, ['refresh_token', 'refresh', 'refreshToken', 'data.refresh_token', 'data.refresh', 'result.refresh_token', 'result.refresh']) ||
      nestedValue(nested, ['refresh_token', 'refresh']);
    const user =
      nestedValue(source, ['user', 'data.user', 'result.user', 'profile', 'data.profile']) ||
      null;
    return {
      ...source,
      access_token: access ? String(access) : '',
      refresh_token: refresh ? String(refresh) : '',
      token_type: nestedValue(source, ['token_type', 'data.token_type']) || 'Bearer',
      user: user || source.user || null,
      phone_number: phoneNumber || nestedValue(source, ['phone_number', 'user.phone_number']) || '',
      authenticated_at: Date.now(),
      remember: true
    };
  }

  const AuthStore = {
    getLoginChallenge: () => readSession(STORAGE.loginChallenge),
    setLoginChallenge: (value) => writeSession(STORAGE.loginChallenge, value),
    clearLoginChallenge: () => removeSession(STORAGE.loginChallenge),
    getForgotChallenge: () => readSession(STORAGE.forgotChallenge),
    setForgotChallenge: (value) => writeSession(STORAGE.forgotChallenge, value),
    clearForgotChallenge: () => removeSession(STORAGE.forgotChallenge),
    getPreResetToken: () => readSession(STORAGE.preResetToken),
    setPreResetToken: (value) => writeSession(STORAGE.preResetToken, value),
    clearPreResetToken: () => removeSession(STORAGE.preResetToken),
    getAuthResult: () => readPersistent(STORAGE.authResult),
    setAuthResult: (value) => writePersistent(STORAGE.authResult, value),
    clearAuthResult: () => removePersistent(STORAGE.authResult)
  };

  function normalizePhone(value) {
    let digits = String(value || '').replace(/\D/g, '');
    if (digits.startsWith('998')) digits = digits.slice(3);
    if (digits.length > 9) digits = digits.slice(0, 9);
    return digits.length === 9 ? `+998${digits}` : digits ? `+998${digits}` : '';
  }

  function isValidPhone(value) {
    return /^\+998\d{9}$/.test(normalizePhone(value));
  }

  function formatPhoneInput(value) {
    const normalized = normalizePhone(value);
    const local = normalized.replace('+998', '');
    let output = '+998';
    if (local.length) output += ` ${local.slice(0, 2)}`;
    if (local.length > 2) output += ` ${local.slice(2, 5)}`;
    if (local.length > 5) output += ` ${local.slice(5, 7)}`;
    if (local.length > 7) output += ` ${local.slice(7, 9)}`;
    return output;
  }

  function maskPhone(value) {
    const phone = normalizePhone(value);
    if (!/^\+998\d{9}$/.test(phone)) return phone || 'telefon raqamingiz';
    return `${phone.slice(0, 7)} *** ** ${phone.slice(-2)}`;
  }

  function nestedValue(source, keys) {
    for (const key of keys) {
      const path = key.split('.');
      let current = source;
      for (const segment of path) current = current && current[segment];
      if (current !== undefined && current !== null && current !== '') return current;
    }
    return null;
  }

  function buildUrl(path) {
    if (/^https?:\/\//i.test(path || '')) return path;
    return `${String(CONFIG.baseUrl || '').replace(/\/$/, '')}/${String(path || '').replace(/^\//, '')}`;
  }

  function extractErrorMessage(body, status) {
    if (!body || typeof body !== 'object') {
      if (typeof body === 'string' && body.trim()) return body.trim();
      return `Server xatosi (${status})`;
    }
    const detail = body.detail;
    if (typeof detail === 'string' && detail.trim()) return detail.trim();
    if (Array.isArray(detail) && detail.length) {
      return detail.map((item) => (typeof item === 'string' ? item : item?.msg || item?.message || JSON.stringify(item))).join(' ');
    }
    const nonField = body.non_field_errors;
    if (Array.isArray(nonField) && nonField.length) return String(nonField[0]);
    for (const key of ['phone_number', 'password', 'sms_code', 'error']) {
      const value = body[key];
      if (typeof value === 'string' && value.trim()) return value.trim();
      if (Array.isArray(value) && value.length) return String(value[0]);
    }
    const nested = nestedValue(body, ['message', 'error.message', 'error']);
    if (nested && typeof nested === 'string') return nested;
    return `Server xatosi (${status})`;
  }

  async function realRequest(endpointKey, payload) {
    const endpoint = CONFIG.endpoints[endpointKey];
    if (!endpoint) throw new Error(`“${endpointKey}” endpointi sozlanmagan.`);
    let response;
    try {
      response = await fetch(buildUrl(endpoint), {
        signal: window.AbortSignal?.timeout?.(20000), method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch (networkError) {
      throw new Error('Internet aloqasi yo‘q yoki server javob bermayapti. Birozdan so‘ng qayta urinib ko‘ring.');
    }
    let body = {};
    try { body = await response.json(); } catch (error) { body = {}; }
    if (!response.ok || body?.success === false) {
      throw new Error(extractErrorMessage(body, response.status));
    }
    return body;
  }

  const request = realRequest;

  function setAlert(message, type) {
    const alert = $('[data-auth-alert]');
    if (!alert) return;
    alert.className = `auth-alert is-visible is-${type || 'error'}`;
    const symbol = type === 'success' ? '✓' : type === 'info' ? 'i' : '!';
    alert.innerHTML = `<span class="auth-alert-symbol" aria-hidden="true">${symbol}</span><span>${escapeHtml(message)}</span>`;
    alert.focus({ preventScroll: true });
  }

  function clearAlert() {
    const alert = $('[data-auth-alert]');
    if (!alert) return;
    alert.className = 'auth-alert';
    alert.textContent = '';
  }

  function escapeHtml(value) {
    return String(value || '').replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));
  }

  function setButtonLoading(button, loading, loadingText) {
    if (!button) return;
    if (loading) {
      button.dataset.originalText = button.querySelector('[data-button-text]')?.textContent || '';
      button.disabled = true;
      button.classList.add('is-loading');
      const text = button.querySelector('[data-button-text]');
      if (text && loadingText) text.textContent = loadingText;
    } else {
      button.disabled = false;
      button.classList.remove('is-loading');
      const text = button.querySelector('[data-button-text]');
      if (text && button.dataset.originalText) text.textContent = button.dataset.originalText;
    }
  }

  function markInvalid(input, invalid) {
    if (input) input.setAttribute('aria-invalid', invalid ? 'true' : 'false');
  }

  function bindPhoneInputs() {
    $$('[data-phone-input]').forEach((input) => {
      if (!input.value) input.value = '+998';
      input.addEventListener('focus', () => { if (!input.value) input.value = '+998'; });
      input.addEventListener('input', () => {
        input.value = formatPhoneInput(input.value);
        markInvalid(input, false);
        clearAlert();
      });
      input.addEventListener('keydown', (event) => {
        if ((event.key === 'Backspace' || event.key === 'Delete') && input.selectionStart <= 4) event.preventDefault();
      });
    });
  }

  function bindPasswordToggles() {
    $$('[data-password-toggle]').forEach((button) => {
      button.addEventListener('click', () => {
        const input = document.getElementById(button.getAttribute('aria-controls'));
        if (!input) return;
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        button.setAttribute('aria-label', show ? 'Parolni yashirish' : 'Parolni ko‘rsatish');
        button.classList.toggle('is-visible', show);
      });
    });
  }

  function collectOtp() {
    return $$('[data-otp-input]').map((input) => input.value).join('');
  }

  function bindOtpInputs() {
    const inputs = $$('[data-otp-input]');
    if (!inputs.length) return;
    inputs.forEach((input, index) => {
      input.addEventListener('input', () => {
        input.value = input.value.replace(/\D/g, '').slice(-1);
        input.classList.toggle('is-filled', Boolean(input.value));
        markInvalid(input, false);
        clearAlert();
        if (input.value && inputs[index + 1]) inputs[index + 1].focus();
      });
      input.addEventListener('keydown', (event) => {
        if (event.key === 'Backspace' && !input.value && inputs[index - 1]) inputs[index - 1].focus();
        if (event.key === 'ArrowLeft' && inputs[index - 1]) inputs[index - 1].focus();
        if (event.key === 'ArrowRight' && inputs[index + 1]) inputs[index + 1].focus();
      });
      input.addEventListener('paste', (event) => {
        event.preventDefault();
        const digits = (event.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6);
        digits.split('').forEach((digit, digitIndex) => {
          if (inputs[digitIndex]) {
            inputs[digitIndex].value = digit;
            inputs[digitIndex].classList.add('is-filled');
          }
        });
        (inputs[Math.min(digits.length, 5)] || inputs[0]).focus();
      });
    });
  }

  function startResendTimer() {
    const button = $('[data-resend-button]');
    const counter = $('[data-resend-counter]');
    if (!button || !counter) return;
    let seconds = 60;
    button.disabled = true;
    counter.textContent = `${seconds} soniya`;
    const timer = window.setInterval(() => {
      seconds -= 1;
      counter.textContent = `${seconds} soniya`;
      if (seconds <= 0) {
        window.clearInterval(timer);
        counter.textContent = '';
        button.disabled = false;
      }
    }, 1000);
  }

  function showMaskedPhone(phone) {
    const element = $('[data-phone-preview]');
    if (element) element.textContent = maskPhone(phone);
  }

  function requireState(value, message, backUrl) {
    if (value) return true;
    setAlert(message, 'error');
    const form = $('.auth-form');
    if (form) form.hidden = true;
    const fallback = $('[data-state-fallback]');
    if (fallback) {
      fallback.hidden = false;
      fallback.href = backUrl;
    }
    return false;
  }

  function finishLogin(response, phone) {
    const auth = normalizeAuthResult(response, phone);
    if (!auth.access_token) throw new Error('Server javobida access token topilmadi. Endpoint javobini tekshiring.');
    AuthStore.setAuthResult(auth);
    AuthStore.clearLoginChallenge();
    seedIdentity(auth.user, phone);
    // Login oldidan saqlangan sahifaga qaytish (masalan, sessiya tugaganda).
    location.href = takeAfterLoginPage() || CONFIG.loginSuccessUrl;
  }

  const PORTAL_PAGES = ['dashboard.html', 'lessons.html', 'bilim.html', 'coin.html', 'shop.html', 'profile.html', 'payment.html', 'ranking.html'];

  function takeAfterLoginPage() {
    try {
      const page = localStorage.getItem('kt_after_login');
      localStorage.removeItem('kt_after_login');
      return PORTAL_PAGES.includes(page) ? page : '';
    } catch (error) { return ''; }
  }

  // Login javobidagi ism/telefonni portal sahifalari uchun keshlab qo‘yamiz;
  // dashboard/profile yuklanganda backend ma’lumoti bilan yangilanadi.
  function seedIdentity(user, phone) {
    const src = user && typeof user === 'object' ? user : {};
    const fullName = String(src.full_name || src.name || [src.first_name, src.last_name].filter(Boolean).join(' ') || '').trim();
    if (!fullName && !phone) return;
    const parts = fullName.split(/\s+/).filter(Boolean);
    const identity = {
      id: String(src.id || ''),
      full_name: fullName,
      first_name: String(src.first_name || parts[0] || ''),
      last_name: String(src.last_name || parts.slice(1).join(' ') || ''),
      phone_number: String(src.phone_number || phone || ''),
      group_name: String(src.group_name || ''),
      course_name: String(src.course_name || (src.course && src.course.name) || ''),
      image: String(src.image || src.avatar_url || ''),
      avatar: (parts.slice(0, 2).map((part) => part.charAt(0)).join('') || 'O‘').toUpperCase(),
      updated_at: Date.now()
    };
    try { localStorage.setItem('pdp_student_identity', JSON.stringify(identity)); } catch (error) { /* ignore */ }
  }

  function initLogin() {
    const form = $('#login-form');
    if (!form) return;
    const params = new URLSearchParams(location.search);
    if (params.get('reset') === 'success') setAlert('Parolingiz yangilandi. Endi yangi parol bilan kirishingiz mumkin.', 'success');
    if (params.get('expired') === '1') setAlert('Sessiya muddati tugagan. Qayta kiring.', 'error');
    const existing = AuthStore.getAuthResult();
    if (existing && (existing.access_token || existing.access) && params.get('expired') !== '1') {
      location.replace(CONFIG.loginSuccessUrl);
      return;
    }
    const demoPhone = '+998000000001';
    const demoButton = $('#demo-login-button');
    const demoPanel = $('#demo-login-panel');
    let demoEnabled = false;
    let submitting = false;
    if (demoButton && demoPanel && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
      const demoUrl = buildUrl(CONFIG.endpoints.demo);
      // Never send demo credentials to a remote server.
      if (new URL(demoUrl, location.href).origin === location.origin) {
        fetch(demoUrl, {headers: {Accept: 'application/json'}, cache: 'no-store'})
          .then(async r => r.ok && (await r.json()).enabled === true)
          .then(enabled => { demoEnabled = enabled; demoPanel.hidden = !enabled; })
          .catch(() => {});
      } else if (location.port === '63342') {
        // Keep demo credentials and tokens on the Django origin.
        const link=document.createElement('a');link.className='auth-button auth-button-secondary';
        link.href='http://127.0.0.1:8000/login.html';link.textContent='Demo login — Django serverida ochish';
        demoPanel.replaceChildren(link);demoPanel.hidden=false;
      }
      demoButton.addEventListener('click', () => {
        if (!demoEnabled || submitting) return;
        $('#login-phone').value = formatPhoneInput(demoPhone);
        $('#login-password').value = 'Demo12345';
        form.requestSubmit();
      });
    }
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (submitting) return;
      clearAlert();
      const phoneInput = $('#login-phone');
      const passwordInput = $('#login-password');
      const phone = normalizePhone(phoneInput.value);
      const password = passwordInput.value;
      markInvalid(phoneInput, false);
      markInvalid(passwordInput, false);
      if (!isValidPhone(phone)) { markInvalid(phoneInput, true); setAlert('Telefon raqamini +998 XX XXX XX XX formatida kiriting.', 'error'); return; }
      if (password.length < 8) { markInvalid(passwordInput, true); setAlert('Parol kamida 8 ta belgidan iborat bo‘lishi kerak.', 'error'); return; }
      if (phone === demoPhone && !demoEnabled) { setAlert('Demo rejimi faqat lokal serverda mavjud.', 'error'); return; }
      const button = $('button[type="submit"]', form); setButtonLoading(button, true, 'Tekshirilmoqda...');
      submitting = true;
      if (demoButton) demoButton.disabled = true;
      try {
        const response = await request(phone === demoPhone ? 'demo' : 'login', { phone_number: phone, password });
        const access = nestedValue(response, ['access_token', 'access', 'data.access_token', 'data.access', 'result.access_token', 'result.access']);
        const smsCodeId = nestedValue(response, ['sms_code_id', 'data.sms_code_id', 'result.sms_code_id']);
        // Backend to‘g‘ridan-to‘g‘ri JWT qaytarsa — SMS bosqichisiz kirish
        if (access) {
          finishLogin(response, phone);
          return;
        }
        if (!smsCodeId) throw new Error('Server javobida sms_code_id yoki access token topilmadi. Endpoint javobini tekshiring.');
        AuthStore.setLoginChallenge({ sms_code_id: String(smsCodeId), phone_number: phone, created_at: Date.now() });
        location.href = 'sms_verification.html';
      } catch (error) { setAlert(error.message || 'Kirishda xatolik yuz berdi.', 'error'); }
      finally { submitting = false; if (demoButton) demoButton.disabled = false; setButtonLoading(button, false); }
    });
  }

  function initLoginVerification() {
    const form = $('#login-verify-form');
    const challenge = AuthStore.getLoginChallenge();
    showMaskedPhone(challenge && challenge.phone_number);
    if (!requireState(challenge && challenge.sms_code_id && challenge.phone_number, 'Tasdiqlash ma’lumotlari topilmadi yoki muddati tugagan.', 'login.html')) return;
    startResendTimer();
    form.addEventListener('submit', async (event) => {
      event.preventDefault(); clearAlert();
      const smsCode = collectOtp();
      if (!/^\d{6}$/.test(smsCode)) { $$('[data-otp-input]').forEach((input) => markInvalid(input, true)); setAlert('6 xonali SMS kodini to‘liq kiriting.', 'error'); return; }
      const button = $('button[type="submit"]', form); setButtonLoading(button, true, 'Tasdiqlanmoqda...');
      try {
        const payload = { sms_code_id: challenge.sms_code_id, sms_code: smsCode, phone_number: challenge.phone_number };
        const response = await request('verifyLogin', payload);
        finishLogin(response, challenge.phone_number);
      } catch (error) { setAlert(error.message || 'Kodni tasdiqlashda xatolik yuz berdi.', 'error'); }
      finally { setButtonLoading(button, false); }
    });
    bindResend('login', challenge);
  }

  function initForgotPassword() {
    const form = $('#forgot-form');
    if (!form) return;
    form.addEventListener('submit', async (event) => {
      event.preventDefault(); clearAlert();
      const phoneInput = $('#forgot-phone');
      const phone = normalizePhone(phoneInput.value);
      if (!isValidPhone(phone)) { markInvalid(phoneInput, true); setAlert('Telefon raqamini +998 XX XXX XX XX formatida kiriting.', 'error'); return; }
      const button = $('button[type="submit"]', form); setButtonLoading(button, true, 'Kod yuborilmoqda...');
      try {
        const response = await request('forgotPassword', { phone_number: phone });
        const smsCodeId = nestedValue(response, ['sms_code_id', 'data.sms_code_id', 'result.sms_code_id']);
        if (!smsCodeId) throw new Error('Server javobida sms_code_id topilmadi. Endpoint javobini tekshiring.');
        AuthStore.setForgotChallenge({ sms_code_id: String(smsCodeId), phone_number: phone, created_at: Date.now() });
        AuthStore.clearPreResetToken();
        location.href = 'forgot_password_verify.html';
      } catch (error) { setAlert(error.message || 'SMS kodini yuborishda xatolik yuz berdi.', 'error'); }
      finally { setButtonLoading(button, false); }
    });
  }

  function initForgotVerification() {
    const form = $('#forgot-verify-form');
    const challenge = AuthStore.getForgotChallenge();
    showMaskedPhone(challenge && challenge.phone_number);
    if (!requireState(challenge && challenge.sms_code_id && challenge.phone_number, 'Parolni tiklash ma’lumotlari topilmadi yoki muddati tugagan.', 'forgot_password.html')) return;
    startResendTimer();
    form.addEventListener('submit', async (event) => {
      event.preventDefault(); clearAlert();
      const smsCode = collectOtp();
      if (!/^\d{6}$/.test(smsCode)) { $$('[data-otp-input]').forEach((input) => markInvalid(input, true)); setAlert('6 xonali SMS kodini to‘liq kiriting.', 'error'); return; }
      const button = $('button[type="submit"]', form); setButtonLoading(button, true, 'Tasdiqlanmoqda...');
      try {
        const payload = { sms_code_id: challenge.sms_code_id, sms_code: smsCode, phone_number: challenge.phone_number };
        const response = await request('verifyForgotPassword', payload);
        const token = nestedValue(response, ['pre_reset_token', 'data.pre_reset_token', 'result.pre_reset_token']);
        if (!token) throw new Error('Server javobida pre_reset_token topilmadi. Endpoint javobini tekshiring.');
        AuthStore.setPreResetToken({ pre_reset_token: String(token), phone_number: challenge.phone_number, created_at: Date.now() });
        AuthStore.clearForgotChallenge();
        location.href = 'reset_password.html';
      } catch (error) { setAlert(error.message || 'Kodni tasdiqlashda xatolik yuz berdi.', 'error'); }
      finally { setButtonLoading(button, false); }
    });
    bindResend('forgot', challenge);
  }

  function bindResend(flow, challenge) {
    const button = $('[data-resend-button]');
    if (!button) return;
    button.addEventListener('click', async () => {
      clearAlert(); button.disabled = true;
      try {
        const response = await request('resendSms', { sms_code_id: challenge.sms_code_id, phone_number: challenge.phone_number });
        const nextId = nestedValue(response, ['sms_code_id', 'data.sms_code_id', 'result.sms_code_id']) || challenge.sms_code_id;
        const nextChallenge = { ...challenge, sms_code_id: String(nextId), created_at: Date.now() };
        if (flow === 'login') AuthStore.setLoginChallenge(nextChallenge); else AuthStore.setForgotChallenge(nextChallenge);
        Object.assign(challenge, nextChallenge);
        setAlert('Yangi tasdiqlash kodi yuborildi.', 'success');
        startResendTimer();
      } catch (error) { setAlert(error.message || 'Kodni qayta yuborib bo‘lmadi.', 'error'); button.disabled = false; }
    });
  }

  function updatePasswordRules() {
    const password = $('#reset-password')?.value || '';
    const repeat = $('#reset-repeat-password')?.value || '';
    const checks = { length: password.length >= 8, letter: /[A-Za-zА-Яа-яЁё]/.test(password), number: /\d/.test(password), match: Boolean(password) && password === repeat };
    $$('[data-password-rule]').forEach((item) => item.classList.toggle('is-valid', Boolean(checks[item.dataset.passwordRule])));
  }

  function initResetPassword() {
    const form = $('#reset-form');
    const tokenState = AuthStore.getPreResetToken();
    if (!requireState(tokenState && tokenState.pre_reset_token, 'Parolni yangilash tokeni topilmadi yoki muddati tugagan.', 'forgot_password.html')) return;
    $('#reset-password')?.addEventListener('input', () => { markInvalid($('#reset-password'), false); updatePasswordRules(); clearAlert(); });
    $('#reset-repeat-password')?.addEventListener('input', () => { markInvalid($('#reset-repeat-password'), false); updatePasswordRules(); clearAlert(); });
    form.addEventListener('submit', async (event) => {
      event.preventDefault(); clearAlert();
      const passwordInput = $('#reset-password');
      const repeatInput = $('#reset-repeat-password');
      const password = passwordInput.value;
      const repeatPassword = repeatInput.value;
      if (password.length < 8) { markInvalid(passwordInput, true); setAlert('Yangi parol kamida 8 ta belgidan iborat bo‘lishi kerak.', 'error'); return; }
      if (password !== repeatPassword) { markInvalid(repeatInput, true); setAlert('Parollar bir-biriga mos kelmadi.', 'error'); return; }
      const button = $('button[type="submit"]', form); setButtonLoading(button, true, 'Saqlanmoqda...');
      try {
        const payload = { pre_reset_token: tokenState.pre_reset_token, password, repeat_password: repeatPassword };
        await request('resetPassword', payload);
        AuthStore.clearPreResetToken();
        location.href = 'login.html?reset=success';
      } catch (error) { setAlert(error.message || 'Parolni yangilashda xatolik yuz berdi.', 'error'); }
      finally { setButtonLoading(button, false); }
    });
  }

  function init() {
    const year = $('#auth-year');
    if (year) year.textContent = String(new Date().getFullYear());
    bindPhoneInputs(); bindPasswordToggles(); bindOtpInputs();
    const page = document.body.dataset.authPage;
    if (page === 'login') initLogin();
    if (page === 'login-verify') initLoginVerification();
    if (page === 'forgot') initForgotPassword();
    if (page === 'forgot-verify') initForgotVerification();
    if (page === 'reset') initResetPassword();
  }

  window.PDPAuthConfig = CONFIG;
  window.PDPAuthStore = AuthStore;
  window.PDPAuthApi = { request, normalizePhone, isValidPhone, maskPhone };
  document.addEventListener('DOMContentLoaded', init);
})();
