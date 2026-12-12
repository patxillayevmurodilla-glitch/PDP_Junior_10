
// ── MOBILE NAV ──
function setMobileNav(open){
  const nav=document.getElementById('mnav');
  if(!nav)return;
  nav.classList.toggle('open',!!open);
  document.body.classList.toggle('nav-open',!!open);
  const burger=document.querySelector('.burger');
  if(burger)burger.setAttribute('aria-expanded',String(!!open));
  nav.setAttribute('aria-hidden',String(!open));
}
function togglemob(){const nav=document.getElementById('mnav');setMobileNav(!nav?.classList.contains('open'));}
function closemob(){setMobileNav(false);}

// ── COUNTERS ──
function startCounter(el){
  if(el.dataset.countStarted)return;el.dataset.countStarted='1';
  const target=Number(el.dataset.count)||0;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){el.textContent=target.toLocaleString();return;}
  const start=performance.now(),duration=900;
  const frame=now=>{const p=Math.min(1,(now-start)/duration);el.textContent=Math.round(target*(1-Math.pow(1-p,3))).toLocaleString();if(p<1)requestAnimationFrame(frame);};
  requestAnimationFrame(frame);
}
const counterObserver='IntersectionObserver' in window?new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){startCounter(e.target);counterObserver.unobserve(e.target);}}),{threshold:.35}):null;
document.querySelectorAll('[data-count]').forEach(el=>counterObserver?counterObserver.observe(el):startCounter(el));

// ── AOS ──
const revealObserver='IntersectionObserver' in window?new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('v');revealObserver.unobserve(e.target);}}),{rootMargin:'0px 0px -6% 0px'}):null;
function aos(){document.querySelectorAll('.aos,.aosl,.aosr').forEach(el=>{if(el.dataset.revealReady)return;el.dataset.revealReady='1';if(revealObserver)revealObserver.observe(el);else el.classList.add('v');});}
function revealVisibleFallback(){document.querySelectorAll('.aos,.aosl,.aosr').forEach(el=>{if(!el.classList.contains('v'))el.classList.add('v');});}
aos();
setTimeout(revealVisibleFallback,350);
window.addEventListener('load',()=>setTimeout(revealVisibleFallback,150),{once:true});

// ── TOAST ──
function showToast(msg){
  const t=document.getElementById('toast');if(!t)return;t.textContent=msg;t.classList.add('show');
  setTimeout(()=>t.classList.remove('show'),2800);
}

// ── LEGACY MODAL OVERLAY CLOSE ──
var _tmod=document.getElementById('tmod'); if(_tmod){_tmod.addEventListener('click',e=>{if(e.target===e.currentTarget)_tmod.classList.remove('open')});}
var _cmod=document.getElementById('cmod'); if(_cmod){_cmod.addEventListener('click',e=>{if(e.target===e.currentTarget)_cmod.classList.remove('open')});}

// ── CHAT ──
let chatOpen=false;
function setChat(open){
  chatOpen=!!open;const w=document.getElementById('chatwin'),fab=document.getElementById('fab');if(!w)return;
  w.classList.toggle('open',chatOpen);w.style.display=chatOpen?'flex':'none';w.setAttribute('aria-hidden',String(!chatOpen));
  if(fab)fab.setAttribute('aria-expanded',String(chatOpen));
  if(chatOpen)setTimeout(()=>document.getElementById('chat-input')?.focus(),60);
}
function toggleChat(){setChat(!chatOpen);}
function addMsg(txt,role,cont='chat-msgs'){
  const el=document.getElementById(cont);if(!el)return;
  const row=document.createElement('div');row.className=`cmsg ${role}`;
  const avatar=document.createElement('div');avatar.className='mav';avatar.textContent=role==='bot'?'🤖':'👤';
  const bubble=document.createElement('div');bubble.className='mbub';bubble.textContent=String(txt);
  row.append(avatar,bubble);el.appendChild(row);el.scrollTop=el.scrollHeight;
}
function localReply(text){
  const t=text.toLowerCase();
  if(t.includes('narx')||t.includes('price')||t.includes('qancha')) return "💰 Narxlar: Scratch — 350,000 so'm/oy, Python — 400,000 so'm/oy, Frontend — 300,000 so'm/oy, Robototexnika — 450,000 so'm/oy.";
  if(t.includes('manzil')||t.includes('filial')||t.includes('qayer')) return "📍 Filiallarimiz: Chilonzor, Yashnobod, Xadra, Sergeli va Keles. Har bir filial locationi bosh sahifadagi Filiallar bo‘limida Google Maps orqali ochiladi. Ish vaqti: 09:00–18:00.";
  if(t.includes('kurs')||t.includes('dars')) return "📚 Kurslarimiz: Scratch, Python, Frontend va Robototexnika.";
  if(t.includes('yozil')||t.includes('ariza')) return "✍️ Yozilish uchun ariza qoldiring yoki +998 78 777-74-77 raqamiga murojaat qiling.";
  return "Assalomu alaykum! 😊 Kurslar, narxlar, filiallar yoki yozilish bo'yicha savol bering — yordam beraman.";
}
function sendChat(){const i=document.getElementById('chat-input');if(!i)return;const t=i.value.trim();if(!t)return;addMsg(t,'user','chat-msgs');i.value='';setTimeout(()=>addMsg(localReply(t),'bot','chat-msgs'),500);}
function sendQuick(t){const q=document.getElementById('qrps');if(q)q.style.display='none';addMsg(t,'user','chat-msgs');setTimeout(()=>addMsg(localReply(t),'bot','chat-msgs'),500);}

