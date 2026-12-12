/**
 * Auth API konfiguratsiyasi.
 */
window.PDP_AUTH_CONFIG = {
  // Manzil static/js/config.js dan olinadi.
  baseUrl: window.PDP_API_BASE_URL || '',
  loginSuccessUrl: 'dashboard.html',
  endpoints: {
    login: '/auth/login',
    verifyLogin: '/auth/login/verify',
    forgotPassword: '/auth/forgot-password',
    verifyForgotPassword: '/auth/forgot-password/verify',
    resetPassword: '/auth/reset-password',
    resendSms: '/auth/sms/resend'
  }
};
