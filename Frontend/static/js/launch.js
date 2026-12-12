(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let overlay, timer, exitTimer, started = 0;
  const labels = {uz:'Sahifa yuklanmoqda',ru:'Загрузка страницы',en:'Loading page'};
  function label(){return labels[document.documentElement.lang] || labels.uz;}
  function show(mode='arrival') {
    clearTimeout(timer); clearTimeout(exitTimer);
    if (!overlay || !overlay.isConnected) {
      overlay = document.createElement('div'); overlay.id='pdp-loader';
      overlay.setAttribute('role','status'); overlay.setAttribute('aria-live','polite');
      overlay.innerHTML='<div class="pdp-load-card"><div class="pdp-load-orbit"><img src="static/img/pdp-junior-icon.png" alt=""><i></i><i></i></div><strong>PDP <span>Junior</span></strong><small></small><div class="pdp-load-track"><i></i></div></div>';
      document.body.prepend(overlay);
    }
    overlay.querySelector('small').textContent=label();
    overlay.dataset.mode=mode; overlay.classList.remove('is-done'); started=performance.now();
    timer=setTimeout(hide, 2600); // Never block content indefinitely.
  }
  function hide() {
    clearTimeout(timer); clearTimeout(exitTimer);
    if (!overlay) return;
    const element=overlay; element.classList.add('is-done');
    exitTimer=setTimeout(()=>{element.remove(); if(overlay===element)overlay=null;},reduce.matches?0:200);
  }
  function ready(){const delay=Math.max(0,(reduce.matches?0:180)-(performance.now()-started)); clearTimeout(timer); timer=setTimeout(hide,delay);}
  show();
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',ready,{once:true}); else ready();
  addEventListener('pageshow', e=>{if(e.persisted)hide();});
  addEventListener('pagehide',()=>{clearTimeout(timer);clearTimeout(exitTimer);overlay?.remove();overlay=null;});
  document.addEventListener('click', e=>{
    if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
    const a=e.target.closest('a[href]'); if(!a||a.hasAttribute('download')||(a.target&&a.target!=='_self'))return;
    let u;try{u=new URL(a.href,location.href);}catch{return;}
    if(u.origin!==location.origin||!(/\.html$/.test(u.pathname)||u.pathname==='/'))return;
    if(u.pathname===location.pathname&&u.search===location.search)return;
    // Do not hijack links: native history, browser shortcuts, and validation remain intact.
    show('departure');
  });
  addEventListener('hashchange',()=>{if(document.querySelector('#studio')){show('route');setTimeout(ready,80);}});
})();
