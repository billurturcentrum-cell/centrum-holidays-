/**
 * Billur Fly Tour — aviachipta sayti (landing) arizalarini amoCRM ga yuboruvchi server.
 *
 * Brauzer → shu Web app (HTTPS, JSON javob) → amoCRM API v4.
 * Javob: {"ok":true,"lead_id":123,"duplicate":false}  yoki  {"ok":false,"error":"..."}
 * Brauzer "Arizangiz qabul qilindi" ni faqat ok:true va lead_id bo'lsa ko'rsatadi.
 *
 * O'RNATISH (bir marta) — Umra skriptidan ALOHIDA yangi loyiha
 * 1. https://script.google.com → New project (Umra loyihasiga tegmang). Shu faylni to'liq joylashtiring, saqlang.
 * 2. ⚙ Project Settings → Script Properties → Add script property:
 *      AMO_TOKEN = amoCRM uzoq muddatli tokeni (Настройки → Интеграции → ... → Долгосрочный токен).
 *    Token faqat shu yerda turadi: kodda, GitHub'da, chatda emas.
 * 3. Deploy → New deployment → Select type: Web app.
 *      Execute as: Me          Who has access: Anyone
 *    Deploy → ruxsatlarni tasdiqlang → "Web app URL" (…/exec) ni nusxalang.
 * 4. URL index.html dagi CONFIG.LEAD_ENDPOINT ga qo'yiladi.
 * 5. Meta Conversions API (reklama uchun kerak): META_PIXEL_ID yuqorida (4622895071373872). Script Properties → META_CAPI_TOKEN = Events Manager → dataset → Settings →
 *    Conversions API → Generate access token. Sinov uchun META_TEST_EVENT_CODE; sinovdan keyin O'CHIRING.
 *    Pixel ID yoki token bo'lmasa — CAPI o'tkazib yuboriladi, lid baribir saqlanadi va ok:true qaytadi.
 * 6. Mijozga avtomatik SMS (hozircha O'CHIQ): notifyLead_ — Script Properties: SMS_PROVIDER, SMS_TOKEN. Bo'lmasa jim o'tadi.
 *
 * Kodni yangilaganda: Deploy → Manage deployments → ✏ → Version: New version → Deploy (URL o'zgarmaydi).
 */

const AMO_DOMAIN = 'billurflytour.amocrm.ru';
const PIPELINE_ID = 11552634;          // Sotuv
const STATUS_ID = 90416478;            // Sotuv → "Yangi murojaat"
// Bitim maydonlari (amoCRM akkauntidan olingan ID lar)
const F_BREND = 2357693, E_BRAND = 4911731;             // Brend → Billur Fly Tour (Billur Bilet = 4911735 bo'lsa, shu yerda almashtiring)
const F_XIZMAT = 2357695, E_AVIA = 4911743;             // Xizmat turi → Aviachipta
// Yo'nalish maydoni TO'LDIRILMAYDI: marshrut bitim nomida va izohda.
const F_LID_MANBASI = 2357691, E_TARGET = 4911727;      // Lid manbasi → Target reklama (faqat reklamadan kelganda)
const SOURCE_LABEL = 'Billur Fly Tour | Aviachipta | Sayt';
const TZ = 'Asia/Tashkent';
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
const CLICK_KEYS = ['fbclid', 'gclid', 'ttclid'];
const TRACK_CODES = { fbclid: 'FBCLID', gclid: 'GCLID' };
const META_PIXEL_ID = '4622895071373872';   // Billur Fly Tour dataset/pixel ID (maxfiy emas). Bo'sh bo'lsa CAPI o'tkazib yuboriladi.
const META_API = 'v26.0';
const PHONE_WINDOW_SEC = 1800;   // bir telefondan 30 daqiqa ichida — yangi bitim emas, mavjudiga izoh

