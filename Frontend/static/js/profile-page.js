function openPanel(id){
  closePanel();
  syncSettingsUI();
  document.getElementById('panel-'+id)?.classList.add('open');
  document.getElementById('panel-overlay')?.classList.add('open');
}

function closePanel(){
  document.querySelectorAll('.settings-panel').forEach(panel=>panel.classList.remove('open'));
  document.getElementById('panel-overlay')?.classList.remove('open');
}

function openLightbox(src,name){
  const image=document.getElementById('lightbox-img');
  const label=document.getElementById('lightbox-name');
  const lightbox=document.getElementById('lightbox');
  if(image) image.src=src;
  if(label) label.textContent=name;
  lightbox?.classList.add('open');
}

function closeLightbox(){
  document.getElementById('lightbox')?.classList.remove('open');
}

function openAchievement(name,icon,desc,progress){
  const modal=document.getElementById('achieve-modal');
  const iconEl=document.getElementById('am-icon');
  const nameEl=document.getElementById('am-name');
  const descEl=document.getElementById('am-desc');
  const progressEl=document.getElementById('am-progress');
  if(iconEl) iconEl.textContent=icon;
  if(nameEl) nameEl.textContent=name;
  if(descEl) descEl.textContent=desc;
  if(progressEl) progressEl.textContent='Holat: '+progress;
  if(modal) modal.style.display='flex';
}

async function savePasswordSettings(){
  const inputs=[...document.querySelectorAll('#panel-password .panel-input')];
  const current=inputs[0]?.value||'';
  const next=inputs[1]?.value||'';
  const repeat=inputs[2]?.value||'';
  if(!current||!next||!repeat){
    showToast("Parol maydonlarini to'ldiring");
    return;
  }
  if(next!==repeat){
    showToast('Yangi parollar mos emas');
    return;
  }
  const submit=document.querySelector('#panel-password .panel-btn');
  if(submit.disabled)return;
  Orbit.busy(submit);
  try{
    const result=await window.PDPApi.student.changePassword({old_password:current,new_password:next,confirm_password:repeat});
    showToast(result?.message||'Parol muvaffaqiyatli o‘zgartirildi.');
  }catch(error){
    showToast(error?.message||'Parolni o‘zgartirib bo‘lmadi.');
    return;
  }finally{Orbit.busy(submit,false)}
  inputs.forEach(input=>{input.value='';});
  closePanel();
}

function syncSettingsUI(){
  window.KTSettings?.apply(window.KTSettings?.read?.()||{lang:'uz'});
}

let toastTimer;
function showToast(message){
  const toast=document.getElementById('toast');
  if(!toast) return;
  toast.textContent=message;
  toast.style.opacity='1';
  toast.style.transform='translateX(-50%) translateY(0)';
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>{
    toast.style.opacity='0';
    toast.style.transform='translateX(-50%) translateY(16px)';
  },2800);
}

document.getElementById('achieve-modal')?.addEventListener('click',function(event){
  if(event.target===this) this.style.display='none';
});

document.addEventListener('DOMContentLoaded',syncSettingsUI);

document.addEventListener('DOMContentLoaded',function(){
  const trigger=document.querySelector('[data-profile-lightbox]');
  if(!trigger) return;
  const openCurrentAvatar=function(){
    const user=window.KTAuth?.currentUser?.();
    const image=trigger.querySelector('img');
    openLightbox(image?.getAttribute('src')||'static/img/avatars/student-custom.webp',user?.name||'O‘quvchi');
  };
  trigger.addEventListener('click',openCurrentAvatar);
  trigger.addEventListener('keydown',function(event){
    if(event.key==='Enter'||event.key===' '){
      event.preventDefault();
      openCurrentAvatar();
    }
  });
});

function loadImageFile(file){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onerror=()=>reject(new Error('Rasmni o‘qib bo‘lmadi.'));
    reader.onload=()=>{
      const image=new Image();
      image.onerror=()=>reject(new Error('Rasm formati qo‘llab-quvvatlanmaydi.'));
      image.onload=()=>resolve(image);
      image.src=String(reader.result||'');
    };
    reader.readAsDataURL(file);
  });
}

async function prepareAvatar(file){
  const image=await loadImageFile(file);
  const maxSide=512;
  const ratio=Math.min(1,maxSide/Math.max(image.naturalWidth||image.width,image.naturalHeight||image.height));
  const width=Math.max(1,Math.round((image.naturalWidth||image.width)*ratio));
  const height=Math.max(1,Math.round((image.naturalHeight||image.height)*ratio));
  const canvas=document.createElement('canvas');
  canvas.width=width;
  canvas.height=height;
  const context=canvas.getContext('2d',{alpha:false});
  if(!context) throw new Error('Rasmni tayyorlab bo‘lmadi.');
  context.fillStyle='#ffffff';
  context.fillRect(0,0,width,height);
  context.drawImage(image,0,0,width,height);
  let result=canvas.toDataURL('image/webp',0.86);
  if(result.length>1_200_000) result=canvas.toDataURL('image/jpeg',0.74);
  return result;
}

