# Centrum Holidays — Umra landing page

Sayt: https://billurturcentrum-cell.github.io/centrum-holidays-/

Bitta sahifali lead yig'uvchi landing (`index.html`, build kerak emas — istalgan statik hostingga yuklanadi).

- `CONCEPT.md` — dizayn konsepsiyasi va sahifa tuzilishi
- `assets/` — logotiplar, favicon, `img/` (stok rasmlar), `reels/` (Shorts muqovalari), `CREDITS.md`
- Videolarni o'zgartirish: `index.html` dagi `CONFIG.VIDEOS`
- `google-apps-script.gs` — leadlarni amoCRM + Google Sheets + Telegramga yuborish (o'rnatish yo'riqnomasi fayl boshida)
- `screenshots/` — desktop va mobil ko'rinish

**Leadlarni ulash:** `google-apps-script.gs` ichidagi ko'rsatmani bajaring va olingan URL ni
`index.html` dagi `CONFIG.LEAD_ENDPOINT` ga yozing.