function doPost(e) {
  let req;
  try { req = JSON.parse((e && e.postData && e.postData.contents) || '{}'); }
  catch (err) { return json({ ok: false, error: 'bad_json' }); }

  if (req.website) return json({ ok: false, error: 'rejected' });            // honeypot
  const v = validate(req);
  if (v) return json({ ok: false, error: v });

  // Takroriy yuborish (ikki marta bosish, qayta urinish) — bir xil request_id → bir xil bitim.
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return json({ ok: false, error: 'busy' });
  try {
    const key = 'rid:' + req.request_id;
    const props = PropertiesService.getScriptProperties();
    const cache = CacheService.getScriptCache();
    const seen = cache.get(key) || props.getProperty(key);
    if (seen) return json({ ok: true, lead_id: Number(seen), duplicate: true });

    const token = props.getProperty('AMO_TOKEN');

    // Bir telefondan 30 daqiqa ichida qayta ariza: yangi bitim ochilmaydi, mavjudiga izoh qo'shiladi.
    // Keshda telefonning xeshi turadi (ochiq raqam emas). CAPI va SMS qayta yuborilmaydi.
    const phoneKey = 'ph:' + sha256(req.phone.replace(/\D/g, '')).slice(0, 40);
    const recent = Number(cache.get(phoneKey)) || 0;
    if (recent > 0) {
      const now = Utilities.formatDate(new Date(), TZ, 'dd.MM.yyyy HH:mm');
      const text = ['TAKRORIY ARIZA (30 daqiqa ichida shu raqamdan — yangi bitim ochilmadi)']
        .concat(noteLines(req, now)).join('\n');
      const res = amo('post', '/api/v4/leads/notes', [{ entity_id: recent, note_type: 'common', params: { text: text } }], token);
      if (res.code === 200) {
        cache.put(key, String(recent), 21600);
        props.setProperty(key, String(recent));
        return json({ ok: true, lead_id: recent, duplicate: true });
      }
      console.error('repeat_note_error', res.code);   // izoh yozilmasa — odatdagidek yangi bitim ochamiz
    }

    const created = createLead(req, token);
    const leadId = created.id;
    cache.put(key, String(leadId), 21600);
    props.setProperty(key, String(leadId));
    cache.put(phoneKey, String(leadId), PHONE_WINDOW_SEC);
    cleanupOldKeys(props);
    // Bitim saqlangandan KEYIN: CRM izohi va Meta CAPI Lead parallel yuboriladi (tezroq).
    // Ularning xatosi javobga ta'sir qilmaydi.
    afterLead(created.note, metaLeadRequest(req, leadId, props));
    notifyLead_({ id: leadId, name: clean(req.name, 60), phone: req.phone }, props);
    return json({ ok: true, lead_id: leadId, duplicate: false });
  } catch (err) {
    console.error('amo_error', String(err && err.message || err).slice(0, 300));   // shaxsiy ma'lumotsiz
    return json({ ok: false, error: 'crm_error' });
  } finally {
    lock.releaseLock();
  }
}

function doGet() { return json({ ok: true, service: 'billur-avia-lead' }); }

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function validate(r) {
  if (!/^[\w-]{16,64}$/.test(r.request_id || '')) return 'bad_request_id';
  const name = String(r.name || '').trim();
  if (name.length < 2 || name.length > 60) return 'bad_name';
  if (!/^\+998\d{9}$/.test(r.phone || '')) return 'bad_phone';
  const place = x => { const t = String(x || '').trim(); return t.length >= 2 && t.length <= 60; };
  if (!place(r.from)) return 'bad_from';
  if (!place(r.to)) return 'bad_to';
  if (['oneway', 'return', 'tour'].indexOf(r.trip) < 0) return 'bad_trip';
  const day = /^\d{4}-\d{2}-\d{2}$/;
  const flexible = r.flexible === true;
  if (!flexible && !day.test(r.depart || '')) return 'bad_depart';
  if (r.depart && !day.test(r.depart)) return 'bad_depart';
  if (r.back) {
    if (r.trip !== 'return' || !day.test(r.back)) return 'bad_back';
    if (r.depart && r.back < r.depart) return 'bad_back';
  }
  const a = Number(r.adults), c = Number(r.children), i = Number(r.infants);
  if (!(a >= 1 && a <= 9) || !(c >= 0 && c <= 8) || !(i >= 0 && i <= a) || a + c + i > 9 ||
      [a, c, i].some(n => n % 1 !== 0)) return 'bad_passengers';
  return '';
}

