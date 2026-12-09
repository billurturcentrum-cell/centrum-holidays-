# Centrum Holidays — Umra landing

Static one-page site on GitHub Pages (branch `main`, root). No build step, no libraries.

## Files
- `index.html` — whole site (CSS + JS inline). Settings in `CONFIG` near the bottom (`LEAD_ENDPOINT`, `PRIVACY_URL`, `VIDEOS`).
- `privacy.html` — privacy policy (company-approved text only).
- `google-apps-script.gs` — lead server (Google Apps Script Web app): browser → Apps Script → amoCRM (+ Meta CAPI Lead).
  Lives in the owner's Google account; repo copy is the source. After editing: Deploy → Manage deployments → ✏ → New version (URL stays the same).
- `assets/` — logos, Pexels photos (`assets/CREDITS.md`), Shorts posters (`assets/reels/`).

## Rules
- The CRM lead flow works: do not change the request/response contract (`{ok:true, lead_id}`), stage/field IDs, contact matching, idempotency (`request_id`) or UTM/fbclid capture without an explicit ask.
- "Arizangiz qabul qilindi" and the browser `Lead` event only after a real `lead_id`; `Lead` once, `eventID: 'lead_' + lead_id`. The server CAPI Lead uses the same `event_id` (dedup).
- Never send name/phone to analytics in clear text; CAPI gets only SHA-256 hashes. No PII in localStorage, sessionStorage or logs.
- Secrets (`AMO_TOKEN`, `META_CAPI_TOKEN`) only in Apps Script → Script Properties. Never in code, repo, logs or chat.
  `META_TEST_EVENT_CODE` is for testing only — delete the property afterwards.
- Do not invent company legal data or a privacy policy; ask the owner.
- Meta Pixel/dataset: `1211019641494005`. Events: PageView, ViewContent (#package seen), Contact (tel: click), OpenLeadForm (custom), Lead.
- Smallest change; no new libraries. Uzbek (Latin) UI text.
- Form fields stay exactly: name, phone, people (+ hidden honeypot `website`). Don't add fields.
- Phone: `+998` + 9 digits, operator code not starting with 0; invalid → not sent, specific error text.
- Rate limit: one successful lead per browser per `CONFIG.RATE_LIMIT_SEC` (60 s). Only a timestamp
  (`localStorage.ch_lead_ts`) is stored — never name/phone. Failed sends do not start the timer (retry must work).
- Proof for managers ("Men qoldirmaganman" cases): the CRM note starts with `ISBOT: <time> (Toshkent)` and holds
  page + full URL, `Rozilik` with `CONFIG.CONSENT_VERSION`, UTM (incl. utm_campaign/utm_content), fbclid and a short
  device type. Bump `CONSENT_VERSION` whenever `privacy.html` text changes. Existing CRM fields are reused; any new
  CRM field needs the owner's approval first.
- Same phone within 30 min (`PHONE_WINDOW_SEC`, owner-approved 09.12.2026): no new deal. The repeat is added to the
  existing deal as a note starting `TAKRORIY ARIZA`, the response is `{ok:true, lead_id:<existing>, duplicate:true}`,
  and neither CAPI nor SMS is sent again. The browser fires `Lead` only when `duplicate` is not true.
  The window lives in Apps Script CacheService keyed by a SHA-256 hash of the phone (no clear phone stored).
  After 30 min the same phone opens a new deal (later independent inquiries are not lost).

## Decisions
- **No OTP (SMS code) on the form for now.** It adds a step and an SMS cost per lead and needs an SMS provider
  we don't have yet; for paid-ad traffic every extra step drops conversion. First we try cheaper measures: the
  15-minute call expectation text, the named thank-you screen, strict phone validation, honeypot + rate limit,
  and proof data in the CRM note. Revisit OTP only if "Men qoldirmaganman" stays high after that.
- **Auto SMS to the client comes later.** The hook `notifyLead_(lead, props)` in `google-apps-script.gs` is ready but
  no provider is connected: the Eskiz account/token and an approved sender name are not ready yet.

## SMS (notifyLead_) — how to connect later
1. Script Properties: `SMS_PROVIDER` (e.g. `eskiz`) and `SMS_TOKEN`. Without both, the hook silently does nothing.
2. Add a `case` for the provider in `notifyLead_` that calls a new `sendXxx_(phone, text, token, props)`
   (UrlFetchApp, `muteHttpExceptions: true`). Allow the provider's API host; never log the token or the phone.
3. The hook runs after the lead is saved, inside try/catch: it must never throw, change the response or delay it
   much. Keep the text as is unless the owner changes it:
   "Assalomu alaykum, {ism}. Siz Centrum Holidays saytida umra bo'yicha ariza qoldirdingiz. Menejerimiz tez orada qo'ng'iroq qiladi."
4. Redeploy (Manage deployments → ✏ → New version) and test with one `TEST CENTRUM SAYT` lead.

## Testing
Playwright with routes mocked: mock `script.google.com/macros` to avoid creating CRM leads, stub `connect.facebook.net`, then inspect `fbq.queue`.
Live CRM test only with name `TEST CENTRUM SAYT` and phone `+998900000000`; report every test lead ID to the owner (they close them).
Do not use `META_TEST_EVENT_CODE` unless the owner asks.