const pagers={};
function initCardPagination(){setupCardPager('courses','#courses .cgrid','.ccard');}
function setupCardPager(name,gridSel,itemSel){const grid=document.querySelector(gridSel); if(!grid||pagers[name])return; let pager=document.createElement('div'); pager.className='pager'; grid.insertAdjacentElement('afterend',pager); pagers[name]={grid,itemSel,pager,page:1,size:4}; applyCardPager(name,1);}
function eligibleItems(cfg){return [...cfg.grid.querySelectorAll(cfg.itemSel)].filter(el=>el.dataset.filterHidden!=='1');}
function applyCardPager(name,page=1){const cfg=pagers[name]; if(!cfg)return; const items=[...cfg.grid.querySelectorAll(cfg.itemSel)]; const visible=eligibleItems(cfg); const pages=Math.max(1,Math.ceil(visible.length/cfg.size)); cfg.page=Math.min(Math.max(1,page),pages); items.forEach(el=>el.style.display='none'); visible.slice((cfg.page-1)*cfg.size,cfg.page*cfg.size).forEach(el=>el.style.display='block'); cfg.pager.style.display=visible.length>cfg.size?'flex':'none'; cfg.pager.innerHTML=`<button aria-label="Oldingi sahifa" ${cfg.page===1?'disabled':''} onclick="applyCardPager('${name}',${cfg.page-1})">‹</button>`+Array.from({length:pages},(_,i)=>`<button aria-label="${i+1}-sahifa" class="${cfg.page===i+1?'active':''}" onclick="applyCardPager('${name}',${i+1})">${i+1}</button>`).join('')+`<button aria-label="Keyingi sahifa" ${cfg.page===pages?'disabled':''} onclick="applyCardPager('${name}',${cfg.page+1})">›</button>`; if(typeof aos==='function')setTimeout(aos,50);}
function filter(cat,btn){document.querySelectorAll('.fbtn').forEach(b=>b.classList.remove('act')); if(btn)btn.classList.add('act'); document.querySelectorAll('#courses .ccard').forEach(c=>{c.dataset.filterHidden=(cat==='all'||c.dataset.cat===cat)?'0':'1'}); applyCardPager('courses',1);}

