/* PDP Junior 10 — same-origin by default. Set PDP_API_BASE_URL before loading this file for separate hosting. */
(() => {
  const origin = location.protocol === 'file:' ? 'http://127.0.0.1:8000' : location.origin;
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  let base = window.PDP_API_BASE_URL || (local && location.port !== '8000' ? 'http://127.0.0.1:8000' : origin);
  if (local) { try { const override = localStorage.getItem('PDP_API_BASE_URL'); if (override && /^https?:\/\//.test(override)) base = override; } catch {} }
  window.PDP_API_BASE_URL = base.replace(/\/$/, '');
  document.addEventListener('DOMContentLoaded', () => document.querySelectorAll('.auth-admin-link').forEach(link => { link.href = window.PDP_API_BASE_URL + '/admin/login/?next=/admin/'; }));
})();
