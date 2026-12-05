/**
 * Centrum Holidays — Umra landing leadlarini qabul qilish.
 * Sayt formasi → shu skript → amoCRM (sdelka + kontakt + izoh) + Google Sheets (zaxira) + Telegram (ixtiyoriy).
 *
 * O'RNATISH
 * 1. Google Sheets da yangi jadval oching → Kengaytmalar → Apps Script. Shu kodni joylashtiring.
 * 2. Loyiha sozlamalari (⚙ Project Settings) → Script Properties ga qo'shing:
 *      AMO_DOMAIN       — masalan: centrumholidays.amocrm.ru   (https:// siz)
 *      AMO_TOKEN        — amoCRM uzoq muddatli tokeni (pastda qanday olinishi yozilgan)
 *      AMO_PIPELINE_ID  — (ixtiyoriy) voronka ID si
 *      AMO_STATUS_ID    — (ixtiyoriy) bosqich ID si
 *      AMO_USER_ID      — (ixtiyoriy) mas'ul menejer ID si
 *      TG_TOKEN, TG_CHAT_ID — (ixtiyoriy) Telegram bot tokeni va guruh ID si
 *    Tokenlar kodga emas, aynan shu yerga yoziladi — ular hech qayerda ko'rinmaydi.
 * 3. Deploy → New deployment → turi: Web app → Execute as: Me, Who has access: Anyone → Deploy.
 *    Ruxsatlarni tasdiqlang. Berilgan URL ni index.html dagi CONFIG.LEAD_ENDPOINT ga qo'yiladi.
 * 4. Tekshirish: muharrirda testLead funksiyasini tanlab ▶ Run bosing — amoCRM da test sdelka paydo bo'lishi kerak.
 *
 * amoCRM TOKENI
 *   amoCRM → Sozlamalar (Настройки) → Integratsiyalar (Интеграции) → "Создать интеграцию" →
 *   "Внешняя интеграция", ruxsatlar: CRM. Saqlang → "Ключи и доступы" yorlig'i →
 *   "Долгосрочный токен" → muddatini tanlab, tokenni yarating va nusxalang.
 *
 * Kodni o'zgartirgandan keyin: Deploy → Manage deployments → ✏ → Version: New version → Deploy
 * (URL o'zgarmaydi).
 */

const PROPS = PropertiesService.getScriptProperties();
const COLUMNS = ['created_at', 'name', 'phone', 'people', 'source',
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term',
  'fbclid', 'gclid', 'ttclid', 'page', 'amo'];

function doPost(e) {
  let lead = {};
  try { lead = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) {}
  if (!lead.name || !/^\+998\d{9}$/.test(lead.phone || '')) return out('bad request');

  let amo = '';
  try { amo = sendToAmo(lead); } catch (err) { amo = 'XATO: ' + err.message; console.error(err); }
  lead.amo = amo;

  try { saveToSheet(lead); } catch (err) { console.error(err); }
  try { sendToTelegram(lead, amo); } catch (err) { console.error(err); }
  return out('ok');
}

function out(text) { return ContentService.createTextOutput(text); }

/* ---------- amoCRM ---------- */
function sendToAmo(lead) {
  const domain = PROPS.getProperty('AMO_DOMAIN');
  const token = PROPS.getProperty('AMO_TOKEN');
  if (!domain || !token) return 'amoCRM sozlanmagan';

  const base = {
    name: 'Umra landing — ' + lead.name,
    _embedded: {
      tags: [{ name: 'umra-landing' }].concat(lead.utm_source ? [{ name: String(lead.utm_source) }] : []),
      contacts: [{
        first_name: lead.name,
        custom_fields_values: [{ field_code: 'PHONE', values: [{ value: lead.phone, enum_code: 'WORK' }] }]
      }]
    }
  };
  const pipeline = PROPS.getProperty('AMO_PIPELINE_ID');
  const status = PROPS.getProperty('AMO_STATUS_ID');
  const user = PROPS.getProperty('AMO_USER_ID');
  if (pipeline) base.pipeline_id = Number(pipeline);
  if (status) base.status_id = Number(status);
  if (user) base.responsible_user_id = Number(user);

  // amoCRM ning standart UTM maydonlari (agar akkauntda bo'lmasa, UTM siz qayta yuboriladi —
  // baribir hammasi izohda saqlanadi).
  const utm = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']
    .filter(k => lead[k])
    .map(k => ({ field_code: k.toUpperCase(), values: [{ value: String(lead[k]) }] }));

  let res = amoCall(domain, token, 'post', '/api/v4/leads/complex',
    [utm.length ? Object.assign({}, base, { custom_fields_values: utm }) : base]);
  if (res.code >= 400 && utm.length) res = amoCall(domain, token, 'post', '/api/v4/leads/complex', [base]);
  if (res.code >= 400) throw new Error('amoCRM ' + res.code + ': ' + res.text.slice(0, 300));

  const id = JSON.parse(res.text)[0].id;
  const note = [
    'Umra landing arizasi',
    'Ism: ' + lead.name,
    'Telefon: ' + lead.phone,
    'Necha kishi: ' + (lead.people || '—'),
    'Tugma: ' + (lead.source || '—'),
    'UTM: ' + ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].map(k => lead[k] || '—').join(' / '),
    lead.fbclid ? 'fbclid: ' + lead.fbclid : '',
    'Sahifa: ' + (lead.page || '—')
  ].filter(Boolean).join('\n');
  amoCall(domain, token, 'post', '/api/v4/leads/notes',
    [{ entity_id: id, note_type: 'common', params: { text: note } }]);
  return 'ok #' + id;
}

function amoCall(domain, token, method, path, body) {
  const r = UrlFetchApp.fetch('https://' + domain + path, {
    method: method,
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + token },
    payload: JSON.stringify(body),
    muteHttpExceptions: true
  });
  return { code: r.getResponseCode(), text: r.getContentText() };
}

/* ---------- Google Sheets (zaxira nusxa) ---------- */
function saveToSheet(lead) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) return;
  const sheet = ss.getSheets()[0];
  if (sheet.getLastRow() === 0) sheet.appendRow(COLUMNS);
  sheet.appendRow(COLUMNS.map(k => lead[k] || ''));
}

/* ---------- Telegram (ixtiyoriy) ---------- */
function sendToTelegram(lead, amo) {
  const tg = PROPS.getProperty('TG_TOKEN'), chat = PROPS.getProperty('TG_CHAT_ID');
  if (!tg || !chat) return;
  const text = [
    '🕋 Yangi Umra arizasi',
    '👤 ' + lead.name,
    '📞 ' + lead.phone,
    '👥 Kishi soni: ' + (lead.people || '—'),
    lead.utm_source ? '📊 ' + lead.utm_source + ' / ' + (lead.utm_campaign || '') : '',
    '🗂 amoCRM: ' + amo
  ].filter(Boolean).join('\n');
  UrlFetchApp.fetch('https://api.telegram.org/bot' + tg + '/sendMessage', {
    method: 'post', payload: { chat_id: chat, text: text }, muteHttpExceptions: true
  });
}

/* ---------- Qo'lda tekshirish ---------- */
function testLead() {
  const res = doPost({ postData: { contents: JSON.stringify({
    name: 'TEST Landing', phone: '+998900000000', people: '2', source: 'test',
    utm_source: 'test', utm_campaign: 'test', page: 'manual test', created_at: new Date().toISOString()
  }) } });
  console.log(res.getContent());
}