function profileFromPayload(payload){
  const root=payload?.data??payload??{};
  return root.student||root.profile||root.user||root.data||root;
}

function avatarFromPayload(payload){
  const root=payload?.data??payload??{};
  const profile=profileFromPayload(payload);
  const candidates=[
    profile?.image,
    profile?.image_url,
    profile?.avatar_url,
    profile?.avatar,
    profile?.profile_image,
    root?.image,
    root?.image_url,
    root?.avatar_url,
    root?.profile_image
  ].map(item=>item&&typeof item==='object'?(item.url||item.src||item.href||''):item);
  const value=candidates.find(item=>{
    if(typeof item!=='string'||!item.trim()) return false;
    const source=item.trim();
    return /^(data:image\/|https?:\/\/|\/|\.{1,2}\/)/i.test(source)||source.includes('/')||/\.(avif|gif|jpe?g|png|svg|webp)(?:\?|#|$)/i.test(source);
  });
  if(!value) return '';
  try{
    return new URL(value,window.PDPApi?.BASE_URL||location.href).href;
  }catch(_){
    return value;
  }
}

function cacheSafeAvatar(source){
  if(!/^https?:/i.test(source)) return source;
  try{
    const url=new URL(source);
    if(url.search) return source;
    url.searchParams.set('v',String(Date.now()));
    return url.href;
  }catch(_){
    return source;
  }
}

function canDisplayAvatar(source){
  return new Promise(resolve=>{
    if(!source) return resolve(false);
    const image=new Image();
    const timer=window.setTimeout(()=>resolve(false),8000);
    image.onload=()=>{
      window.clearTimeout(timer);
      resolve(Boolean(image.naturalWidth&&image.naturalHeight));
    };
    image.onerror=()=>{
      window.clearTimeout(timer);
      resolve(false);
    };
    image.src=source;
  });
}

function showProfileAvatar(source,fallback){
  if(!source) return;
  document.querySelectorAll('[data-student-avatar],.profile-avatar-button img,.tb-user img').forEach(image=>{
    let fallbackTried=false;
    image.onerror=()=>{
      if(fallback&&!fallbackTried){
        fallbackTried=true;
        image.src=fallback;
      }
    };
    image.src=source;
    image.hidden=false;
  });
}

function applyProfileAvatar(source,profile,fallback){
  if(!source) return;
  showProfileAvatar(source,fallback);
  window.KTAuth?.saveAvatar?.(source);
  const student={...(profile&&typeof profile==='object'?profile:{}),image:source};
  window.PDPStudentTopbar?.setData?.({student});
  document.dispatchEvent(new CustomEvent('pdp:student-data',{detail:{student}}));
}

function syncProfileIdentity(extra){
  const cached=window.PDPApi?.identity?.get?.()||{};
  const data={...cached,...(extra||{})};
  const name=document.getElementById('profile-display-name');
  const branch=document.getElementById('profile-branch');
  const course=document.getElementById('profile-course');
  if(name&&data.full_name) name.textContent=data.full_name;
  if(branch){
    const branchName=String(data.branch_name||'').trim();
    branch.textContent=branchName?(/filial/i.test(branchName)?branchName:`${branchName} filiali`):'PDP Junior';
  }
  if(course){
    const courseName=String(data.course_name||'').trim();
    course.textContent=courseName?(/kurs/i.test(courseName)?courseName:`${courseName} kursi`):'Kurs';
  }
}

function formatSom(value){
  const number=Number(value||0);
  return `${Math.round(number).toLocaleString('uz-UZ')} so‘m`;
}

/* ---------- Haqiqiy ko‘rsatkichlar (dashboard + reyting) ---------- */
async function loadProfileStats(){
  const [dashboard,ranking]=await Promise.all([
    window.PDPApi.student.dashboard().catch(()=>null),
    window.PDPApi.student.rankingMe({scope:'all',period:'all'}).catch(()=>null)
  ]);
  const data=dashboard?.data||{};
  const coins=Number(data.coins?.total_coin);
  const coinsEl=document.getElementById('profile-coins');
  if(coinsEl&&Number.isFinite(coins)){
    coinsEl.removeAttribute('data-coin-pending');
    window.Orbit?.wallet(coins);
    coinsEl.textContent=coins.toLocaleString('uz-UZ');
  }
  const rank=Number(ranking?.data?.rank);
  const rankEl=document.getElementById('profile-rank');
  if(rankEl) rankEl.textContent=Number.isFinite(rank)&&rank>0?`${rank}-o‘rin`:'—';
  const debt=Number(data.finance?.all_debtor||0);
  const debtEl=document.getElementById('profile-debt');
  const debtLabel=document.getElementById('profile-debt-label');
  if(debtEl){
    debtEl.textContent=!data.finance?'—':debt>0?formatSom(debt):'Qarz yo‘q';
    debtEl.classList.toggle('is-debt',debt>0);
    if(debtLabel) debtLabel.textContent=debt>0?'Qarzdorlik':'To‘lov holati';
  }
  if(data.student){
    window.PDPApi?.identity?.set?.(data.student,data.course);
    syncProfileIdentity({course_name:data.course?.name});
  }
  if(!dashboard) {
    const zone=document.querySelector('.profile-achievements-card');
    if(zone)zone.innerHTML='<p role="alert">Natijalarni olib bo‘lmadi. <a href="profile.html">Yangilash</a></p>';
    return;
  }
  renderAchievements(data,ranking?.data);
}

/* ---------- Yutuqlar: faqat haqiqiy ma’lumotdan hisoblanadi ---------- */
function achievementRules(data,ranking){
  const scores=data.scores||{};
  const coins=data.coins||{};
  const finance=data.finance||{};
  const total=Number(scores.total_score||0);
  const testScore=Number(scores.local_test_score||0);
  const coinTotal=Number(coins.total_coin||0)+Number(coins.spent_coin||0);
  const attendance=Number(finance.attendance_average_percent||0);
  const debt=Number(finance.all_debtor||0);
  const streak=Number(ranking?.student?.streak||data.student?.streak_days||0);
  const rank=Number(ranking?.rank||0);
  const modules=Array.isArray(data.module_barchart)?data.module_barchart:[];
  const completedModules=modules.filter(m=>Number(m.percent??m.result_percent??m.progress??0)>=100).length;
  const pct=(value,goal)=>Math.max(0,Math.min(100,Math.round(value/goal*100)));
  return [
    {icon:'🚀',subject:'Boshlanish',name:'Birinchi qadam',desc:'PDP Junior portaliga kirib, o‘qishni boshlagansiz.',value:1,goal:1,progressText:'Bajarildi'},
    {icon:'⭐',subject:'Ball',name:'100 ball',desc:'Umumiy ballingiz 100 ga yetdi.',value:total,goal:100,progressText:`${total} / 100 ball`},
    {icon:'🏅',subject:'Ball',name:'500 ball',desc:'Umumiy ballingiz 500 ga yetdi.',value:total,goal:500,progressText:`${total} / 500 ball`},
    {icon:'🧠',subject:'Testlar',name:'Test ustasi',desc:'Portal testlaridan 50 ball to‘pladingiz.',value:testScore,goal:50,progressText:`${testScore} / 50 ball`},
    {icon:'🪙',subject:'Coin',name:'Coin yig‘uvchi',desc:'Jami 100 coin ishlab topdingiz.',value:coinTotal,goal:100,progressText:`${coinTotal} / 100 coin`},
    {icon:'🔥',subject:'Faollik',name:'7 kunlik seriya',desc:'Ketma-ket 7 kun faol bo‘ldingiz.',value:streak,goal:7,progressText:`${streak} / 7 kun`},
    {icon:'📅',subject:'Davomat',name:'Davomat a’lochisi',desc:'O‘rtacha davomat 90% dan yuqori.',value:attendance,goal:90,progressText:`${Math.round(attendance)}% / 90%`},
    {icon:'📚',subject:'Modullar',name:'Modul yakunlandi',desc:'Kamida bitta modulni 100% yakunladingiz.',value:completedModules,goal:1,progressText:`${completedModules} ta modul`},
    {icon:'🏆',subject:'Reyting',name:'TOP-10',desc:'Umumiy reytingda eng yaxshi 10 talik ichidasiz.',value:rank>0?Math.max(0,11-rank):0,goal:1,progressText:rank>0?`Hozir ${rank}-o‘rin`:'Reyting hisoblanmoqda'},
    {icon:'💳',subject:'To‘lov',name:'Qarzsiz o‘quvchi',desc:'To‘lovlar bo‘yicha qarzdorlik yo‘q.',value:debt>0?0:1,goal:1,progressText:debt>0?`Qarz: ${formatSom(debt)}`:'Qarz yo‘q'}
  ].map(item=>({...item,earned:item.value>=item.goal,percent:pct(item.value,item.goal)}));
}

function renderAchievements(data,ranking){
  const grid=document.getElementById('achieve-grid');
  if(!grid) return;
  const items=achievementRules(data||{},ranking||{});
  const earned=items.filter(item=>item.earned).length;
  const summary=document.getElementById('achievements-summary');
  if(summary) summary.textContent=`${earned} / ${items.length} yutuq ochildi`;
  grid.replaceChildren(...items.map(item=>{
    const card=document.createElement('button');
    card.type='button';
    card.className='achieve-item'+(item.earned?' earned':'');
    card.setAttribute('aria-label',`${item.name}: ${item.earned?'ochilgan':'hali ochilmagan'}`);
    const stars=item.earned?3:item.percent>=66?2:item.percent>=33?1:0;
    card.innerHTML=`<div class="ai-icon">${item.icon}</div><div class="ai-subj">${item.subject}</div><div class="ai-name">${item.name}</div><div class="ai-stars">${[0,1,2].map(i=>`<span class="${i<stars?'lit':''}">★</span>`).join('')}</div><div class="ai-progress" aria-hidden="true"><i style="width:${item.percent}%"></i></div>`;
    card.addEventListener('click',()=>openAchievement(item.name,item.icon,item.desc,item.earned?'Ochilgan ✓':item.progressText));
    return card;
  }));
}

function bindAvatarUpload(){
  const input=document.getElementById('profile-avatar-input');
  const uploadButton=document.getElementById('profile-avatar-upload');
  if(!input||!uploadButton) return;
  uploadButton.addEventListener('click',()=>input.click());
  input.addEventListener('change',async()=>{
    const file=input.files?.[0];
    input.value='';
    if(!file) return;
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)){
      showToast('JPG, PNG yoki WEBP formatidagi rasmni tanlang.');
      return;
    }
    if(file.size>5*1024*1024){
      showToast('Rasm hajmi 5 MB dan oshmasligi kerak.');
      return;
    }
    const originalLabel=uploadButton.getAttribute('aria-label')||'Profil rasmini yuklash';
    uploadButton.disabled=true;
    uploadButton.classList.add('is-loading');
    uploadButton.setAttribute('aria-label','Rasm tayyorlanmoqda');
    const previousAvatar=document.querySelector('.profile-avatar-button img')?.src||window.KTAuth?.avatarSource?.()||'static/img/avatars/student-custom.webp';
    try{
      const preview=await prepareAvatar(file);
      showProfileAvatar(preview,previousAvatar);
      uploadButton.setAttribute('aria-label','Rasm serverga yuklanmoqda');
      const result=await window.PDPApi.student.updateProfileImage(file);
      let profile=profileFromPayload(result);
      let avatar=avatarFromPayload(result);
      if(!avatar){
        try{
          const refreshed=await window.PDPApi.student.profile();
          profile=profileFromPayload(refreshed);
          avatar=avatarFromPayload(refreshed);
        }catch(_){
          // Upload muvaffaqiyatli bo‘lsa, tayyorlangan lokal preview ko‘rsatiladi.
        }
      }
      const serverAvatar=cacheSafeAvatar(avatar);
      const displayAvatar=serverAvatar&&await canDisplayAvatar(serverAvatar)?serverAvatar:preview;
      applyProfileAvatar(displayAvatar,profile,preview);
      showToast(result?.message||'Profil rasmi yangilandi.');
    }catch(error){
      showProfileAvatar(previousAvatar);
      showToast(error?.message||'Rasmni yangilab bo‘lmadi.');
    }finally{
      uploadButton.disabled=false;
      uploadButton.classList.remove('is-loading');
      uploadButton.setAttribute('aria-label',originalLabel);
    }
  });
}