function clean(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n || 200); }

function createLead(r, token) {
  if (!token) throw new Error('AMO_TOKEN not set');
  if (!STATUS_ID) throw new Error('STATUS_ID not set');
  const name = clean(r.name, 60);
  const now = Utilities.formatDate(new Date(), TZ, 'dd.MM.yyyy HH:mm');

  // Kontakt: shu telefon bilan mavjud bo'lsa — o'sha kontaktga yangi bitim bog'lanadi
  // (keyingi mustaqil murojaat yo'qolmaydi, kontakt esa takrorlanmaydi).
  const contactId = findContactByPhone(r.phone, token);
  const contact = contactId ? { id: contactId } : {
    first_name: name,
    custom_fields_values: [{ field_code: 'PHONE', values: [{ value: r.phone, enum_code: 'WORK' }] }]
  };

  const fromAds = !!(r.utm_source || r.fbclid || r.gclid || r.ttclid);
  const fields = [
    { field_id: F_BREND, values: [{ enum_id: E_BRAND }] },
    { field_id: F_XIZMAT, values: [{ enum_id: E_AVIA }] }
  ];
  if (fromAds) fields.push({ field_id: F_LID_MANBASI, values: [{ enum_id: E_TARGET }] });
  const tracking = UTM_KEYS.filter(k => r[k]).map(k => ({ field_code: k.toUpperCase(), values: [{ value: clean(r[k], 250) }] }))
    .concat(Object.keys(TRACK_CODES).filter(k => r[k]).map(k => ({ field_code: TRACK_CODES[k], values: [{ value: clean(r[k], 250) }] })));

  const tags = [{ name: SOURCE_LABEL }, { name: 'aviachipta' }];
  if (fromAds) tags.push({ name: 'target' });
  const lead = {
    name: SOURCE_LABEL + ' — ' + name + ' (' + clean(r.from, 30) + ' → ' + clean(r.to, 30) + (r.trip === 'tour' ? ', tur' : '') + ')',
    pipeline_id: PIPELINE_ID,
    status_id: STATUS_ID,
    custom_fields_values: fields.concat(tracking),
    _embedded: { tags: tags, contacts: [contact] }
  };

  let res = amo('post', '/api/v4/leads/complex', [lead], token);
  if (res.code === 400 && tracking.length) {        // kuzatuv maydoni rad etilsa — ular izohda baribir qoladi
    lead.custom_fields_values = fields;
    res = amo('post', '/api/v4/leads/complex', [lead], token);
  }
  if (res.code !== 200) throw new Error('complex ' + res.code + ' ' + res.text.slice(0, 200));
  const leadId = JSON.parse(res.text)[0].id;
  if (!leadId) throw new Error('no lead id');

  const note = amoRequest('post', '/api/v4/leads/notes',
    [{ entity_id: leadId, note_type: 'common', params: { text: noteLines(r, now).join('\n') } }], token);
  return { id: leadId, note: note };
}

