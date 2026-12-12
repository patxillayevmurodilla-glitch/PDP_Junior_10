# PDP Junior 10.1 — Full Stack + Demo

9.0 frontend va berilgan Django backend birlashtirildi. Bitta lokal serverda sayt, admin va API ishlashi uchun sozlandi. 20 ta HTML sahifa mavjud. `Frontend/` va `PDPJuniorBackend/` papkalarini birga saqlang.

## Windows / PyCharm

1. ZIPni oching. Python 3.12 o‘rnatilgan bo‘lishi kerak.
2. `START_WINDOWS.bat` faylini ishga tushiring. U virtual muhit, paketlar, lokal `.env`, migratsiyalar va serverni tayyorlaydi. Yoki PyCharm terminalida (PowerShell):

```powershell
cd PDPJuniorBackend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe setup_local.py
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py check
.\.venv\Scripts\python.exe manage.py runserver
```

- Sayt: http://127.0.0.1:8000/
- Admin: http://127.0.0.1:8000/admin/
- Swagger: http://127.0.0.1:8000/swagger/ (avval root manzilda edi)
- Bepul mashq: http://127.0.0.1:8000/practice.html
- Health: http://127.0.0.1:8000/health

Admin uchun alohida `python manage.py createsuperuser` buyrug‘i. O‘quvchi login/SMS esa mavjud tashqi PDP autentifikatsiya servisi orqali ishlaydi. Admin paroli o‘quvchi SMS tizimining o‘rnini bosmaydi. `register.html` mavjud ariza yo‘li; o‘quvchi hisobini avtomatik yaratmaydi. Real SMS, PDP akkaunti, ma'lumotlar va to‘lov integratsiyasi uchun haqiqiy ruxsat/konfiguratsiya kerak. Hech qanday SMS yoki coin sun’iy tasdiqlanmaydi.

## Yangiliklar

- Barcha sahifalarda brendli kirish/chiqish loading; hash navigatsiyada progress chizig‘i, timeout va browser Back/Forward tiklanishi.
- Ctrl+K qidiruv, mobil tugma, internet uzilishi haqida bildirishnoma, klaviatura focus va reduced-motion.
- Bepul Python, Frontend, Mantiq mashqlari: har birida 5 tadan, izoh va lokal eng yaxshi natija. Rasmiy test va coin hisobiga ta’sir qilmaydi.
- Bir xil origin API, eski hardcoded frontend server olib tashlandi; alohida hosting uchun `config.js` sozlamasi mavjud.
- SMS resend muvaffaqiyatsiz bo‘lsa xato qaytadi. Dashboard bo‘sh obyektlar va JSON xatolariga chidamliroq.
- Original API yo‘llari va Django modellari saqlangan; Swagger `/swagger/` ga ko‘chgan.
- `.env` va shaxsiy media/users arxivga kiritilmadi; haqiqiy sirlar va mavjud DB/media alohida xavfsiz boshqarilishi kerak. Eski `.env` da haqiqiy sirlar bo‘lgan bo‘lsa, ularni yangilang.

## Production

Original `PDPJuniorBackend/DEPLOY.md` va `.env.prod.example` bo‘yicha sozlang. Docker Compose konteksti endi bir pog‘ona yuqori; Dockerfile frontendni ham image ichiga oladi. Qo‘lda build: loyiha ildizidan `docker build -f PDPJuniorBackend/Dockerfile .`. Production uchun DEBUG=0, PostgreSQL, Redis, maxfiy kalitlar, TLS va haqiqiy PDP integratsiya sozlamalari kerak. Mavjud production DBga ulashdan oldin zaxira nusxa oling.

## Tekshiruv

- 20 HTML sahifada lokal href/src fayllari mavjud va takroriy HTML ID aniqlanmadi.
- 25 JS fayli `node --check` orqali tekshirildi.
- Python `compileall` sintaksis tekshiruvi bajarildi.
- Chromium HTTP navigatsiyasi muhit siyosati (`ERR_BLOCKED_BY_ADMINISTRATOR`) tomonidan bloklandi. Django paketlari bu muhitda o‘rnatilmadi (paket repozitori mavjud emas), shuning uchun runtime testlar va SMS/DB/to‘lov integratsiyasi tasdiqlanmagan. Lokal muhitda `python manage.py test app.tests_portal` va `python manage.py test` ni bajaring.

## Internet manbalari

- https://developer.mozilla.org/en-US/docs/Web/API/Window/pageshow_event
- https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40media/prefers-reduced-motion
- https://web.dev/learn/performance/optimize-resource-loading/