// ── ANIMATED SHOWCASE CAROUSELS ──
const showcaseCarousels=new Map();
function getShowcaseCards(state){return [...state.track.querySelectorAll(state.cardSelector)];}
function getShowcasePerView(state){
  const width=window.innerWidth||document.documentElement.clientWidth||1280;
  if(width<760)return 1;
  if(width<920)return 2;
  if(width<1180)return state.name==='portfolio'?3:2;
  return state.name==='portfolio'?4:3;
}
function sizeShowcase(state,cards,perView){
  const trackStyle=window.getComputedStyle(state.track);
  const viewportStyle=window.getComputedStyle(state.viewport);
  const gap=parseFloat(trackStyle.gap)||parseFloat(trackStyle.columnGap)||24;
  const paddingLeft=parseFloat(viewportStyle.paddingLeft||'0')||0;
  const paddingRight=parseFloat(viewportStyle.paddingRight||'0')||0;
  const contentWidth=Math.max(0,(state.viewport.clientWidth||state.root.clientWidth||0)-paddingLeft-paddingRight);
  const available=Math.max(220,contentWidth-gap*(perView-1));
  const cardWidth=Math.max(220,Math.floor((available/perView)*100)/100);
  cards.forEach(card=>{
    const widthValue=`${cardWidth}px`;
    card.style.setProperty('width',widthValue,'important');
    card.style.setProperty('min-width',widthValue,'important');
    card.style.setProperty('max-width',widthValue,'important');
    card.style.setProperty('flex',`0 0 ${widthValue}`,'important');
  });
  state.gap=gap;
  state.cardWidth=cardWidth;
  state.contentWidth=contentWidth;
  state.perView=perView;
}
function updateShowcase(state,requestedIndex=state.index){
  const cards=getShowcaseCards(state);
  if(!cards.length){
    state.root.classList.add('is-static');
    state.index=0;state.track.style.transform='translate3d(0,0,0)';
    if(state.prev)state.prev.disabled=true;
    if(state.next)state.next.disabled=true;
    return;
  }
  const perView=Math.min(getShowcasePerView(state),cards.length);
  sizeShowcase(state,cards,perView);
  const maxIndex=Math.max(0,cards.length-perView);
  state.index=Math.max(0,Math.min(maxIndex,requestedIndex));
  const rawOffset=state.index*(state.cardWidth+state.gap);
  const trackWidth=cards.length*state.cardWidth+Math.max(0,cards.length-1)*state.gap;
  const maxOffset=Math.max(0,trackWidth-state.contentWidth);
  const offset=Math.min(rawOffset,maxOffset);
  state.track.style.transform=`translate3d(${-offset}px,0,0)`;
  const visibleStart=state.index;
  const visibleEnd=Math.min(cards.length-1,state.index+perView-1);
  const focusIndex=visibleStart+Math.floor((visibleEnd-visibleStart)/2);
  cards.forEach((card,index)=>{
    const isVisible=index>=visibleStart&&index<=visibleEnd;
    card.classList.toggle('is-visible',isVisible);
    card.classList.toggle('is-featured',index===focusIndex&&isVisible);
    card.setAttribute('aria-hidden',isVisible?'false':'true');
    card.tabIndex=isVisible?0:-1;
  });
  state.root.classList.toggle('is-static',maxIndex===0);
  if(state.prev)state.prev.disabled=state.index===0;
  if(state.next)state.next.disabled=state.index===maxIndex;
}
function moveShowcase(name,direction){const state=showcaseCarousels.get(name);if(state)updateShowcase(state,state.index+direction);}
function initShowcaseCarousel(name,config){
  const root=document.getElementById(config.rootId),track=document.getElementById(config.trackId);
  if(!root||!track)return;
  let state=showcaseCarousels.get(name);
  if(!state){
    state={name,root,viewport:root.querySelector('.showcase-viewport')||root,track,cardSelector:config.cardSelector,prev:document.getElementById(config.prevId),next:document.getElementById(config.nextId),index:0,gap:24,cardWidth:0,contentWidth:0,perView:1};
    showcaseCarousels.set(name,state);
    window.addEventListener('resize',()=>updateShowcase(state,state.index),{passive:true});
    state.viewport.addEventListener('keydown',event=>{
      if(event.key==='ArrowLeft'){event.preventDefault();moveShowcase(name,-1);}
      if(event.key==='ArrowRight'){event.preventDefault();moveShowcase(name,1);}
    });
  }else{
    state.cardSelector=config.cardSelector;
  }
  requestAnimationFrame(()=>updateShowcase(state,Math.min(state.index,Math.max(0,getShowcaseCards(state).length-1))));
}
function initHomeShowcases(){
  initShowcaseCarousel('course',{rootId:'courseCarousel',trackId:'courseTrack',cardSelector:'.ccard',prevId:'coursePrev',nextId:'courseNext'});
  initShowcaseCarousel('mentor',{rootId:'mentorCarousel',trackId:'mentorTrack',cardSelector:'.tcard',prevId:'mentorPrev',nextId:'mentorNext'});
  initShowcaseCarousel('portfolio',{rootId:'portfolioCarousel',trackId:'portfolioGrid',cardSelector:'.portfolio-card',prevId:'portfolioPrev',nextId:'portfolioNext'});
  initShowcaseCarousel('branch',{rootId:'branchCarousel',trackId:'branchGrid',cardSelector:'.branch-card',prevId:'branchPrev',nextId:'branchNext'});
}

