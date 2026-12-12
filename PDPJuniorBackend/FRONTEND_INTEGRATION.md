# PDP Junior Backend — Frontend integratsiya qo'llanmasi

## Portal endpointlar (yangi)

### Reyting — `ranking-page.js`
| Method | URL | Query |
|--------|-----|-------|
| GET | `/api/ranking` | `scope=all\|course\|branch`, `period=total\|month`, `context`, `q` |
| GET | `/api/student/ranking/me` | Auth kerak — shaxsiy o‘rin |

Javob: `{ data: { students: [{ id, name, course, branch, mentor, avatar, totalPoints, monthlyPoints, streak, level }] } }`

### Do‘kon — `shop.html`
| Method | URL |
|--------|-----|
| GET | `/api/student/shop` | Katalog + balance (`?category=academy`) |
| GET | `/api/student/shop/balance` |
| GET | `/api/student/shop/orders` |
| POST | `/api/student/shop/orders/create/` | `{ "product_id": "uuid" }` |
| GET | `/api/student/shop/products/{id}/` |

### Galereya — `gallery-page.js`
| Method | URL |
|--------|-----|
| GET | `/api/gallery` |
| GET | `/api/gallery/{post_id}/` |

Javob: `{ data: { items: [{ category, icon, date, views, image, title, description, media }] } }`

### Oy qahramonlari — `heroes-portal.js`
| Method | URL | Query |
|--------|-----|-------|
| GET | `/api/heroes` | `month=2026-08`, `view=all\|directions\|branches`, `q` |

Javob: `{ data: { months: [...], active_month: {...}, heroes: [...] } }`

### Modullar va darslar — `lessons-data.js`
| Method | URL |
|--------|-----|
| GET | `/api/student/modules` | `?course_id=` |
| GET | `/api/student/modules/{id}/` |
| GET | `/api/student/lessons` | `?module_id=` yoki `?course_id=` |
| GET | `/api/student/lessons/{id}/` |
| GET | `/api/student/lessons/{id}/questions` |
| GET | `/api/student/tests/lessons` | To‘liq modul+dars daraxti |

### Arizalar (bosh sahifa, kontakt) — `main.js`
| Method | URL | Body |
|--------|-----|------|
| POST | `/api/leads` | `{ name, phone, course?, source: "application" }` yoki `{ name, phone, subject?, message, source: "contact" }` |

Token kerak emas. Javob: `201 { success, message }`. Adminkada **Arizalar** bo‘limi, Telegram'ga `TELEGRAM_LEADS_CHAT_ID` ga xabar keladi.

### Chiqish
`POST /auth/logout` — `{ refresh_token }`. Access token shart emas; refresh token qora ro‘yxatga tushadi.

### Test javobi
`POST /api/student/tests/during/{id}/answer/` — har bir savolga javob **bir marta** qabul qilinadi. Qayta yuborilsa `already_answered: true` bilan saqlangan javob qaytadi.

## Admin

- **GalleryPost** — galereya postlari (i18n JSON)
- **CoinProduct** — category, stock, emoji, bg_gradient
- **CoinOrder** — do‘kon buyurtmalari

## Migratsiya

```bash
python manage.py migrate
```

## Auth va boshqa endpointlar

Avvalgi auth, dashboard, profile endpointlari o‘zgarmagan. Batafsil oldingi bo‘limlarda.
