(function () {
  'use strict';

  const PAGE = (location.pathname.split('/').pop() || 'dashboard.html').toLowerCase();
  let lastTrigger = null;

  const help = document.createElement('button');
  help.className='dock-help';
  help.type='button';
  help.setAttribute('aria-controls','chatwin');
  help.setAttribute('aria-expanded','false');
  help.innerHTML='<img src="static/img/pdp-junior-icon.png" alt=""><span>Yordam</span>';
  help.onclick=()=>window.toggleStudentChat();
  document.querySelector('.dock')?.append(help);
  const pageReplies = {
    'coin.html': [
      [['sovg‘a', 'sovg', 'maqsad'], 'Jamg‘arish maqsadidan sovg‘ani tanlang. U shu brauzerda saqlanadi. Tanlov coin sarflamaydi.'],
      [['test', 'coin', 'tanga', 'balans'], 'Har bir savolga ilk to‘g‘ri javob uchun 1 coin beriladi. Coinlarim sahifasida kirim va xarajatlarni ko‘ring.']
    ],
    'bilim.html': [
      [['savol', 'test', 'javob'], 'Javobni tanlab yuboring yoki vaqt tugashidan oldin «Testni yakunlash» orqali barcha tanlovlarni yuboring.'],
      [['natija','ball'], 'Oxirgi natijalardan testni oching. Xato va javobsiz savollarni alohida ko‘rishingiz mumkin.']
    ],
    'dashboard.html': [
      [['reyting', 'rating', 'ball', 'natija'], '📊 Umumiy natijalar dashboarddagi ko‘rsatkichlar kartasida ko‘rinadi.'],
      [['coin', 'tanga', 'balans'], '🪙 Coin balansi dashboard va do‘kon bo‘limlarida bir xil hisobdan olinadi.'],
      [['qarz', 'to‘lov', 'tolov', 'davomat'], '✅ Qarzdorlik va davomat ma’lumotlari moliya kartasida ko‘rsatiladi.'],
      [['dars', 'lesson', 'jadval'], '📅 Keyingi dars ma’lumoti dashboarddagi dars kartasida yangilanadi.']
    ],
    'lessons.html': [
      [['modul'], '📚 Modullar tartib bilan berilgan. Modul kartasini ochsangiz, ichidagi darslar ko‘rinadi.'],
      [['test', 'savol'], '📝 Darsni tanlang; tizim shu darsga tegishli test savollarini ochadi.'],
      [['natija', 'ball'], '⭐ Test yakunlangach foiz, to‘g‘ri javoblar va sarflangan vaqt ko‘rsatiladi.']
    ],
    'payment.html': [
      [['to‘lov', 'tolov', 'qarz', 'karta'], '💳 Click, Payme yoki Paynet tugmasini bosing — to‘lov ilovasi alohida oynada ochiladi. Hisob-fakturalar va to‘lov tarixi shu sahifada ko‘rinadi.']
    ],
    'shop.html': [
      [['do‘kon', 'dokkon', 'mahsulot', 'sovg‘a'], '🛍️ Sovg‘a olish uchun yetarli coin bo‘lishi kerak. Balans har bir xariddan keyin avtomatik yangilanadi.']
    ],
    'profile.html': [
      [['profil', 'sozlama', 'parol'], '👤 Profil bo‘limida shaxsiy ma’lumotlar, til, ko‘rinish va parol sozlamalari mavjud.']
    ]
  };

  const commonReplies = [
    [['reyting', 'rating', "o'rin", 'orin'], '⭐ Reyting va umumiy natijalar dashboardda ko‘rsatiladi.'],
    [['fan', 'kurs', 'python', 'frontend', 'scratch', 'robot'], '📚 Kurs va dars ma’lumotlarini “Darslar” bo‘limidan ko‘rishingiz mumkin.'],
    [['vazifa', 'uy ishi', 'dars', 'lesson'], '📝 Joriy dars va topshiriqlar “Darslar” bo‘limida joylashgan.'],
    [['profil', 'sertifikat', 'yutuq'], '👤 Profil bo‘limida shaxsiy ma’lumotlar, yutuqlar va sertifikatlar saqlanadi.'],
    [['coin', 'tanga', 'balans', 'do‘kon', 'dokkon'], '🪙 Coin balansini topbar, profil yoki do‘kon sahifasida tekshirishingiz mumkin.']
  ];

  function chatWindow() { return document.getElementById('chatwin'); }

  function setOpen(open) {
    const win = chatWindow();
    const fab = document.getElementById('fab');
    if (!win) return;
    if (open) lastTrigger = document.activeElement;
    win.classList.toggle('open', Boolean(open));
    win.style.display = open ? 'flex' : 'none';
    win.setAttribute('aria-hidden', String(!open));
    help.setAttribute('aria-expanded',String(Boolean(open)));
    if (fab) fab.setAttribute('aria-expanded', String(Boolean(open)));
    if (open) setTimeout(() => document.getElementById('chat-input')?.focus(), 60);
    else if (lastTrigger instanceof HTMLElement) lastTrigger.focus();
  }

  function appendMessage(text, role) {
    const list = document.getElementById('student-chat-msgs');
    if (!list) return;
    const row = document.createElement('div');
    row.className = `cmsg ${role}`;
    const avatar = document.createElement('div');
    avatar.className = 'mav';
    avatar.textContent = role === 'bot' ? '🤖' : '👤';
    const bubble = document.createElement('div');
    bubble.className = 'mbub';
    bubble.textContent = String(text || '');
    row.append(avatar, bubble);
    list.appendChild(row);
    list.scrollTop = list.scrollHeight;
  }

  function replyTo(text) {
    const value = String(text || '').toLocaleLowerCase('uz');
    const rules = [...(pageReplies[PAGE] || []), ...commonReplies];
    const match = rules.find(([keywords]) => keywords.some((keyword) => value.includes(keyword)));
    return match ? match[1] : 'Student paneli bo‘yicha darslar, coinlar, profil va to‘lovlar haqida savol berishingiz mumkin. 😊';
  }

  function send(text) {
    const value = String(text || '').trim().slice(0, 500);
    if (!value) return;
    appendMessage(value, 'user');
    setTimeout(() => appendMessage(replyTo(value), 'bot'), 300);
  }

  window.toggleStudentChat = function (forceOpen) {
    const win = chatWindow();
    if (!win) return;
    const isOpen = win.classList.contains('open') && win.style.display !== 'none';
    setOpen(typeof forceOpen === 'boolean' ? forceOpen : !isOpen);
  };

  window.sendStudentChat = function () {
    const input = document.getElementById('chat-input');
    if (!input) return;
    send(input.value);
    input.value = '';
  };

  window.sendStudentQuick = function (text) {
    const quick = document.getElementById('student-qrps');
    if (quick) quick.hidden = true;
    send(text);
  };

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && chatWindow()?.classList.contains('open')) setOpen(false);
  });
})();