// ── HOME BRANCHES ──
const BRANCHES=[
  {
    "id": "chilonzor",
    "name": "PDP Junior Chilonzor filiali",
    "address": "Chilonzor, Toshkent",
    "phone": "+998 78 777-74-77",
    "hours": "09:00–18:00",
    "students": "Google Maps",
    "image": "static/img/branches/chilonzor.svg",
    "district": "Toshkent · Chilonzor",
    "lat": 41.269696,
    "lng": 69.191275,
    "mapUrl": "https://www.google.com/maps?q=41.269696,69.191275&ll=41.269696,69.191275&z=16"
  },
  {
    "id": "yashnobod",
    "name": "PDP Junior Yashnobod filiali",
    "address": "Yashnobod, Toshkent",
    "phone": "+998 78 777-74-77",
    "hours": "09:00–18:00",
    "students": "Google Maps",
    "image": "static/img/branches/yashnobod.svg",
    "district": "Toshkent · Yashnobod",
    "lat": 41.286979,
    "lng": 69.347923,
    "mapUrl": "https://www.google.com/maps?q=41.286979,69.347923&ll=41.286979,69.347923&z=16"
  },
  {
    "id": "xadra",
    "name": "PDP Junior Xadra filiali",
    "address": "Xadra, Toshkent",
    "phone": "+998 78 777-74-77",
    "hours": "09:00–18:00",
    "students": "Google Maps",
    "image": "static/img/branches/xadra.svg",
    "district": "Toshkent · Xadra",
    "lat": 41.323782,
    "lng": 69.242141,
    "mapUrl": "https://www.google.com/maps?q=41.323782,69.242141&ll=41.323782,69.242141&z=16"
  },
  {
    "id": "sergeli",
    "name": "PDP Junior Sergeli filiali",
    "address": "Sergeli, Toshkent",
    "phone": "+998 78 777-74-77",
    "hours": "09:00–18:00",
    "students": "Google Maps",
    "image": "static/img/branches/sergeli.svg",
    "district": "Toshkent · Sergeli",
    "lat": 41.234219,
    "lng": 69.215551,
    "mapUrl": "https://www.google.com/maps?q=41.234219,69.215551&ll=41.234219,69.215551&z=16"
  },
  {
    "id": "keles",
    "name": "PDP Junior Keles filiali",
    "address": "Keles, Toshkent viloyati",
    "phone": "+998 78 777-74-77",
    "hours": "09:00–18:00",
    "students": "Google Maps",
    "image": "static/img/branches/keles.svg",
    "district": "Toshkent viloyati · Keles",
    "lat": 41.393477,
    "lng": 69.206462,
    "mapUrl": "https://www.google.com/maps?q=41.393477,69.206462&ll=41.393477,69.206462&z=16"
  }
];
function escapeHtmlText(value){return String(value??'').replace(/[&<>'"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[char]));}
function branchMapUrl(item){
  if(item.mapUrl)return item.mapUrl;
  if(Number.isFinite(Number(item.lat))&&Number.isFinite(Number(item.lng))){
    const lat=Number(item.lat),lng=Number(item.lng);
    return `https://www.google.com/maps?q=${lat},${lng}&ll=${lat},${lng}&z=16`;
  }
  const query=`${item.name||''}, ${item.address||''}`.trim();
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
function branchCard(item,index){
  const name=escapeHtmlText(item.name||'PDP Junior filiali');
  const address=escapeHtmlText(item.address||'Manzil kiritilmagan');
  const phone=escapeHtmlText(item.phone||'+998 78 777-74-77');
  const hours=escapeHtmlText(item.hours||'09:00–18:00');
  const students=escapeHtmlText(item.students||'PDP Junior');
  const district=escapeHtmlText(item.district||'PDP Junior');
  const image=escapeHtmlText(item.image||'');
  const coords=Number.isFinite(Number(item.lat))&&Number.isFinite(Number(item.lng))?`${Number(item.lat).toFixed(6)}, ${Number(item.lng).toFixed(6)}`:'';
  const route=escapeHtmlText(branchMapUrl(item));
  const delay=(index*.06).toFixed(2);
  return `<article class="bcard branch-card aos" style="transition-delay:${delay}s" data-branch-id="${escapeHtmlText(item.id||index)}">
    <a class="branch-media" href="${route}" target="_blank" rel="noopener noreferrer" aria-label="${name} manzilini Google xaritada ochish">
      ${image?`<img alt="${name} rasmi" loading="lazy" decoding="async" src="${image}"/>`:''}
      <span class="branch-map-badge">Google Maps</span>
      <span class="branch-pin" aria-hidden="true">📍</span>
    </a>
    <div class="branch-body">
      <div class="branch-kicker">${district}</div>
      <h3 class="bname">${name}</h3>
      <p class="baddr">📍 ${address}${coords?`<br/><small>Location: ${coords}</small>`:''}</p>
      <div class="btags"><span class="btag">⏰ ${hours}</span><span class="btag">📞 ${phone}</span><span class="btag">🗺️ ${students}</span></div>
      <a class="bbtn branch-route" href="${route}" target="_blank" rel="noopener noreferrer">Location ochish 🗺️</a>
    </div>
  </article>`;
}
function renderBranches(data=BRANCHES){
  const grid=document.getElementById('branchGrid');if(!grid)return;
  const rows=Array.isArray(data)?data:[];
  grid.dataset.count=String(rows.length);
  grid.innerHTML=rows.length?rows.map(branchCard).join(''):'<div class="portfolio-empty">Hozircha filiallar ro‘yxati qo‘shilmagan.</div>';
  if(typeof aos==='function')setTimeout(aos,20);
  window.setTimeout(()=>initShowcaseCarousel('branch',{rootId:'branchCarousel',trackId:'branchGrid',cardSelector:'.branch-card',prevId:'branchPrev',nextId:'branchNext'}),0);
}

// ── STUDENT PORTFOLIO ──
const PORTFOLIOS=[
  {id:1,name:'Memory Quest',url:'gallery.html',image:'static/img/portfolio/demo-1.webp',desc:'Rangli kartalarni juftlash, vaqt va natijani hisoblashga asoslangan interaktiv Scratch o‘yini.',student:'Muhammadali Sagdiyev',category:'Scratch',year:'2026'},
  {id:2,name:'MegaMark Store',url:'gallery.html',image:'static/img/portfolio/demo-2.webp',desc:'Mahsulot qidiruvi, bannerlar va qulay katalogga ega zamonaviy elektron savdo sahifasi.',student:'Hamidulla Mamadalimov',category:'Frontend',year:'2026'},
  {id:3,name:'Night Market',url:'gallery.html',image:'static/img/portfolio/demo-3.webp',desc:'Qorong‘i mavzu, yorqin aksentlar va moslashuvchan kartalar bilan yaratilgan e-commerce loyiha.',student:'Shaxriyor Zayniddinov',category:'UI / Web',year:'2025'},
  {id:4,name:'Eco Tracker',url:'gallery.html',image:'static/img/portfolio/eco-tracker.svg',desc:'Kunlik ekologik odatlarni belgilash va natijalarni sodda diagrammada ko‘rsatadigan dashboard.',student:'Madina Rustamova',category:'JavaScript',year:'2026'},
  {id:5,name:'Robot Lab',url:'gallery.html',image:'static/img/portfolio/robot-lab.svg',desc:'Robot sensori, motor holati va topshiriqlar ketma-ketligini boshqarish uchun yaratilgan panel.',student:'Azizbek Karimov',category:'Robototexnika',year:'2025'},
  {id:6,name:'Space Explorer',url:'gallery.html',image:'static/img/portfolio/space-explorer.svg',desc:'Sayyoralar haqida qisqa ma’lumot, missiyalar va animatsion kosmik xaritani birlashtirgan loyiha.',student:'Nilufar Sobirova',category:'Scratch',year:'2026'},
  {id:7,name:'Study Planner',url:'gallery.html',image:'static/img/portfolio/study-planner.svg',desc:'Dars jadvali, vazifalar ustuvorligi va haftalik progressni kuzatishga mo‘ljallangan ilova.',student:'Jasur Abdullayev',category:'Python / Web',year:'2025'},
  {id:8,name:'Art Gallery',url:'gallery.html',image:'static/img/portfolio/art-gallery.svg',desc:'O‘quvchi rasmlarini turkumlash, ko‘rish va sevimlilarga saqlash imkonini beruvchi kreativ galereya.',student:'Farzona Ismoilova',category:'Frontend',year:'2026'}
];

function safePortfolioUrl(value){
  const raw=String(value||'').trim();
  if(!raw||/^(?:javascript|data):/i.test(raw))return '#';
  try{const url=new URL(raw,location.href);return ['http:','https:','file:'].includes(url.protocol)?url.href:'#';}catch(error){return '#';}
}
function portfolioCard(item){
  const name=escapeHtmlText(item.name||'Nomsiz loyiha');
  const desc=escapeHtmlText(item.desc||'O‘quvchi yaratgan loyiha');
  const student=escapeHtmlText(item.student||'PDP Junior o‘quvchisi');
  const category=escapeHtmlText(item.category||'O‘quvchi loyihasi');
  const year=escapeHtmlText(item.year||'2026');
  const projectUrl=safePortfolioUrl(item.url);
  const imageUrl=item.image?escapeHtmlText(item.image):'';
  return `<article class="portfolio-card" data-portfolio-id="${escapeHtmlText(item.id)}">
    <a class="portfolio-media" href="${projectUrl}" aria-label="${name} loyihasini ochish">
      <div class="portfolio-media-frame">
        <div class="portfolio-image-fallback" aria-hidden="true"><span>Portfolio</span><strong>${name}</strong></div>
        ${imageUrl?`<img alt="${name} loyihasi rasmi" loading="lazy" decoding="async" src="${imageUrl}" onerror="this.remove()"/>`:''}
      </div>
    </a>
    <div class="portfolio-body">
      <h3 class="portfolio-title">${name}</h3>
      <div class="portfolio-student"><span class="portfolio-student-badge">👤</span><span>${student}</span></div>
      <p class="portfolio-desc">${desc}</p>
      <div class="portfolio-meta-row"><span class="portfolio-chip">${category}</span><span class="portfolio-chip">${year}</span></div>
      <a class="portfolio-open" href="${projectUrl}">Ko‘rish <span aria-hidden="true">→</span></a>
    </div>
  </article>`;
}
function renderPortfolios(data=PORTFOLIOS){
  const grid=document.getElementById('portfolioGrid');if(!grid)return;
  const rows=Array.isArray(data)?data:[];
  grid.dataset.count=String(rows.length);
  grid.innerHTML=rows.length?rows.map(portfolioCard).join(''):'<div class="portfolio-empty">Hozircha portfolio loyihalari qo‘shilmagan.</div>';
  if(typeof aos==='function')setTimeout(aos,20);
  window.setTimeout(()=>initShowcaseCarousel('portfolio',{rootId:'portfolioCarousel',trackId:'portfolioGrid',cardSelector:'.portfolio-card',prevId:'portfolioPrev',nextId:'portfolioNext'}),0);
}

function renderCourses(data){
  const track=document.getElementById('courseTrack');if(!track)return;
  track.innerHTML=(Array.isArray(data)?data:[]).map((item,index)=>`<div class="ccard aos" style="transition-delay:${(index*.08).toFixed(2)}s"><div class="cthumb"><div class="course-logo-image-wrap">${item.image?`<img alt="${escapeHtmlText(item.name)} logo" class="course-logo-image" src="${escapeHtmlText(item.image)}"/>`:'📚'}</div></div><div class="cbody"><span class="ctag">${escapeHtmlText(item.name)}</span><h3 class="ctitle">${escapeHtmlText(item.name)}</h3><p class="cdesc">${escapeHtmlText(item.description||'')}</p><small>${Number(item.module_count||0)} modul • ${Number(item.lesson_count||0)} dars</small></div><div class="cfoot course-foot-clean"><button class="cenroll" onclick="openCourseAriza(this.closest('.ccard').querySelector('.ctitle').textContent)" type="button">Yozilish</button></div></div>`).join('');
}

function renderMentors(data){
  const track=document.getElementById('mentorTrack');if(!track)return;
  track.innerHTML=(Array.isArray(data)?data:[]).map(item=>`<article class="tcard"><div class="tphoto-wrap"><div class="tphoto">${item.avatar?`<img alt="${escapeHtmlText(item.name)}" loading="lazy" src="${escapeHtmlText(item.avatar)}"/>`:'👨‍🏫'}</div></div><h3 class="tname">${escapeHtmlText(item.name)}</h3><div class="tsubj" data-i18n-keep>${escapeHtmlText(item.role||'Mentor')}</div><p class="tbio">${escapeHtmlText(item.bio||`${item.exp||''} tajriba • ${item.studentsCount||''} o‘quvchi`)}</p></article>`).join('');
}

// Empty responses are valid; report actual failures per section, not as a global alert.
function publicHomeRows(payload){
  const rows=Array.isArray(payload)?payload:payload?.data;
  if(!Array.isArray(rows)||rows.some(item=>!item||typeof item!=='object'||Array.isArray(item)))throw new Error('API ro‘yxat formati noto‘g‘ri');
  return rows;
}
function homeSectionMessage(track, text, retry){
  const old=track.parentElement.querySelector('[data-home-status]');
  if(old)old.remove();
  if(!text)return;
  const status=document.createElement('div');status.dataset.homeStatus='1';
  status.className='portfolio-empty home-data-status';status.setAttribute('role','status');
  const message=document.createElement('span');message.textContent=text;status.append(message);
  if(retry){const button=document.createElement('button');button.type='button';button.className='text-link';button.textContent='Qayta urinish';button.addEventListener('click',retry);status.append(button);}
  track.insertAdjacentElement('afterend',status);
}
async function loadPublicHomeData(){
  if(!window.PDPApi)return;
  const api=window.PDPApi.public;
  const sections=[
    ['courseTrack','Kurslar',api.courses,renderCourses],
    ['mentorTrack','Mentorlar',api.mentors,renderMentors],
    ['portfolioGrid','Portfoliolar',api.portfolios,renderPortfolios],
    ['branchGrid','Filiallar',api.branches,rows=>renderBranches(rows.map(item=>({...item,image:(Array.isArray(item.album)?item.album:[]).find(media=>media?.type==='image')?.url||item.image||''})))],
  ];
  await Promise.all(sections.map(async ([id,label,fetchRows,render])=>{
    const track=document.getElementById(id);if(!track)return;
    async function load(){
      if(track.dataset.homeLoading==='1')return;
      track.dataset.homeLoading='1';track.setAttribute('aria-busy','true');
      homeSectionMessage(track,label+' yuklanmoqda…');
      try{
        const rows=publicHomeRows(await fetchRows());
        track.dataset.homeLoaded='1';
        if(rows.length){render(rows);homeSectionMessage(track,'');}
        else{track.replaceChildren();homeSectionMessage(track,label+' hozircha bazaga qo‘shilmagan.');}
      }catch(error){
        console.warn('[PDP] '+label,error);
        // Keep previous cards only when previously loaded from the API.
        if(track.dataset.homeLoaded!=='1')track.replaceChildren();
        homeSectionMessage(track,label+' yuklanmadi. Server aloqasini tekshiring.',load);
      }finally{
        track.dataset.homeLoading='0';track.removeAttribute('aria-busy');
        initHomeShowcases();aos();setTimeout(initCardPagination,50);
      }
    }
    await load();
  }));
}

window.addEventListener('DOMContentLoaded',()=>{
  if(window.PDPApi) loadPublicHomeData(); else {renderPortfolios();renderBranches();initHomeShowcases();setTimeout(initCardPagination,50);}
  const application=getApplicationModal();if(application){application.setAttribute('aria-hidden','true');application.addEventListener('click',event=>{if(event.target===application)closeAriza();});}
  const thanks=document.getElementById('rahmat-modal');if(thanks){thanks.setAttribute('aria-hidden','true');thanks.addEventListener('click',event=>{if(event.target===thanks)closeRahmat();});}
});



// ── APPLICATION FORM (shared by all public pages) ──
let applicationCountdown=null;
function getApplicationModal(){return document.getElementById('ariza-modal');}
function openAriza(){
  const modal=getApplicationModal();if(!modal)return;
  modal.classList.add('open');modal.style.display='flex';modal.setAttribute('aria-hidden','false');
  const block=document.getElementById('ariza-form-block');if(block)block.style.display='block';
  setTimeout(()=>document.getElementById('ariza-ism')?.focus(),60);
}
function closeAriza(){const modal=getApplicationModal();if(!modal)return;modal.classList.remove('open');modal.style.display='none';modal.setAttribute('aria-hidden','true');}
function clearArizaErr(){const err=document.getElementById('ariza-err');if(err){err.style.display='none';err.textContent='';}}
function validUzPhone(value){const digits=String(value||'').replace(/\D/g,'').replace(/^998/,'');return digits.length===9;}
// Ariza backendga yuboriladi (POST /api/leads). Ilgari forma hech narsa
// yubormasdan "Rahmat" oynasini ko'rsatardi — arizalar yo'qolardi.
const LEAD_FALLBACK_MESSAGE='⚠️ Arizani yuborib bo‘lmadi. Iltimos, +998 78 777-74-77 raqamiga qo‘ng‘iroq qiling.';
async function sendLead(body){
  if(!window.PDPApi?.public?.createLead)throw new Error(LEAD_FALLBACK_MESSAGE);
  try{return await window.PDPApi.public.createLead(body);}
  catch(error){
    if(error&&error.status===400&&error.message)throw error;
    throw new Error(LEAD_FALLBACK_MESSAGE);
  }
}
async function submitAriza(){
  const nameInput=document.getElementById('ariza-ism'),phoneInput=document.getElementById('ariza-tel'),err=document.getElementById('ariza-err');
  if(!nameInput||!phoneInput)return false;
  const name=nameInput.value.trim(),phone=phoneInput.value.trim();
  if(!name){if(err){err.textContent='⚠️ Ismingizni kiriting!';err.style.display='block';}nameInput.focus();return false;}
  if(!validUzPhone(phone)){if(err){err.textContent='⚠️ Telefon raqamini 9 ta raqam bilan kiriting.';err.style.display='block';}phoneInput.focus();return false;}
  const button=document.getElementById('ariza-btn'),course=document.getElementById('ariza-kurs')?.value||'';
  if(err)err.style.display='none';
  if(button){button.disabled=true;button.dataset.label=button.dataset.label||button.textContent;button.textContent='⏳ Yuborilmoqda...';}
  try{
    await sendLead({name,phone,course,source:'application'});
  }catch(error){
    if(err){err.textContent=error.message||LEAD_FALLBACK_MESSAGE;err.style.display='block';}
    return false;
  }finally{
    if(button){button.disabled=false;button.textContent=button.dataset.label||'📨 Ariza yuborish';}
  }
  nameInput.value='';phoneInput.value='';
  closeAriza();const who=document.getElementById('rahmat-ism');if(who)who.textContent=name.split(/\s+/)[0];
  const thanks=document.getElementById('rahmat-modal');if(thanks){thanks.classList.add('open');thanks.style.display='flex';thanks.setAttribute('aria-hidden','false');startCountdown();}
  return true;
}
async function submitContactForm(event){
  event.preventDefault();
  const form=event.currentTarget;
  const value=(name)=>String(form.elements[name]?.value||'').trim();
  if(!validUzPhone(value('phone'))){showToast('⚠️ Telefon raqamini to‘liq kiriting.');form.elements.phone?.focus();return;}
  const button=form.querySelector('[type="submit"]');
  if(button)button.disabled=true;
  try{
    await sendLead({name:value('name'),phone:value('phone'),subject:value('subject'),message:value('message'),website:value('website'),source:'contact'});
    showToast('✅ Xabaringiz yuborildi! Tez orada bog‘lanamiz. 💛');
    form.reset();
  }catch(error){
    showToast(error.message||LEAD_FALLBACK_MESSAGE);
  }finally{
    if(button)button.disabled=false;
  }
}
function startCountdown(){
  let sec=10;const el=document.getElementById('cd-sec');if(applicationCountdown)clearInterval(applicationCountdown);if(el)el.textContent=String(sec);
  applicationCountdown=setInterval(()=>{sec-=1;if(el)el.textContent=String(sec);if(sec<=0)closeRahmat();},1000);
}
function closeRahmat(){
  if(applicationCountdown)clearInterval(applicationCountdown);applicationCountdown=null;
  const modal=document.getElementById('rahmat-modal');if(modal){modal.classList.remove('open');modal.style.display='none';modal.setAttribute('aria-hidden','true');}
}
function openCourseAriza(courseName){openAriza();const select=document.getElementById('ariza-kurs');if(select&&courseName){const option=[...select.options].find(o=>o.text===courseName);if(option)select.value=option.value||option.text;}}
function submitHeroLead(event){
  event.preventDefault();const name=document.getElementById('hero-lead-name'),phone=document.getElementById('hero-lead-phone'),err=document.getElementById('hero-lead-error');
  if(err)err.textContent='';if(!name?.value.trim()){if(err)err.textContent='Ismingizni kiriting.';name?.focus();return;}
  if(!validUzPhone(phone?.value)){if(err)err.textContent='Telefon raqamini to‘liq kiriting.';phone?.focus();return;}
  const appName=document.getElementById('ariza-ism'),appPhone=document.getElementById('ariza-tel');if(appName)appName.value=name.value.trim();if(appPhone)appPhone.value=phone.value;
  const form=event.currentTarget;
  // Ariza modali ochiladi: yuborilmasa xato o‘sha yerda ko‘rinadi.
  const btn=form.querySelector('button[type=submit]');
  if(btn.disabled)return;
  window.Orbit.busy(btn);
  submitAriza().then((ok)=>{if(ok)form.reset();else if(err)err.textContent=document.getElementById('ariza-err')?.textContent||LEAD_FALLBACK_MESSAGE;}).finally(()=>window.Orbit.busy(btn,false));
}
