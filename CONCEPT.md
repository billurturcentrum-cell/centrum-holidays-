# Centrum Holidays — Umra landing page konsepsiyasi

## Maqsad
Target reklamadan (Instagram / Facebook / Telegram / TikTok) kelgan odamdan **lead yig'ish**:
ism + telefon raqam. Har bir ekranda bitta asosiy harakat bor — **"Joy band qilish"** tugmasi,
u modal formani ochadi.

## Vizual stil (v2) — QClay uslubidagi "bento" minimalizm
- Kulrang fon `#ECECEC`, ustida katta radiusli (40px) oq/och kulrang panellar, 12px oraliq.
- Katta, yengil (400) sarlavhalar, qisqa harf oralig'i; bo'lim raqamlari `01.` `02.` ...
- Pill-tugmalar va pill-statistika; oq doira ichidagi ↗ strelka.
- Ranglar: brend ko'k `#285BFF`, qora `#0B0B0C`, pushti `#FF00E8` faqat nuqta-aksent.
- Shrift: Outfit.
- Haqiqiy kadrlar: Pexels stok rasmlari (Makka, Madina) + Centrum Holidays YouTube Shorts.

## Sahifa tuzilishi
1. Header (pill) — logo, menyu, telefon, "Ariza qoldirish".
2. Hero — chapda sarlavha va CTA, o'ngda Masjidul Haram tungi fotosi; 4 ta statistika pill.
3. 01. Paket — ziyoratchilar fotosi + 9 xizmat jadvali.
4. 02. Mehmonxonalar — Madina (Taj Ward), Makka (Elaf Al Sagryah, 1.7 km).
5. STANDART paket (qora panel) + sovg'alar + ko'k "Narxini bilish" panel.
6. 03. Safarlarimizdan lavhalar — haqiqiy Shorts videolar.
7. 04. Ziyoratchilarimiz fikri — video-otzivlar.
8. Umraga tayyorgarlik — mutaxassis maslahatlari (Shorts).
9. 06. Safarga 4 qadam — oval kartalar.
10. Savol-javob, yakuniy CTA, footer (manzil, YouTube).
11. Mobil pastki panel; video lightbox ichida ham "Menga ham shunday safar" CTA.

## Modal forma
Ism, +998 telefon, necha kishi. UTM/fbclid, tugma manbai bilan yuboriladi; Lead pixel hodisalari.

## Leadlar
`CONFIG.LEAD_ENDPOINT` → `google-apps-script.gs` → amoCRM (sdelka + kontakt + izoh), Google Sheets zaxira, Telegram.
Videolar ro'yxati — `CONFIG.VIDEOS` (index.html).
