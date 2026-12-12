(function(){
  'use strict';

  const copyByLang={
    uz:{
      title:'Yangiliklar va <span>voqealar</span>',
      subtitle:'PDP Junior hayotidagi tadbirlar, oy qahramonlari, yutuqlar va eng so‘nggi yangiliklar.',
      more:'Batafsil',
      views:'ko‘rildi',
      empty:'Hozircha yangiliklar mavjud emas.',
      modalClose:'Yangilik oynasini yopish',
      prev:'Oldingi',
      next:'Keyingi',
      mediaPrev:'Oldingi media',
      mediaNext:'Keyingi media',
      openSlide:(index)=>`${index + 1}-yangilikni ko‘rish`,
      gotoSlide:(index)=>`${index + 1}-pozitsiyaga o‘tish`,
      watchVideo:'Video',
      photo:'Rasm',
      gallery:'Galereya',
      mediaCount:(current,total)=>`${current}/${total} media`,
      enlarge:'Kattalashtirish',
      mediaDialogClose:'Media oynasini yopish',
      metaTitle:'Yangiliklar va galereya — PDP JUNIOR',
      metaDescription:'PDP Junior tadbirlari, oy qahramonlari, o‘quvchilar yutuqlari va akademiya yangiliklari.'
    },
    ru:{
      title:'Новости и <span>события</span>',
      subtitle:'Мероприятия PDP Junior, герои месяца, достижения учеников и самые свежие новости.',
      more:'Подробнее',
      views:'просмотров',
      empty:'Новостей пока нет.',
      modalClose:'Закрыть окно новости',
      prev:'Назад',
      next:'Далее',
      mediaPrev:'Предыдущее медиа',
      mediaNext:'Следующее медиа',
      openSlide:(index)=>`Открыть новость ${index + 1}`,
      gotoSlide:(index)=>`Перейти к позиции ${index + 1}`,
      watchVideo:'Видео',
      photo:'Фото',
      gallery:'Галерея',
      mediaCount:(current,total)=>`${current}/${total} медиа`,
      enlarge:'Открыть крупно',
      mediaDialogClose:'Закрыть окно медиа',
      metaTitle:'Новости и галерея — PDP JUNIOR',
      metaDescription:'Мероприятия PDP Junior, герои месяца, достижения учеников и новости академии.'
    },
    en:{
      title:'News and <span>events</span>',
      subtitle:'PDP Junior events, heroes of the month, student achievements, and the latest academy news.',
      more:'Read more',
      views:'views',
      empty:'There are no news stories yet.',
      modalClose:'Close news dialog',
      prev:'Previous',
      next:'Next',
      mediaPrev:'Previous media',
      mediaNext:'Next media',
      openSlide:(index)=>`Open story ${index + 1}`,
      gotoSlide:(index)=>`Go to position ${index + 1}`,
      watchVideo:'Video',
      photo:'Photo',
      gallery:'Gallery',
      mediaCount:(current,total)=>`${current}/${total} media`,
      enlarge:'Open full view',
      mediaDialogClose:'Close media dialog',
      metaTitle:'News and gallery — PDP JUNIOR',
      metaDescription:'PDP Junior events, heroes of the month, student achievements, and academy news.'
    }
  };

  let items=[];

  const carousel={index:0,perView:3,maxIndex:0};
  const modalState={itemIndex:0,mediaIndex:0};
  const lightboxState={open:false,itemIndex:0,mediaIndex:0};

  function getLang(){
    const lang=window.KTSettings?.read?.().lang||document.documentElement.lang||'uz';
    return copyByLang[lang]?lang:'uz';
  }

  function getCopy(){ return copyByLang[getLang()]; }

  function text(value,lang){ return typeof value==='string' ? value : (value?.[lang] || value?.uz || ''); }

  function escapeHtml(value){
    return String(value || '').replace(/[&<>\"]/g,(char)=>({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[char]));
  }
  // Rasm/video manzili: faqat http(s), nisbiy yoki data:image. `javascript:`
  // kabi sxemalar bo‘sh qatorga aylanadi.
  function safeUrl(value, {allowDataImage = true} = {}){
    const raw=String(value||'').trim();
    if(!raw) return '';
    if(allowDataImage && /^data:image\//i.test(raw)) return raw;
    if(/^[a-z][a-z0-9+.-]*:/i.test(raw) && !/^https?:/i.test(raw)) return '';
    return raw;
  }

  // iframe faqat https manzilni ochadi.
  function safeEmbedUrl(value){
    const raw=String(value||'').trim();
    return /^https:\/\//i.test(raw) ? raw : '';
  }


  function getPrimaryMedia(item){
    if(Array.isArray(item.media) && item.media.length) return item.media[0];
    return {type:'image',src:item.image,contain:!!item.contain,bg:item.bg};
  }

  function getMediaList(item){
    return Array.isArray(item.media) && item.media.length ? item.media : [getPrimaryMedia(item)];
  }

  function renderCard(item,index,lang,copy){
    const primary=getPrimaryMedia(item);
    const title=text(item.title,lang);
    const containClass=primary.contain?'is-contain':'';
    return `<article class="gallery-news-card" data-news-index="${index}" tabindex="0" aria-label="${escapeHtml(copy.openSlide(index))}">
      <div class="gallery-news-media" style="--news-media-bg:${escapeHtml(primary.bg || item.bg)}">
        <img class="${containClass}" src="${escapeHtml(safeUrl(primary.poster || primary.src))}" alt="${escapeHtml(title)}" loading="lazy" decoding="async">
        <span class="gallery-news-category"><span aria-hidden="true">${escapeHtml(item.icon)}</span>${escapeHtml(text(item.category,lang))}</span>
        <time class="gallery-news-date" datetime="${escapeHtml(String(item.date||'').split('.').reverse().join('-'))}">📅 ${escapeHtml(item.date)}</time>
      </div>
      <div class="gallery-news-body">
        <h2 class="gallery-news-title">${escapeHtml(title)}</h2>
        <p class="gallery-news-description">${escapeHtml(text(item.description,lang))}</p>
        <div class="gallery-news-footer">
          <span class="gallery-news-meta" aria-label="${escapeHtml(String(item.views ?? ''))} ${copy.views}">👁 ${escapeHtml(String(item.views ?? ''))} ${copy.views}</span>
          <button class="gallery-news-more" type="button" data-open-news="${index}">${copy.more} <span aria-hidden="true">→</span></button>
        </div>
      </div>
    </article>`;
  }

  function getPerView(){
    const width=window.innerWidth||document.documentElement.clientWidth||1280;
    if(width <= 760) return 1;
    if(width <= 1040) return 2;
    return 3;
  }

  function renderDots(total,copy){
    const holder=document.getElementById('gallery-news-dots');
    if(!holder) return;
    holder.innerHTML=Array.from({length:Math.max(1,total)},(_,index)=>`<button type="button" class="${index===carousel.index?'active':''}" aria-label="${escapeHtml(copy.gotoSlide(index))}" aria-current="${index===carousel.index?'true':'false'}" data-dot-index="${index}"></button>`).join('');
    holder.querySelectorAll('[data-dot-index]').forEach((button)=>{
      button.addEventListener('click',()=>updateCarousel(Number(button.dataset.dotIndex)));
    });
  }

  function updateCarousel(requestedIndex=carousel.index){
    const root=document.getElementById('galleryNewsCarousel');
    const viewport=document.querySelector('#galleryNewsCarousel .gallery-news-viewport');
    const track=document.getElementById('gallery-news-grid');
    const prev=document.getElementById('galleryNewsPrev');
    const next=document.getElementById('galleryNewsNext');
    if(!root || !viewport || !track) return;
    const cards=[...track.querySelectorAll('.gallery-news-card')];
    if(!cards.length){
      root.classList.add('is-static');
      if(prev) prev.disabled=true;
      if(next) next.disabled=true;
      renderDots(1,getCopy());
      return;
    }
    const perView=Math.min(getPerView(), cards.length);
    const gap=parseFloat(getComputedStyle(track).gap || '24') || 24;
    const viewportStyle=getComputedStyle(viewport);
    const paddingLeft=parseFloat(viewportStyle.paddingLeft || '0') || 0;
    const paddingRight=parseFloat(viewportStyle.paddingRight || '0') || 0;
    const availableWidth=Math.max(0,(viewport.clientWidth || root.clientWidth || 0) - paddingLeft - paddingRight);
    const cardWidth=Math.max(220,(availableWidth - gap * (perView - 1)) / perView);
    cards.forEach((card)=>{
      card.style.width=`${cardWidth}px`;
      card.style.minWidth=`${cardWidth}px`;
      card.style.maxWidth=`${cardWidth}px`;
      card.style.flex=`0 0 ${cardWidth}px`;
    });
    carousel.perView=perView;
    carousel.maxIndex=Math.max(0,cards.length - perView);
    carousel.index=Math.max(0,Math.min(carousel.maxIndex, requestedIndex));
    track.style.transform=`translate3d(-${carousel.index * (cardWidth + gap)}px,0,0)`;
    const visibleStart=carousel.index;
    const visibleEnd=Math.min(cards.length - 1, visibleStart + perView - 1);
    const featured=visibleStart + Math.floor((visibleEnd - visibleStart) / 2);
    cards.forEach((card,index)=>{
      const visible=index>=visibleStart && index<=visibleEnd;
      card.classList.toggle('is-visible',visible);
      card.classList.toggle('is-featured',index===featured && visible);
      card.setAttribute('aria-hidden',visible ? 'false' : 'true');
    });
    root.classList.toggle('is-static', carousel.maxIndex===0);
    if(prev) prev.disabled=carousel.index===0;
    if(next) next.disabled=carousel.index===carousel.maxIndex;
    renderDots(carousel.maxIndex + 1, getCopy());
  }

  function moveGallery(direction){
    updateCarousel(carousel.index + direction);
  }

  function createStageMedia(media,title){
    const containClass=media.contain ? 'is-contain' : '';
    if(media.type === 'video'){
      return `<video class="${containClass}" controls playsinline preload="metadata" poster="${escapeHtml(safeUrl(media.poster))}"><source src="${escapeHtml(safeUrl(media.src, {allowDataImage:false}))}" type="video/mp4"></video>`;
    }
    if(media.type === 'embed'){
      return `<iframe src="${escapeHtml(safeEmbedUrl(media.src))}" title="${escapeHtml(title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
    }
    return `<img class="${containClass}" src="${escapeHtml(safeUrl(media.src))}" alt="${escapeHtml(title)}" decoding="async">`;
  }

  function renderModalMedia(){
    const item=items[modalState.itemIndex];
    const lang=getLang();
    const copy=getCopy();
    const modal=document.getElementById('gallery-news-modal');
    if(!item || !modal) return;
    const mediaList=getMediaList(item);
    modalState.mediaIndex=Math.max(0, Math.min(mediaList.length - 1, modalState.mediaIndex));
    const media=mediaList[modalState.mediaIndex];
    const mediaBox=modal.querySelector('.gallery-news-modal-media');
    if(!mediaBox) return;
    const title=text(item.title,lang);
    mediaBox.innerHTML=`<div class="gallery-news-modal-body">
      <div class="gallery-news-modal-stage-wrap">
        <div class="gallery-news-modal-media-stage" style="background:${escapeHtml(media.bg || item.bg)}">
          ${createStageMedia(media,title)}
          <button class="gallery-news-modal-stage-click" type="button" data-open-lightbox aria-label="${escapeHtml(copy.enlarge)}">⤢ ${copy.enlarge}</button>
          ${mediaList.length > 1 ? `<div class="gallery-news-modal-media-nav"><button type="button" data-media-prev aria-label="${escapeHtml(copy.mediaPrev)}" ${modalState.mediaIndex===0?'disabled':''}>‹</button><button type="button" data-media-next aria-label="${escapeHtml(copy.mediaNext)}" ${modalState.mediaIndex===mediaList.length-1?'disabled':''}>›</button></div>` : ''}
        </div>
      </div>
      <div class="gallery-news-modal-content">
        <div class="gallery-news-modal-kicker"><span>${item.icon} ${escapeHtml(text(item.category,lang))}</span><span>•</span><time>${item.date}</time></div>
        <h2 id="gallery-news-modal-title">${escapeHtml(title)}</h2>
        <p>${escapeHtml(text(item.description,lang))}</p>
        ${mediaList.length > 1 ? `<div class="gallery-news-modal-gallery-block"><div class="gallery-news-modal-gallery-label">${copy.gallery}</div><div class="gallery-news-modal-thumbs gallery-news-modal-thumbs-inline">${mediaList.map((entry,index)=>`<button type="button" class="gallery-news-modal-thumb ${index===modalState.mediaIndex?'active':''}" data-media-thumb="${index}" aria-label="${escapeHtml(entry.type==='video' ? copy.watchVideo : copy.photo)} ${index+1}"><img src="${escapeHtml(safeUrl(entry.poster || entry.src))}" alt="" loading="lazy" decoding="async">${entry.type==='video' || entry.type==='embed' ? '<span>▶</span>' : ''}</button>`).join('')}</div></div>` : ''}
        <div class="gallery-news-modal-meta">
          <span class="gallery-news-modal-chip">👁 ${item.views} ${copy.views}</span>
          <span class="gallery-news-modal-chip">🖼 ${copy.mediaCount(modalState.mediaIndex + 1, mediaList.length)}</span>
        </div>
      </div>
    </div>`;
    mediaBox.querySelector('[data-media-prev]')?.addEventListener('click',()=>{ modalState.mediaIndex -= 1; renderModalMedia(); });
    mediaBox.querySelector('[data-media-next]')?.addEventListener('click',()=>{ modalState.mediaIndex += 1; renderModalMedia(); });
    mediaBox.querySelectorAll('[data-media-thumb]').forEach((button)=>{
      button.addEventListener('click',()=>{ modalState.mediaIndex=Number(button.dataset.mediaThumb); renderModalMedia(); });
    });
    mediaBox.querySelector('[data-open-lightbox]')?.addEventListener('click',()=>openLightbox(modalState.itemIndex, modalState.mediaIndex));
    mediaBox.querySelector('.gallery-news-modal-media-stage img, .gallery-news-modal-media-stage video, .gallery-news-modal-media-stage iframe')?.addEventListener('click',()=>openLightbox(modalState.itemIndex, modalState.mediaIndex));
  }


  function renderLightbox(){
    const box=document.getElementById('gallery-news-lightbox');
    if(!box) return;
    const item=items[lightboxState.itemIndex];
    const mediaList=getMediaList(item);
    const media=mediaList[lightboxState.mediaIndex];
    const lang=getLang();
    const stage=box.querySelector('.gallery-news-lightbox-stage');
    const title=text(item.title,lang);
    const copy=getCopy();
    if(stage) stage.innerHTML=createStageMedia(media,title);
    const titleEl=document.getElementById('gallery-news-lightbox-title');
    const countEl=document.getElementById('gallery-news-lightbox-count');
    if(titleEl) titleEl.textContent=title;
    if(countEl) countEl.textContent=copy.mediaCount(lightboxState.mediaIndex + 1, mediaList.length);
    const prev=box.querySelector('[data-lightbox-prev]');
    const next=box.querySelector('[data-lightbox-next]');
    if(prev) prev.disabled=lightboxState.mediaIndex===0;
    if(next) next.disabled=lightboxState.mediaIndex===mediaList.length-1;
    box.querySelector('.gallery-news-lightbox-close')?.setAttribute('aria-label', copy.mediaDialogClose);
  }

  function openLightbox(itemIndex, mediaIndex){
    const box=document.getElementById('gallery-news-lightbox');
    if(!box) return;
    lightboxState.open=true;
    lightboxState.itemIndex=itemIndex;
    lightboxState.mediaIndex=mediaIndex;
    renderLightbox();
    box.classList.add('open');
    box.setAttribute('aria-hidden','false');
    document.body.style.overflow='hidden';
  }

  function closeLightbox(){
    const box=document.getElementById('gallery-news-lightbox');
    if(!box) return;
    lightboxState.open=false;
    box.classList.remove('open');
    box.setAttribute('aria-hidden','true');
    box.querySelector('.gallery-news-lightbox-stage').innerHTML='';
    document.body.style.overflow=document.getElementById('gallery-news-modal')?.classList.contains('open') ? 'hidden' : '';
  }

  function moveLightbox(direction){
    const item=items[lightboxState.itemIndex];
    const list=getMediaList(item);
    const nextIndex=Math.max(0, Math.min(list.length-1, lightboxState.mediaIndex + direction));
    if(nextIndex===lightboxState.mediaIndex) return;
    lightboxState.mediaIndex=nextIndex;
    modalState.mediaIndex=nextIndex;
    renderLightbox();
    if(document.getElementById('gallery-news-modal')?.classList.contains('open')) renderModalMedia();
  }

  function bindLightbox(){
    const box=document.getElementById('gallery-news-lightbox');
    if(!box || box.dataset.bound) return;
    box.dataset.bound='true';
    box.querySelector('.gallery-news-lightbox-close')?.addEventListener('click',closeLightbox);
    box.querySelector('[data-lightbox-prev]')?.addEventListener('click',()=>moveLightbox(-1));
    box.querySelector('[data-lightbox-next]')?.addEventListener('click',()=>moveLightbox(1));
    box.addEventListener('click',(event)=>{ if(event.target===box) closeLightbox(); });
  }

  async function openModal(index){
    let item=items[index];
    if(item?.id&&window.PDPApi){
      try{
        const payload=await window.PDPApi.public.galleryPost(item.id);
        item=normalizeApiItem(payload?.data||item);
        items[index]=item;
      }catch(_){ /* list payload remains usable */ }
    }
    const modal=document.getElementById('gallery-news-modal');
    if(!item || !modal) return;
    modalState.itemIndex=index;
    modalState.mediaIndex=0;
    modal.querySelector('.gallery-news-modal-content').innerHTML='';
    modal.querySelector('.gallery-news-modal-close')?.setAttribute('aria-label', getCopy().modalClose);
    renderModalMedia();
    modal.classList.add('open');
    modal.setAttribute('aria-hidden','false');
    document.body.style.overflow='hidden';
    modal.querySelector('.gallery-news-modal-close')?.focus();
  }

  function closeModal(){
    const modal=document.getElementById('gallery-news-modal');
    if(!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden','true');
    if(!lightboxState.open) document.body.style.overflow='';
    const mediaBox=modal.querySelector('.gallery-news-modal-media');
    if(mediaBox) mediaBox.innerHTML='';
  }

  function bindModal(){
    const modal=document.getElementById('gallery-news-modal');
    if(!modal || modal.dataset.bound) return;
    modal.dataset.bound='true';
    modal.querySelector('.gallery-news-modal-close')?.addEventListener('click',closeModal);
    modal.addEventListener('click',(event)=>{ if(event.target===modal) closeModal(); });
    document.addEventListener('keydown',(event)=>{
      if(lightboxState.open){
        if(event.key==='Escape') closeLightbox();
        if(event.key==='ArrowLeft') moveLightbox(-1);
        if(event.key==='ArrowRight') moveLightbox(1);
        return;
      }
      if(event.key==='Escape' && modal.classList.contains('open')) closeModal();
      if(event.key==='ArrowLeft' && modal.classList.contains('open')){ if(modalState.mediaIndex>0){ modalState.mediaIndex -= 1; renderModalMedia(); }}
      if(event.key==='ArrowRight' && modal.classList.contains('open')){ const total=getMediaList(items[modalState.itemIndex]).length; if(modalState.mediaIndex < total - 1){ modalState.mediaIndex += 1; renderModalMedia(); }}
    });
  }

  function bindCarousel(){
    const viewport=document.querySelector('#galleryNewsCarousel .gallery-news-viewport');
    const track=document.getElementById('gallery-news-grid');
    if(!viewport || viewport.dataset.bound) return;
    viewport.dataset.bound='true';
    viewport.addEventListener('keydown',(event)=>{
      if(event.key==='ArrowLeft'){ event.preventDefault(); moveGallery(-1); }
      if(event.key==='ArrowRight'){ event.preventDefault(); moveGallery(1); }
    });
    let startX=0;
    let deltaX=0;
    viewport.addEventListener('touchstart',(event)=>{ if(!event.touches[0]) return; startX=event.touches[0].clientX; deltaX=0; },{passive:true});
    viewport.addEventListener('touchmove',(event)=>{ if(!event.touches[0]) return; deltaX=event.touches[0].clientX - startX; },{passive:true});
    viewport.addEventListener('touchend',()=>{ if(Math.abs(deltaX) > 48){ moveGallery(deltaX > 0 ? -1 : 1); } startX=0; deltaX=0; },{passive:true});
    window.addEventListener('resize',()=>updateCarousel(carousel.index),{passive:true});
    track?.addEventListener('click',(event)=>{
      const button=event.target.closest('[data-open-news]');
      if(button){
        event.stopPropagation();
        openModal(Number(button.dataset.openNews));
        return;
      }
      const card=event.target.closest('.gallery-news-card');
      if(card) openModal(Number(card.dataset.newsIndex));
    });
    track?.addEventListener('keydown',(event)=>{
      const card=event.target.closest('.gallery-news-card');
      if(card && (event.key==='Enter' || event.key===' ')){
        event.preventDefault();
        openModal(Number(card.dataset.newsIndex));
      }
    });
  }

  function render(){
    const lang=getLang();
    const copy=getCopy();
    const title=document.getElementById('gallery-news-title');
    const subtitle=document.getElementById('gallery-news-subtitle');
    const grid=document.getElementById('gallery-news-grid');
    const prev=document.getElementById('galleryNewsPrev');
    const next=document.getElementById('galleryNewsNext');
    if(title) title.innerHTML=copy.title;
    if(subtitle) subtitle.textContent=copy.subtitle;
    if(prev) prev.setAttribute('aria-label', copy.prev);
    if(next) next.setAttribute('aria-label', copy.next);

    if(grid){
      grid.innerHTML=items.length ? items.map((item,index)=>renderCard(item,index,lang,copy)).join('') : `<div class="gallery-news-empty">${copy.empty}</div>`;
    }
    document.title=copy.metaTitle;
    const meta=document.querySelector('meta[name="description"]');
    if(meta) meta.setAttribute('content', copy.metaDescription);
    bindCarousel();
    updateCarousel(Math.min(carousel.index, items.length ? items.length - 1 : 0));
  }

  function normalizeApiItem(item){
    return {
      ...item,
      views:item.views||String(item.views_count||0),
      media:(item.media||[]).map(media=>({...media,src:media.src||media.url})),
      image:item.image||item.media?.[0]?.src||item.media?.[0]?.url||''
    };
  }

  async function loadGallery(){
    if(!window.PDPApi){render();return;}
    try{
      const payload=await window.PDPApi.public.gallery();
      items=(payload?.data?.items||[]).map(normalizeApiItem);
     }catch(e){
      items=[];
      const box=document.getElementById('gallery-news-grid');
      if(box)box.innerHTML='<p class="widget-error">Galereyani yuklab bo‘lmadi. <a href="gallery.html">Qayta urinish</a></p>';
      return;
    }
    render();
    const post=new URLSearchParams(location.search).get('post');
    const index=items.findIndex(i=>i.id===post);
    if(index>=0)openModal(index);
  }

  window.moveGalleryNews=moveGallery;

  document.addEventListener('pdp:settings-changed',()=>{ carousel.index=0; render(); });
  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded',()=>{ bindModal(); bindLightbox(); loadGallery(); });
  }else{
    bindModal(); bindLightbox(); loadGallery();
  }
})();