Ushbu manbalardagi browser lifecycle va accessibility tavsiyalari yangi kodda qo‘llandi.

## Lokal demo orqali kirish (10.1)

- Yangi lokal `.env` faylida `PDP_DEMO_LOGIN=1` avtomatik yoqiladi. Agar eski `.env` mavjud bo‘lsa, unga `PDP_DEMO_LOGIN=1` qo‘shing (`DEBUG=1` bo‘lishi kerak).
- `python manage.py migrate`, keyin `python manage.py runserver 127.0.0.1:8000`.
- http://127.0.0.1:8000/login.html sahifasida **Demo orqali kirish** tugmasini bosing yoki telefon `+998000000001`, parol `Demo12345` kiriting.
- Demo alohida lokal student va profil yaratadi, Django haqiqiy JWT beradi, SMS yuborilmaydi. Real akkauntlar o‘zgarmaydi. Demo DB bo‘sh bo‘lsa kurslar va do‘kon ma’lumotlari ham bo‘sh bo‘lishi mumkin.
- Demo faqat DEBUG, maxsus flag, SQLite va loopback bilan ishlaydi. Ommaviy serverda ishlatmang va demo bazasini productionga ko‘chirmang.
- 10.1 uchun sintaksis tekshirildi; Django runtime bu muhitda paketlar mavjud emasligi sababli sinovdan o‘tkazilmagan.

## 10.2 — PyCharm CORS va bosh sahifa

- DEBUG rejimida `localhost:63342` va `127.0.0.1:63342` originlari ruxsat etilgan. Production sozlamalari kengaytirilmagan. Django serveridan ochish tavsiya etiladi.
- Bo‘sh API ro‘yxati xato hisoblanmaydi. Har bir bo‘limning alohida holati va qayta urinish tugmasi bor.
- Ixtiyoriy: `python manage.py seed_demo_catalog` faqat lokal demo bazasiga to‘rtta namunaviy kursni qo‘shadi, mavjud kurslarni o‘zgartirmaydi. Mentorlar, filiallar va portfoliolarni admin orqali kiriting. `seed_frontend_data` mavjud mahsulotlarni o‘chirishi mumkin, uni mavjud bazada ishlatmang.
- Demo login PyCharm previewdan Django login sahifasiga havola beradi. `.env` da DEBUG=1 va PDP_DEMO_LOGIN=1 bo‘lsin.
- Mavjud database va .env fayllarni saqlang, eski loyihani almashtirishdan oldin zaxira oling.


## 10.3 — Demo kurs, testlar va coin sovg‘alari

- Demo akkauntga alohida Python — Demo kursi avtomatik biriktiriladi. 2 modul, 6 test va 30 savol Django bazasida yaratiladi. Keyingi modul birinchisidagi barcha testlar yakunlangach ochiladi.
- Test sessiyasi, vaqt, javob tekshirish, natija, ball va coin mavjud haqiqiy API orqali ishlaydi. Har bir savolga birinchi to‘g‘ri javob uchun 1 coin; qayta login/seed balansni tiklamaydi.
- 8 ta mahalliy namunaviy sovg‘a, o‘z rasmlari, narx va ombor qoldig‘i. Coinlarim sahifasidan mahsulotga o‘tib do‘konda tasdiqlash mumkin. Faqat demo akkauntga namunaviy sovg‘alar ko‘rinadi; haqiqiy akkauntlar o‘z katalogida qoladi. Buyurtma bazaga yoziladi, haqiqiy yetkazib berish va Telegram xabari demo uchun yo‘q.
- Lokal .env: DEBUG=1, PDP_DEMO_LOGIN=1. Serverni to‘xtating, database va .env zaxirasini saqlang; yangi kodni qo‘ying. Aktiv venv bilan loyiha ildizidan `cd PDPJuniorBackend`, `python setup_local.py`, `python manage.py migrate`, `python manage.py seed_demo_catalog`, `python manage.py runserver`. Avvalgi demo hisobidan chiqib qayta kiring. Telefon: +998000000001; parol: Demo12345.
- `seed_demo_catalog` mavjud demo profilini ham tuzatadi, mavjud coin/stock/buyurtmalarni saqlaydi. Boshqa o‘quvchilarning kursi o‘zgarmaydi. Demo bazasini productionga ko‘chirmang.
- Test: `python manage.py test app.tests_demo_auth`. Django paketlari bu muhitda mavjud emas; runtime testini lokalda bajarish kerak.
