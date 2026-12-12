(function(){
  'use strict';

  const HEADINGS={
    uz:'PDP Junior <span>jamoasi</span>',
    ru:'<span>Команда</span> PDP Junior',
    en:'PDP Junior <span>team</span>'
  };
  const META={
    uz:{title:'Biz haqimizda — PDP JUNIOR',description:'PDP Junior akademiyasi, ta’lim metodikasi va bolalar uchun IT muhiti haqida.',prev:'Oldingi yo‘nalish',next:'Keyingi yo‘nalish',dot:(index)=>`${index + 1}-yo‘nalishga o‘tish`},
    ru:{title:'О нас — PDP JUNIOR',description:'Об академии PDP Junior, методике обучения и современной IT-среде для детей.',prev:'Предыдущее направление',next:'Следующее направление',dot:(index)=>`Перейти к направлению ${index + 1}`},
    en:{title:'About us — PDP JUNIOR',description:'Learn about PDP Junior Academy, its teaching approach, and its modern IT environment for children.',prev:'Previous pathway',next:'Next pathway',dot:(index)=>`Go to pathway ${index + 1}`}
  };

  const mobileCarousel={index:0,maxIndex:0,cardWidth:0,bound:false,suppressClick:false,resizeTimer:0};

  function getLang(){
    const lang=(window.KTSettings&&window.KTSettings.read().lang)||'uz';
    return META[lang]?lang:'uz';
  }

  function apply(){
    const lang=getLang();
    const data=META[lang]||META.uz;
    document.title=data.title;
    const heading=document.querySelector('.about-team-hero .stitle');
    if(heading){
      heading.setAttribute('data-no-translate','');
      heading.innerHTML=HEADINGS[lang]||HEADINGS.uz;
    }
    const description=document.querySelector('meta[name="description"]');
    if(description) description.setAttribute('content',data.description);
    document.documentElement.dataset.aboutLanguage=lang;
    const prev=document.getElementById('fusionMobilePrev');
    const next=document.getElementById('fusionMobileNext');
    if(prev) prev.setAttribute('aria-label',data.prev);
    if(next) next.setAttribute('aria-label',data.next);

  }


  function getOriginalCards(){
    return [...document.querySelectorAll('.fusion-ecosystem-scene > .fusion-track-card')];
  }

  function getMobileCards(){
    return [...document.querySelectorAll('#fusionMobileTrack > .fusion-track-card')];
  }

  function renderMobileDots(){
    const holder=document.getElementById('fusionMobileDots');
    if(!holder) return;
    const data=META[getLang()]||META.uz;
    const total=mobileCarousel.maxIndex+1;
    holder.innerHTML=Array.from({length:Math.max(1,total)},(_,index)=>
      `<button type="button" class="${index===mobileCarousel.index?'active':''}" data-fusion-dot="${index}" aria-label="${data.dot(index)}" ${index===mobileCarousel.index?'aria-current="true"':''}></button>`
    ).join('');
    holder.querySelectorAll('[data-fusion-dot]').forEach((button)=>{
      button.addEventListener('click',()=>updateMobileCarousel(Number(button.dataset.fusionDot)));
    });
  }

  function updateMobileCarousel(requestedIndex=mobileCarousel.index, immediate=false){
    const viewport=document.querySelector('#fusionMobileCarousel .fusion-mobile-viewport');
    const track=document.getElementById('fusionMobileTrack');
    const prev=document.getElementById('fusionMobilePrev');
    const next=document.getElementById('fusionMobileNext');
    if(!viewport||!track) return;

    const cards=getMobileCards();
    if(!cards.length){
      if(prev) prev.disabled=true;
      if(next) next.disabled=true;
      mobileCarousel.index=0;
      mobileCarousel.maxIndex=0;
      mobileCarousel.cardWidth=0;
      renderMobileDots();
      return;
    }

    /* One page is always exactly the visible viewport width. */
    const viewportWidth=Math.max(220,Math.round(viewport.getBoundingClientRect().width||viewport.clientWidth));
    mobileCarousel.cardWidth=viewportWidth;
    mobileCarousel.maxIndex=Math.max(0,cards.length-1);
    mobileCarousel.index=Math.max(0,Math.min(mobileCarousel.maxIndex,Number(requestedIndex)||0));

    track.style.setProperty('display','flex','important');
    track.style.setProperty('gap','0px','important');
    track.style.setProperty('width',`${viewportWidth*cards.length}px`,'important');
    track.style.setProperty('min-width',`${viewportWidth*cards.length}px`,'important');
    track.style.setProperty('max-width',`${viewportWidth*cards.length}px`,'important');

    cards.forEach((card)=>{
      const width=`${viewportWidth}px`;
      card.style.setProperty('box-sizing','border-box','important');
      card.style.setProperty('width',width,'important');
      card.style.setProperty('min-width',width,'important');
      card.style.setProperty('max-width',width,'important');
      card.style.setProperty('flex',`0 0 ${width}`,'important');
      card.style.setProperty('margin','0','important');
    });

    /* Force layout, then use the real card position instead of accumulated math. */
    void track.offsetWidth;
    const activeCard=cards[mobileCarousel.index];
    const offset=activeCard ? activeCard.offsetLeft : mobileCarousel.index*viewportWidth;
    if(immediate) track.style.setProperty('transition','none','important');
    track.style.transform=`translate3d(${-offset}px,0,0)`;
    if(immediate){
      requestAnimationFrame(()=>track.style.removeProperty('transition'));
    }

    cards.forEach((card,index)=>{
      const active=index===mobileCarousel.index;
      card.classList.toggle('is-active',active);
      card.setAttribute('aria-hidden',active?'false':'true');
      card.tabIndex=active?0:-1;
    });
    if(prev) prev.disabled=mobileCarousel.index===0;
    if(next) next.disabled=mobileCarousel.index===mobileCarousel.maxIndex;
    renderMobileDots();
  }

  function moveMobileCarousel(direction){
    updateMobileCarousel(mobileCarousel.index+direction);
  }

  function buildMobileCarousel(){
    const track=document.getElementById('fusionMobileTrack');
    if(!track) return;
    const originals=getOriginalCards();
    track.innerHTML='';
    originals.forEach((card)=>{
      const clone=card.cloneNode(true);
      clone.removeAttribute('aria-hidden');
      clone.classList.remove('is-active');
      track.appendChild(clone);
    });
    mobileCarousel.index=0;
    requestAnimationFrame(()=>requestAnimationFrame(()=>updateMobileCarousel(0,true)));
  }

  function bindMobileCarousel(){
    if(mobileCarousel.bound) return;
    const viewport=document.querySelector('#fusionMobileCarousel .fusion-mobile-viewport');
    const prev=document.getElementById('fusionMobilePrev');
    const next=document.getElementById('fusionMobileNext');
    if(!viewport) return;
    mobileCarousel.bound=true;
    prev?.addEventListener('click',()=>moveMobileCarousel(-1));
    next?.addEventListener('click',()=>moveMobileCarousel(1));
    viewport.addEventListener('keydown',(event)=>{
      if(event.key==='ArrowLeft'){
        event.preventDefault();
        moveMobileCarousel(-1);
      }
      if(event.key==='ArrowRight'){
        event.preventDefault();
        moveMobileCarousel(1);
      }
    });

    let startX=0;
    let deltaX=0;
    viewport.addEventListener('touchstart',(event)=>{
      const touch=event.touches&&event.touches[0];
      if(!touch) return;
      startX=touch.clientX;
      deltaX=0;
      mobileCarousel.suppressClick=false;
    },{passive:true});
    viewport.addEventListener('touchmove',(event)=>{
      const touch=event.touches&&event.touches[0];
      if(!touch) return;
      deltaX=touch.clientX-startX;
      if(Math.abs(deltaX)>12) mobileCarousel.suppressClick=true;
    },{passive:true});
    viewport.addEventListener('touchend',()=>{
      if(Math.abs(deltaX)>46) moveMobileCarousel(deltaX>0?-1:1);
      startX=0;
      deltaX=0;
      setTimeout(()=>{mobileCarousel.suppressClick=false;},80);
    },{passive:true});
    viewport.addEventListener('click',(event)=>{
      if(!mobileCarousel.suppressClick) return;
      event.preventDefault();
      event.stopPropagation();
    },true);
    window.addEventListener('resize',()=>{
      clearTimeout(mobileCarousel.resizeTimer);
      mobileCarousel.resizeTimer=setTimeout(()=>updateMobileCarousel(mobileCarousel.index,true),80);
    },{passive:true});
  }

  function init(){
    apply();
    buildMobileCarousel();
    bindMobileCarousel();
  }

  document.addEventListener('pdp:settings-changed',()=>{
    apply();
    buildMobileCarousel();
  });

  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init);
  else init();
})();
