# Centrum Holidays — Umra landing page konsepsiyasi

## Maqsad
Target reklamadan (Instagram / Facebook / Telegram / TikTok) kelgan odamdan **lead yig'ish**:
ism + telefon raqam. Har bir ekranda bitta asosiy harakat bor — **"Joy band qilish"** tugmasi,
u modal formani ochadi.

## Vizual stil — "Toza minimalizm + Arka motivi"
| Element | Qaror |
|---|---|
| Asosiy rang | Brend ko'ki `#285BFF` (logotipdan olingan) |
| Aksent | Brend pushtisi `#FF00E8` — faqat kichik detallarda (nuqta, belgi) |
| Fon | Iliq qumrang oq `#F7F4EE` + oq kartalar |
| Qorong'i bloklar | To'q ko'k `#0B1640` (hero vizual, yakuniy CTA, footer) |
| Oltin | `#C9A45C` — faqat Ka'ba kisvasi va mayda ziynat |
| Shrift | Manrope (sarlavhalar 800, matn 400–600) |
| Motiv | Masjid **arkasi** shaklidagi kartalar + 8 qirrali islomiy yulduz naqshi (juda och) |
| Ikonkalar | Bir xil chiziqli SVG ikonkalar (emoji emas — barcha qurilmada bir xil ko'rinadi) |

## Sahifa tuzilishi (bitta sahifa)
1. **Header** — logo, menyu, telefon, "Ariza qoldirish" tugmasi (yopishqoq).
2. **Hero** — "Muqaddas Umra safariga biz bilan yo'l oling", Dekabr guruhi belgisi,
   Toshkent–Jidda, 2 ta CTA (ariza / qo'ng'iroq), 3 ta asosiy fakt.
   O'ng tomonda arka shaklidagi vizual: Ka'ba illyustratsiyasi + mehmonxona chiplari.
3. **Xizmatlar lentasi** — paketga kiradigan xizmatlar qisqa qatorda.
4. **Mehmonxonalar** — Madina: Taj Ward; Makka: Elaf Al Sagryah (Haramgacha 1.7 km).
5. **STANDART paket** — 9 ta xizmat ikonka bilan + yon tomonda "Narxini bilish" CTA kartasi.
6. **Bepul sovg'alar** — Abaya, Beyjik, Nimcha, Umra sumkasi.
7. **Qanday ishlaydi** — 4 qadam: ariza → menejer qo'ng'irog'i → viza/chipta → safar.
8. **Savol-javob** — eng ko'p beriladigan savollar (akkordeon).
9. **Yakuniy CTA** — to'q ko'k blok, telefonlar va ariza tugmasi.
10. **Footer**.
11. **Mobil pastki panel** — "Qo'ng'iroq" + "Ariza qoldirish" (doim ko'rinadi).

## Modal forma
- Ism, telefon (`+998` avtomatik, maska `XX XXX XX XX`), necha kishi (1 / 2 / 3 / 4+).
- Yuborilgandan keyin "Rahmat" ekrani va telefon raqamlar.
- Har bir lead bilan birga yuboriladi: qaysi tugmadan bosilgan, UTM teglar
  (`utm_source`, `utm_campaign`, ...), `fbclid`, sahifa manzili, vaqt.
- Pixel hodisalari: Meta `Lead`, Google `generate_lead`, TikTok `SubmitForm` (agar o'rnatilgan bo'lsa).

## Leadlar qayerga boradi
`index.html` ichidagi `CONFIG.LEAD_ENDPOINT` ga POST qilinadi. Tayyor variant —
`google-apps-script.gs` (Google Sheets jadvaliga yozadi va ixtiyoriy Telegram guruhga xabar yuboradi).
Bot tokeni brauzerda emas, Google serverida saqlanadi — xavfsiz.
