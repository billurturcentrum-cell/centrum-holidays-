# Billur Fly Tour — aviachipta landing

Umra saytining (ildizdagi `index.html`, `privacy.html`, `google-apps-script.gs`, `assets/`) singil sayti. Bu papkaga tegishli qoidalar.
Umra fayllariga TEGMANG. Umra `CLAUDE.md` dagi umumiy qoidalar (lead contract, `lead_id` dan keyin Lead, PII yo'q, tokenlar faqat Script Properties, test nomi) shu yerda ham amal qiladi.

## Fayllar
- `index.html` — butun sayt. Sozlamalar `CONFIG` da: `LEAD_ENDPOINT`, `PIXEL_ID`, `PHONES`, `TELEGRAM`, `WORK_HOURS`, `ADDRESS`, `MAP_URL`, `LEGAL`, `FACTS`, `VIDEOS`, `FAQ`. Bo'sh qiymat — tegishli blok yashiriladi.
- `privacy.html` — maxfiylik siyosati (operator ma'lumotlari Umra'dagi tasdiqlangan matndan; aloqa telefoni egasi bergach qo'shiladi). Matn o'zgarsa `CONFIG.CONSENT_VERSION` ni yangilang.
- `google-apps-script.gs` — ALOHIDA Apps Script loyihasi (Umra'nikidan farqli /exec URL). `AMO_TOKEN`, `META_CAPI_TOKEN` faqat Script Properties'da. `META_PIXEL_ID` konstantasi Billur datasetining ID si (bo'sh bo'lsa CAPI o'tkazib yuboriladi).
- `assets/img/` — Pexels rasmlari (webp, 600–800 px, har biri ≤ ~90 KB), `assets/CREDITS.md`. Tezlik: shrift bloklamaydi, pixel `load`dan keyin yuklanadi (fbq navbati saqlanadi), rasmlar lazy.

## Forma
Qidiruv kartasi: qayerdan, qayerga, borish–qaytish / bir tomonga, ketish sanasi (majburiy, yoki «Sana aniq emas»), qaytish (ixtiyoriy), kattalar/bolalar/chaqaloqlar. Keyingi qadam (modal): ism + telefon (+ yashirin `website` honeypot).
Server maydonlari: `from,to,trip(oneway|return),depart,back,flexible,adults,children,infants`. Telefon: `+998` + 9 raqam, operator kodi 0 bilan boshlanmaydi.

## CRM
Pipeline 11552634 / status 90416478. Brend: Billur Fly Tour (4911731; Billur Bilet = 4911735 bo'lsa `E_BRAND` ni almashtiring). Xizmat: Aviachipta (4911743). Lid manbasi «Target reklama» (4911727) faqat reklamadan (utm/fbclid). Yo'nalish maydoni to'ldirilmaydi — marshrut bitim nomida va izohda. Teglar: `Billur Fly Tour | Aviachipta | Sayt`, `aviachipta` (+ `target`).
Isbot izohi `ISBOT:` bilan boshlanadi. 30 daqiqalik bir telefon qoidasi (`TAKRORIY ARIZA`) Umra bilan bir xil.

## Tracking (Meta Pixel + CAPI)
- Stack: statik HTML (GTM yo'q) + Google Apps Script. Pixel bevosita `index.html` da, `CONFIG.PIXEL_ID`. Cookie-rozilik banneri yo'q va qo'shilmaydi (rozilik formada va `privacy.html` da); banner kerak bo'lsa avval egasi bilan kelishing.
- **Pixel/dataset ID: `4622895071373872`** (maxfiy emas): `index.html` → `CONFIG.PIXEL_ID` va `google-apps-script.gs` → `META_PIXEL_ID`. Ikkalasi bir xil bo'lishi shart.
- Pixel skripti sahifa `load` bo'lgach yuklanadi (tezlik), fbq navbati saqlanadi.
- Eventlar: PageView; ViewContent (`#tours` ko'ringanda, bir marta); Contact (`tel:`, Telegram, WhatsApp havolasi bosilganda, `content_name: phone|telegram|whatsapp`, raqam yuborilmaydi); OpenLeadForm (custom); **Lead** — faqat serverdan haqiqiy `lead_id` kelgach, bir marta, `duplicate:true` bo'lsa yuborilmaydi. Lead parametrlari: `content_name` («Tur: <yo'nalish>» yoki «Aviachipta qidiruv»), `currency: USD`, `value` yo'q.
- **event_id:** `'lead_' + lead_id` — brauzerda `fbq(..., {eventID})`, serverda CAPI `event_id`. Meta ikkalasini bitta Lead qilib birlashtiradi (dedup).
- CAPI (Apps Script, `metaLeadRequest`): `user_data` — telefon (E.164, raqamlar) va ism SHA-256 xeshda, `fbp`, `fbc` (cookie yoki `fbclid` dan `fb.1.<ts>.<fbclid>`), `client_user_agent`; `event_source_url`, `action_source: website`. `client_ip_address` YUBORILMAYDI: Apps Script web app so'rovning IP manzilini ko'rmaydi (bu cheklov).
- UTM/fbclid sessionStorage'da (`bf_attr`) saqlanib, ariza bilan serverga boradi va CRM izohi/maydonlariga yoziladi. Ism/telefon hech qachon storage yoki analitikaga ketmaydi.
- **Token:** `META_CAPI_TOKEN` faqat Apps Script → ⚙ Script Properties (bu loyihada `.env` yo'q). Events Manager → Datasets → Billur Fly Tour → Settings → Conversions API → Generate access token. Kodga/repoga/chatga yozmang.
- **Test:** Events Manager → Test Events → `TEST…` kodini Script Property `META_TEST_EVENT_CODE` ga qo'ying, saytda bitta «TEST BILLUR SAYT» ariza yuboring, Test Events'da Lead ikki manbadan (Browser + Server) bitta event bo'lib, «Deduplicated» belgisi bilan ko'rinishi kerak; telefon/Telegram tugmasi — Contact. Keyin `META_TEST_EVENT_CODE` ni O'CHIRING.

## Test
Mock `script.google.com/macros`, stub `connect.facebook.net`. Jonli sinov faqat «TEST BILLUR SAYT» / `+998900000000`; har bir test bitim ID sini egasiga yozing.

## Dizayn
Logo: `assets/logo.webp` (egasi bergan rasmiy logo). Ranglar logodan: ko'k `#0B3A9A`, oltin `#DDB24A`. Saytda boshqa loyiha (Centrum) nomi yoki logosi ko'rinmasligi kerak. Mobil birinchi o'rinda: forma 360–390 px da bir ekranga sig'ishi, tugmalar katta. «Rahmat» oynasida telefonlar (CONFIG.PHONES) katta tugma bo'lib chiqadi.

## Tayyor turlar
`#tours` kartalari (Bali, Dubay, ...) bosilganda forma darhol ochiladi: `trip:'tour'`, `flexible:true`, sana yo'q, `source:'tour'`; ism, telefon va «necha kishi» (1/2/3/4+ → `adults`). Tur tarkibi/narxi saytda yozilmaydi (menejer aytadi). Aeroport: qidiruv maydonlari erkin matn; ro'yxat takliflarida IATA kodi bor («Dubay (DXB)»), foydalanuvchi shahar, aeroport nomi yoki kodni yozishi mumkin — menejer aniqlaydi.
