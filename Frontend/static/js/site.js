(function(){
  'use strict';
  const q=(s,r=document)=>r.querySelector(s);
  const qa=(s,r=document)=>[...r.querySelectorAll(s)];

  function setYear(){qa('[data-current-year]').forEach(el=>el.textContent=String(new Date().getFullYear()));}
  function syncMobileNav(){
    const nav=q('#mnav'), burger=q('.burger');
    if(!nav||!burger)return;
    const open=nav.classList.contains('open');
    burger.setAttribute('aria-expanded',String(open));
    nav.setAttribute('aria-hidden',String(!open));
    document.body.classList.toggle('nav-open',open);
  }
  function syncChat(){
    const win=q('#chatwin'), fab=q('#fab');
    if(!win||!fab)return;
    const open=win.classList.contains('open')||win.style.display==='flex';
    win.setAttribute('aria-hidden',String(!open));
    fab.setAttribute('aria-expanded',String(open));
    if(open)setTimeout(()=>q('#chat-input')?.focus(),50);
  }
  function enhanceClickableElements(){
    qa('[onclick]').filter(el=>!el.matches('button,a,input,select,textarea')).forEach(el=>{
      if(!el.hasAttribute('role'))el.setAttribute('role','button');
      if(!el.hasAttribute('tabindex'))el.tabIndex=0;
      el.classList.add('clickable-control');
      el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.click();}});
    });
  }
  function enhanceDialogs(){
    qa('.mov').forEach(dialog=>{
      dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');
      const heading=q('h1,h2,h3',dialog);
      if(heading){if(!heading.id)heading.id='dialog-title-'+Math.random().toString(36).slice(2,8);dialog.setAttribute('aria-labelledby',heading.id);}
    });
    const chat=q('#chatwin');if(chat){chat.setAttribute('role','dialog');chat.setAttribute('aria-label','PDP Junior AI yordamchi');}
  }
  function phoneMask(input){
    if(!input||input.dataset.maskReady)return;input.dataset.maskReady='1';
    input.addEventListener('input',()=>{
      let d=input.value.replace(/\D/g,'').replace(/^998/,'').slice(0,9);
      const p=[];if(d.length)p.push(d.slice(0,2));if(d.length>2)p.push(d.slice(2,5));if(d.length>5)p.push(d.slice(5,7));if(d.length>7)p.push(d.slice(7,9));
      input.value=p.join('-');
    });
  }
  function closeOnEscape(e){
    if(e.key!=='Escape')return;
    if(q('#mnav.open')){window.closemob?.();syncMobileNav();return;}
    if(q('#chatwin.open')){if(typeof window.toggleStudentChat==='function')window.toggleStudentChat(false);else window.toggleChat?.();syncChat();return;}
    const open=qa('.mov.open').at(-1);if(open){const close=q('.mx,.cx',open);close?.click();}
  }
  function init(){
    setYear();syncMobileNav();syncChat();enhanceClickableElements();enhanceDialogs();
    qa('input[type="tel"]').forEach(phoneMask);
    document.addEventListener('keydown',closeOnEscape);
    q('.burger')?.addEventListener('click',()=>setTimeout(syncMobileNav));
    q('.mnav-close')?.addEventListener('click',()=>setTimeout(syncMobileNav));
    q('#fab')?.addEventListener('click',()=>setTimeout(syncChat));
    qa('#chatwin .cx').forEach(b=>b.addEventListener('click',()=>setTimeout(syncChat)));
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
  window.PDPSite={syncMobileNav,syncChat};
})();
