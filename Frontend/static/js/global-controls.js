
(function(){
  'use strict';

  const LANGS = {
    uz: { name: "O'zbek", native: "O'zbek", short: 'UZ', flag: 'static/img/flags/uz.svg', alt: "O'zbekiston bayrog'i" },
    ru: { name: 'Russian', native: 'Русский', short: 'RU', flag: 'static/img/flags/ru.svg', alt: 'Rossiya bayrog‘i' },
    en: { name: 'English', native: 'English', short: 'EN', flag: 'static/img/flags/gb.svg', alt: 'Britaniya bayrog‘i' }
  };

  const ICONS = {
    globe: '<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"></circle><path d="M3.5 9h17M3.5 15h17M12 3c2.2 2.4 3.3 5.4 3.3 9S14.2 18.6 12 21M12 3C9.8 5.4 8.7 8.4 8.7 12S9.8 18.6 12 21"></path></svg>',
    sun: '<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"></path></svg>',
    moon: '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2z"></path></svg>'
  };


  const UI = {
    uz: { lang: 'Til', choose: 'Tilni tanlash', menu: 'Tilni tanlang', theme: 'Rejim', dark: 'Qorong‘i rejimga o‘tish', light: 'Yorug‘ rejimga o‘tish' },
    ru: { lang: 'Язык', choose: 'Выбор языка', menu: 'Выберите язык', theme: 'Режим', dark: 'Включить тёмный режим', light: 'Включить светлый режим' },
    en: { lang: 'Language', choose: 'Choose language', menu: 'Choose language', theme: 'Mode', dark: 'Switch to dark mode', light: 'Switch to light mode' }
  };

  function ui(key, langCode){
    const lang = langCode || readSettings().lang;
    return (UI[lang] || UI.uz)[key] || UI.uz[key] || key;
  }

  function flagMarkup(code, extraClass){
    const meta = LANGS[code] || LANGS.uz;
    const src = String(meta.flag || '').replace(/"/g, '&quot;');
    const alt = String(meta.alt || meta.native || meta.short).replace(/"/g, '&quot;');
    return `<img class="kt-flag-img ${extraClass || ''}" src="${src}" alt="${alt}" loading="lazy" decoding="async">`;
  }

  function readSettings(){
    const settings = window.KTSettings?.read?.() || { lang: 'uz', theme: 'light' };
    if (!LANGS[settings.lang]) settings.lang = 'uz';
    if (settings.theme !== 'dark') settings.theme = 'light';
    return settings;
  }


  function assetPath(file){
    const probe = document.querySelector('link[href*="static/"], script[src*="static/"]');
    const href = probe ? (probe.getAttribute('href') || probe.getAttribute('src') || '') : '';
    const prefix = href.includes('../static/') ? '../static/img/' : 'static/img/';
    return prefix + file;
  }

  function swapPublicLogos(theme){
    const lightLogo = assetPath('pdp-junior-logo.png');
    const darkLogo = assetPath('pdp-junior-logo-on-dark.png');
    document.querySelectorAll('img.logo-img').forEach((img) => {
      if (!img.dataset.lightLogo) img.dataset.lightLogo = img.getAttribute('src') || lightLogo;
      if (!img.dataset.darkLogo) img.dataset.darkLogo = darkLogo;
      const next = theme === 'dark' ? img.dataset.darkLogo : img.dataset.lightLogo;
      if (img.getAttribute('src') !== next) img.setAttribute('src', next);
    });
  }

  function closeMenus(except){
    document.querySelectorAll('.kt-lang-menu.open').forEach((menu) => {
      if (menu !== except) menu.classList.remove('open');
    });
    document.querySelectorAll('.kt-lang-btn[aria-expanded="true"]').forEach((button) => {
      if (!except || button.nextElementSibling !== except) button.setAttribute('aria-expanded', 'false');
    });
  }

  function tooltip(text){
    return '<span class="kt-global-tooltip">' + text + '</span>';
  }

  function themeStars(){
    return '<span class="kt-theme-stars" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
  }

  function buttonMarkup(){
    const settings = readSettings();
    const chooseLabel = ui('choose', settings.lang);
    const languageLabel = ui('lang', settings.lang);
    const menuLabel = ui('menu', settings.lang);
    const themeLabel = ui('theme', settings.lang);
    const switchThemeLabel = ui(settings.theme === 'dark' ? 'light' : 'dark', settings.lang);
    return `
      <div class="kt-global-wrap">
        <button class="kt-global-btn kt-lang-btn" type="button" aria-haspopup="menu" aria-expanded="false" aria-label="${chooseLabel}" title="${chooseLabel}" data-tip="${languageLabel}">
          <span class="kt-global-core">
            <span class="kt-lang-visual">
              <span class="kt-flag-orb" aria-hidden="true">${flagMarkup(settings.lang, 'kt-flag-current')}</span>
              <span class="kt-flag-pulse" aria-hidden="true"></span>
              <span class="kt-mini-globe" aria-hidden="true">${ICONS.globe}</span>
              <span class="kt-lang-spark s1" aria-hidden="true"></span>
              <span class="kt-lang-spark s2" aria-hidden="true"></span>
            </span>
          </span>
          ${tooltip(languageLabel)}
        </button>
        <div class="kt-lang-menu" role="menu" aria-label="${menuLabel}"></div>
      </div>
      <button class="kt-global-btn kt-theme-btn ${settings.theme === 'dark' ? 'is-dark' : ''}" type="button" aria-pressed="${settings.theme === 'dark'}" aria-label="${switchThemeLabel}" title="${switchThemeLabel}" data-tip="${themeLabel}">
        <span class="kt-global-core">
          ${themeStars()}
          <span class="kt-theme-spark s1" aria-hidden="true"></span>
          <span class="kt-theme-spark s2" aria-hidden="true"></span>
          ${settings.theme === 'dark' ? ICONS.moon : ICONS.sun}
        </span>
        ${tooltip(themeLabel)}
      </button>`;
  }

  function renderMenu(menu){
    const settings = readSettings();
    menu.innerHTML = Object.entries(LANGS).map(([code, meta]) => `
      <button class="kt-lang-option ${code === settings.lang ? 'active' : ''}" type="button" data-lang="${code}" role="menuitemradio" aria-checked="${code === settings.lang}">
        <span class="flag" aria-hidden="true">${flagMarkup(code, 'kt-flag-menu')}</span>
        <span class="meta"><b>${meta.native}</b><small>${meta.name}</small></span>
        <i class="check">✓</i>
      </button>`).join('');
  }

  function enhanceControl(host, context){
    if (!host || host.querySelector(':scope > .kt-global-controls')) return;
    const wrap = document.createElement('div');
    wrap.className = 'kt-global-controls';
    wrap.dataset.context = context;
    wrap.setAttribute('data-no-translate', '');
    wrap.innerHTML = buttonMarkup();
    const langButton = wrap.querySelector('.kt-lang-btn');
    const langMenu = wrap.querySelector('.kt-lang-menu');
    const themeButton = wrap.querySelector('.kt-theme-btn');
    renderMenu(langMenu);

    langButton.addEventListener('click', function(event){
      event.stopPropagation();
      const open = !langMenu.classList.contains('open');
      closeMenus(langMenu);
      langMenu.classList.toggle('open', open);
      langButton.setAttribute('aria-expanded', String(open));
    });
    langMenu.addEventListener('click', function(event){ event.stopPropagation(); });
    langMenu.querySelectorAll('.kt-lang-option').forEach((option) => {
      option.addEventListener('click', function(){
        const lang = option.dataset.lang || 'uz';
        window.KTSettings?.write?.({ lang });
        refresh();
        closeMenus();
        window.setTimeout(() => window.location.reload(), 120);
      });
    });
    themeButton.addEventListener('click', function(){
      const current = readSettings();
      window.KTSettings?.write?.({ theme: current.theme === 'dark' ? 'light' : 'dark' });
      refresh();
    });

    if (context === 'student') {
      const before = host.querySelector('.tb-icon-btn');
      host.insertBefore(wrap, before || host.firstChild);
    } else if (context === 'public') {
      host.insertBefore(wrap, host.firstChild);
    } else {
      host.appendChild(wrap);
    }
  }

  function refresh(){
    const settings = readSettings();
    const languageLabel = ui('lang', settings.lang);
    const themeLabel = ui('theme', settings.lang);
    const switchThemeLabel = ui(settings.theme === 'dark' ? 'light' : 'dark', settings.lang);
    const languageName = (LANGS[settings.lang] || LANGS.uz).native;
    swapPublicLogos(settings.theme);
    document.querySelectorAll('.kt-global-controls').forEach((controls) => {
      const langButton = controls.querySelector('.kt-lang-btn');
      const badge = controls.querySelector('.kt-lang-badge, .kt-lang-flag, .kt-flag-orb');
      const themeButton = controls.querySelector('.kt-theme-btn');
      const menu = controls.querySelector('.kt-lang-menu');
      if (badge) badge.innerHTML = flagMarkup(settings.lang, 'kt-flag-current');
      if (langButton) {
        langButton.setAttribute('title', `${languageLabel}: ${languageName}`);
        langButton.setAttribute('aria-label', `${languageLabel}: ${languageName}`);
        const tip = langButton.querySelector('.kt-global-tooltip');
        if (tip) tip.textContent = languageLabel;
      }
      if (themeButton) {
        themeButton.classList.toggle('is-dark', settings.theme === 'dark');
        themeButton.setAttribute('aria-pressed', String(settings.theme === 'dark'));
        themeButton.setAttribute('title', switchThemeLabel);
        themeButton.setAttribute('aria-label', switchThemeLabel);
        const themeTip = themeButton.querySelector('.kt-global-tooltip');
        if (themeTip) themeTip.textContent = themeLabel;
        const core = themeButton.querySelector('.kt-global-core');
        if (core) {
          const existingSvg = core.querySelector('svg');
          if (existingSvg) existingSvg.outerHTML = settings.theme === 'dark' ? ICONS.moon : ICONS.sun;
        }
      }
      if (menu) {
        menu.querySelectorAll('.kt-lang-option').forEach((option) => {
          const active = option.dataset.lang === settings.lang;
          option.classList.toggle('active', active);
          option.setAttribute('aria-checked', String(active));
        });
      }
    });
  }

  function mount(){
    document.querySelectorAll('.sp-topbar .tb-right').forEach((host) => enhanceControl(host, 'student'));
    document.querySelectorAll('nav .nav-acts').forEach((host) => enhanceControl(host, 'public'));
    if (!document.querySelector('nav .nav-acts') && !document.querySelector('.sp-topbar .tb-right')) {
      let floatingHost = document.querySelector('.kt-global-floating-host');
      if (!floatingHost) {
        floatingHost = document.createElement('div');
        floatingHost.className = 'kt-global-floating-host';
        document.body.appendChild(floatingHost);
      }
      enhanceControl(floatingHost, 'floating');
    }
    refresh();
  }

  window.PDPGlobalControls = { mount, refresh, closeMenus };

  document.addEventListener('click', function(){ closeMenus(); });
  window.addEventListener('storage', function(event){
    if (event.key === window.KTSettings?.KEY) refresh();
  });
  document.addEventListener('pdp:settings-changed', refresh);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