async function loadProfile(){
  try{
    const payload=await window.PDPApi.student.profile();
    const profile=profileFromPayload(payload);
    const name=document.getElementById('profile-display-name');
    if(name) name.textContent=profile.full_name||[profile.first_name,profile.last_name].filter(Boolean).join(' ')||'O‘quvchi';
    window.PDPApi?.identity?.set?.(profile);
    const avatar=cacheSafeAvatar(avatarFromPayload(payload));
    const fallback=window.KTAuth?.avatarSource?.()||'static/img/avatars/student-custom.webp';
    if(avatar&&await canDisplayAvatar(avatar)) applyProfileAvatar(avatar,profile,fallback);
    else if(fallback) applyProfileAvatar(fallback,profile);
    else document.dispatchEvent(new CustomEvent('pdp:student-data',{detail:{student:profile}}));
  }catch(error){
    showToast(error?.message||'Profilni yuklab bo‘lmadi.');
  }
}

document.addEventListener('DOMContentLoaded',()=>{
  syncProfileIdentity();
  bindAvatarUpload();
  loadProfile();
  loadProfileStats().catch(()=>{
    const grid=document.getElementById('achieve-grid');
    if(grid) grid.innerHTML='<div class="achieve-loading">Yutuqlarni yuklab bo‘lmadi. Sahifani yangilang.</div>';
  });
});

document.addEventListener('keydown',e=>{
 if(e.key!=='Escape')return;
 document.getElementById('achieve-modal').style.display='none';
 closeLightbox();closePanel();
});