// Isbot: menejer mijozga "bugun 20:14 da saytda shu ism va raqam bilan ariza qoldirgansiz" deya oladi.
function noteLines(r, now) {
  const consent = /^[\w.-]{1,40}$/.test(r.consent_version || '') ? r.consent_version : '';
  const fullUrl = /^https:\/\//.test(r.event_source_url || '') ? clean(r.event_source_url, 500) : '';
  const lines = [
    'ISBOT: ' + now + ' (Toshkent) da saytda shu ism va raqam bilan ariza qoldirilgan.',
    'Manba: ' + SOURCE_LABEL,
    'Ism: ' + clean(r.name, 60),
    'Telefon: ' + r.phone,
    'Marshrut: ' + clean(r.from, 60) + ' → ' + clean(r.to, 60),
    'Tur: ' + (r.trip === 'tour' ? 'tayyor tur paket (sana so\'rov bo\'yicha)' : r.trip === 'return' ? 'borish-qaytish' : 'bir tomonga'),
    'Ketish: ' + (r.depart ? ymd(r.depart) : 'aniq emas') + (r.flexible === true ? ' (sana aniq emas / moslashuvchan)' : ''),
    'Qaytish: ' + (r.trip !== 'return' ? '—' : r.back ? ymd(r.back) : 'belgilanmagan'),
    "Yo'lovchilar: kattalar " + Number(r.adults) + ', bolalar (2–11) ' + Number(r.children) + ', chaqaloqlar (0–2) ' + Number(r.infants),
    'Sana-vaqt: ' + now + ' (Toshkent)',
    'Tugma: ' + clean(r.source, 40)
  ];
  UTM_KEYS.concat(CLICK_KEYS).forEach(k => { if (r[k]) lines.push(k + ': ' + clean(r[k], 250)); });
  if (r.page) lines.push('Sahifa: ' + clean(r.page, 300));
  if (fullUrl) lines.push("To'liq URL: " + fullUrl);
  lines.push('Rozilik: ' + (consent ? 'ha — maxfiylik siyosati, versiya ' + consent : "ko'rsatilmagan"));
  lines.push('Qurilma: ' + deviceType(r.user_agent));
  return lines;
}

function ymd(s) { return String(s).split('-').reverse().join('.'); }

// Izoh va CAPI bir vaqtda. fetchAll yiqilsa — izoh alohida qayta yuboriladi.
function afterLead(noteReq, metaReq) {
  const reqs = [noteReq].concat(metaReq ? [metaReq] : []);
  try {
    const out = UrlFetchApp.fetchAll(reqs);
    if (out[0].getResponseCode() !== 200) console.error('note_error', out[0].getResponseCode());
    if (out[1] && out[1].getResponseCode() !== 200) console.error('capi_error', out[1].getResponseCode(), out[1].getContentText().slice(0, 300));
  } catch (err) {
    console.error('after_lead_exception', String(err && err.message || err).slice(0, 200));
    try {
      const r = UrlFetchApp.fetch(noteReq.url, noteReq);
      if (r.getResponseCode() !== 200) console.error('note_error', r.getResponseCode());
    } catch (e) { console.error('note_exception', String(e && e.message || e).slice(0, 200)); }
  }
}

// Meta Conversions API: Lead so'rovi (afterLead yuboradi). event_id brauzerdagi fbq eventID bilan bir xil ('lead_' + lead_id) → dedup.
// Ism va telefon faqat SHA-256 xesh holida ketadi; logga shaxsiy ma'lumot yozilmaydi.
function metaLeadRequest(r, leadId, props) {
  try {
    const token = props.getProperty('META_CAPI_TOKEN');
    if (!token || !META_PIXEL_ID) return null;
    const ud = {
      ph: [sha256(r.phone.replace(/\D/g, ''))],
      client_user_agent: clean(r.user_agent, 400) || undefined,
      fbp: /^fb\.\d\.\d+\.\d+$/.test(r.fbp || '') ? r.fbp : undefined,
      fbc: /^fb\.\d\.\d+\.\S+$/.test(r.fbc || '') ? clean(r.fbc, 500) : undefined
    };
    const fn = String(r.name || '').trim().split(/\s+/)[0].toLowerCase().replace(/[^\p{L}]/gu, '');
    if (fn) ud.fn = [sha256(fn)];
    const url = /^https:\/\//.test(r.event_source_url || '') ? clean(r.event_source_url, 1000) : clean(r.page, 300);
    const body = {
      data: [{
        event_name: 'Lead',
        event_time: Math.floor(Date.now() / 1000),
        event_id: 'lead_' + leadId,
        action_source: 'website',
        event_source_url: url || undefined,
        user_data: ud,
        custom_data: { content_name: r.trip === 'tour' ? 'Tur: ' + clean(r.to, 40) : 'Aviachipta qidiruv', currency: 'USD' }   // brauzerdagi Lead bilan bir xil; value yo'q
      }]
    };
    const test = props.getProperty('META_TEST_EVENT_CODE');
    if (test) body.test_event_code = test;
    return {
      url: 'https://graph.facebook.com/' + META_API + '/' + META_PIXEL_ID + '/events',
      method: 'post', contentType: 'application/json', payload: JSON.stringify(body),
      headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true
    };
  } catch (err) {
    console.error('capi_exception', String(err && err.message || err).slice(0, 200));
    return null;
  }
}

