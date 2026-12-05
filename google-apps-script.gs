/**
 * Centrum Holidays — Umra landing leadlarini qabul qilish.
 *
 * O'rnatish:
 * 1. Google Sheets da yangi jadval oching → Kengaytmalar → Apps Script.
 * 2. Shu kodni joylashtiring. Telegramga xabar kerak bo'lsa TG_TOKEN va TG_CHAT_ID ni to'ldiring.
 * 3. Deploy → New deployment → Web app → Execute as: Me, Who has access: Anyone.
 * 4. Berilgan URL ni index.html dagi CONFIG.LEAD_ENDPOINT ga qo'ying.
 */
const TG_TOKEN = '';   // @BotFather dan olingan token (ixtiyoriy)
const TG_CHAT_ID = ''; // guruh yoki kanal ID si, masalan -1001234567890

const COLUMNS = ['created_at', 'name', 'phone', 'people', 'source',
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term',
  'fbclid', 'gclid', 'ttclid', 'page'];

function doPost(e) {
  const lead = JSON.parse(e.postData.contents || '{}');
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  if (sheet.getLastRow() === 0) sheet.appendRow(COLUMNS);
  sheet.appendRow(COLUMNS.map(k => lead[k] || ''));

  if (TG_TOKEN && TG_CHAT_ID) {
    const text = [
      '🕋 Yangi Umra arizasi',
      '👤 ' + (lead.name || ''),
      '📞 ' + (lead.phone || ''),
      '👥 Kishi soni: ' + (lead.people || ''),
      '📍 Tugma: ' + (lead.source || ''),
      lead.utm_source ? '📊 ' + lead.utm_source + ' / ' + (lead.utm_campaign || '') : ''
    ].filter(Boolean).join('\n');
    UrlFetchApp.fetch('https://api.telegram.org/bot' + TG_TOKEN + '/sendMessage', {
      method: 'post',
      payload: { chat_id: TG_CHAT_ID, text: text }
    });
  }
  return ContentService.createTextOutput('ok');
}
