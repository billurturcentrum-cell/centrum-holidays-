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

## Testing
Playwright with routes mocked: mock `script.google.com/macros` to avoid creating CRM leads, stub `connect.facebook.net`, then inspect `fbq.queue`.
Live CRM test only with name `TEST CENTRUM SAYT` and phone `+998900000000`.