// User agent'dan qisqa qurilma turi (to'liq UA saqlanmaydi).
function deviceType(ua) {
  ua = String(ua || '');
  if (!ua) return "noma'lum";
  const os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android'
    : /Windows/.test(ua) ? 'Windows' : /Mac OS X|Macintosh/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'boshqa';
  const br = /Instagram/.test(ua) ? 'Instagram' : /FBAN|FBAV|FB_IAB/.test(ua) ? 'Facebook' : /Telegram/.test(ua) ? 'Telegram'
    : /YaBrowser/.test(ua) ? 'Yandex' : /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera'
    : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'boshqa';
  const kind = /iPhone|Android.*Mobile|Mobile/.test(ua) ? 'Mobil' : /iPad|Android/.test(ua) ? 'Planshet' : 'Kompyuter';
  return kind + ' (' + os + ', ' + br + ')';
}

// Mijozga avtomatik xabar — integratsiya nuqtasi. Provayder hali ulanmagan (CLAUDE.md → "SMS").
// Lid allaqachon saqlangan; bu funksiya hech qachon xato tashlamaydi va javobni to'xtatmaydi.
function notifyLead_(lead, props) {
  try {
    const provider = String(props.getProperty('SMS_PROVIDER') || '').toLowerCase();
    const token = props.getProperty('SMS_TOKEN');
    if (!provider || !token) return;                                  // sozlanmagan — jim o'tamiz
    const first = String(lead.name || '').trim().split(/\s+/)[0] || 'mijoz';
    const text = 'Assalomu alaykum, ' + first + '. Siz Billur Fly Tour saytida aviachipta bo\'yicha ariza qoldirdingiz. ' +
      'Menejerimiz tez orada qo\'ng\'iroq qiladi.';
    switch (provider) {
      // case 'eskiz': return sendEskiz_(lead.phone, text, token, props);   // Eskiz hisobi tayyor bo'lgach qo'shiladi
      default:
        console.error('sms_provider_not_supported', provider.slice(0, 20));
    }
  } catch (err) {
    console.error('sms_exception', String(err && err.message || err).slice(0, 200));
  }
}

function sha256(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)
    .map(b => ('0' + (b & 0xff).toString(16)).slice(-2)).join('');
}

function findContactByPhone(phone, token) {
  const digits = phone.replace(/\D/g, '');
  const res = amo('get', '/api/v4/contacts?limit=5&query=' + encodeURIComponent(digits.slice(-9)), null, token);
  if (res.code !== 200 || !res.text) return null;
  const list = (JSON.parse(res.text)._embedded || {}).contacts || [];
  for (const c of list) {
    for (const f of (c.custom_fields_values || [])) {
      if (f.field_code !== 'PHONE') continue;
      for (const v of f.values) if (String(v.value).replace(/\D/g, '').slice(-9) === digits.slice(-9)) return c.id;
    }
  }
  return null;
}

function amoRequest(method, path, body, token) {
  const opt = { url: 'https://' + AMO_DOMAIN + path, method: method, headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true };
  if (body) { opt.contentType = 'application/json'; opt.payload = JSON.stringify(body); }
  return opt;
}

function amo(method, path, body, token) {
  const opt = amoRequest(method, path, body, token);
  const r = UrlFetchApp.fetch(opt.url, opt);
  return { code: r.getResponseCode(), text: r.getContentText() };
}

// request_id kalitlarini 3 kundan ortiq saqlamaymiz.
function cleanupOldKeys(props) {
  if (Math.random() > 0.05) return;
  const all = props.getKeys().filter(k => k.indexOf('rid:') === 0);
  if (all.length > 300) all.slice(0, all.length - 300).forEach(k => props.deleteProperty(k));
}
