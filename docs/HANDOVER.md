# PROJECT-ATLAS: Development Handover Update

Last updated: 2026-12-27 (Phase B: Passwords, Search, Notifications)

## Architecture decisions (approved by owner)
- Device-First storage: notes and files live in IndexedDB on the device, encrypted with AES-GCM.
- Key derived (PBKDF2, 310k iterations) from a separate Vault password. Never sent to any server.
- Supabase Auth for accounts. Supabase DB holds profiles and optional encrypted notes backups.
- Supabase Storage (private bucket vault-files, 10 MB bucket limit, 5 MB app limit) holds optional encrypted file backups under <user_id>/.
- Backups are user-triggered, ciphertext only. Restore needs the vault password used for the backup.
- Frontend: GitHub Pages via GitHub Actions (repo public, no secrets committed).
  https://diluka-ui.github.io/PROJECT-ATLAS/
- Backend: FastAPI on Render Free (Singapore, root dir backend). https://project-atlas-wniz.onrender.com
  Sleeps when idle; first request can take 30-60 s.
- AI: Gemini via backend only. Opt-in "Summarize notes with AI" (user confirms; notes are decrypted
  on the device and sent to Google). Backend verifies the Supabase login token before calling Gemini.
- Theme: Gold Premium (dark default + light). Languages: English and Sinhala.

## Status
| Item | Status |
|---|---|
| Supabase Auth (register, login, logout) | Implemented, tested |
| 6-digit Email OTP signup verification + resend (60 s cooldown) | Implemented, tested, deployed |
| Password reset via 6-digit email code (Forgot password) | Implemented, tested live, deployed |
| Change account password (Profile page, asks current password) | Implemented, tested live, deployed |
| Notes export (.txt and .json, plaintext, with confirm warning) | Implemented, tested live, deployed |
| Vault password change (Profile; re-encrypts notes + files in one IndexedDB transaction) | Implemented, tested live, deployed |
| /summarize rate limit (per user: 10/hour, 30/day, env-configurable) | Deployed; normal summarize tested live, 429 path only unit-tested |
| Plan tiers data model (plans, user_plans; Free/Plus/Pro/Business/ATLAS ONE) | Applied to Supabase 2026-12-22, RLS checked. Prices/limits live in plans (price_lkr, billing_period_months, storage, AI quota) |
| PayHere billing (/billing/checkout, /billing/payhere/notify, orders table, Upgrade button on plan cards) | Implemented; unit-tested (signature, amount check, activate/stop) and browser-tested with mocks. SANDBOX test with real PayHere pending; stays OFF until PAYHERE_* + SUPABASE_SERVICE_KEY are set on Render |
| Manual billing (bank transfer + owner approval): plan_requests, app_settings payment text, admin approve/reject, plan expiry | Implemented by owner (commits e2ceb6e, bc3e304); applied to Supabase; reviewed 2026-12-26 (non-admin calls to admin/approve/expire/payhere functions rejected with 42501; advisors clean apart from intentional warnings). Live end-to-end test with a second account passed (owner, 2026-12-27) |
| Password Manager (Passwords tab: encrypted entries, generator 8-64 chars, strength meter, show/copy with 30 s clipboard clear) | Implemented, tested live, deployed (also browser-tested with mocks: ciphertext-only storage, vault password change re-encrypts entries) |
| Search (Home: notes text, file names, password title/username/website; never the secret) | Implemented, tested live, deployed |
| Notifications (bell + page; plan request/approve/reject, plan ended, 3-day expiry warning, new device) | DB applied 2026-12-27 and trigger-tested (rolled back); UI tested live, deployed |
| Apps hub (Home > Apps grid) + Contacts (search, edit, vCard export) | Implemented, tested live, deployed |
| Projects and tasks (progress bar, todo/doing/done, due date) | Implemented, tested live, deployed |
| Reminders (Home banner + message when due while the app is open) | Implemented, tested live, deployed |
| Drive Share (E2E encrypted one-link file sharing, max 4 MB, expiry 1 h-30 d, download limit, revoke) | Deployed, tested live 2026-12-29 |
| Backup Vault (encrypted snapshots of notes, passwords, contacts, projects, reminders; 8 versions; restore/merge; optional daily auto backup on unlock) | DB applied 2026-12-28 and rollback-tested; tested live, deployed |
| Translate (Sinhala/English/Tamil) and Studio (write, rewrite, proofread, shorten, expand, make prompt) | Backend endpoints /translate and /studio (pytest with fakes) + UI browser-tested with mocks. Tested live, deployed (Render 0.5.0) |
| Support (FAQ, tickets, admin replies, notifications) and Status (live checks of website, database, sign-in, backend) | DB applied 2026-12-28 and rollback-tested; tested live, deployed |
| Your data (Profile): export everything as plain JSON (warns first) and delete account (type DELETE; removes cloud files, then database rows by cascade; also clears local data and signs out; owner account blocked) | Implemented, tested live, deployed (2026-12-29) |
| Privacy and Terms pages (frontend/privacy.html, terms.html, English + Sinhala; linked from login page and Profile) | Written 2026-12-29/30. **LAWYER REVIEW: APPROVED (reported by the owner, 2026-12-30). FINAL LEGAL TEXT IN REPOSITORY: PENDING VERIFICATION. LIVE SITE LEGAL TEXT: NOT YET VERIFIED.** The repo copies are still the earlier drafts (draft banner, refund and governing law "to be set/confirmed", no minimum age, no business name/address, no retention period). Do not edit or deploy these pages and do not state that the site shows lawyer-approved wording until the owner supplies the exact approved text; see docs/LEGAL-FINAL-TEXT-NEEDED.md |
| Billing audit log (private.billing_audit, append-only) | Implemented, applied |
| Control Center (Profile: plan, email status, last sign-in, vault state, devices) | Implemented, tested live, deployed |
| New-device login alerts (/device/register + devices table) | Device registration deployed and tested live; alert emails stay OFF until RESEND_API_KEY is set on Render (email sending not tested) |
| Profile trigger + profile name edit | Implemented, tested |
| Device Vault (IndexedDB + AES-GCM) | Implemented, tested |
| Notes: title, search, edit, pin | Implemented, tested |
| Encrypted files + cloud file backup/restore | Implemented, tested |
| Notes cloud backup/restore | Implemented, tested |
| Light/Dark and English/Sinhala toggles | Implemented, tested |
| RLS (profiles, backups) | Tested via SQL Editor |
| Storage policies (vault-files) | Tested via SQL Editor |
| GitHub Pages deploy | Deployed |
| Render backend (/health, /summarize) | Deployed, tested |
| Gemini summarize (gemini-3.5-flash-lite) | Tested, working |
| Custom SMTP | Implemented, tested (auth email rate limit raised to 30) |

## Configuration (no secrets here)
- Render env vars: SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, GEMINI_API_KEY, GEMINI_MODEL.
  Optional: SUMMARIZE_PER_HOUR (default 10), SUMMARIZE_PER_DAY (default 30),
  RESEND_API_KEY + ALERT_FROM (new-device alert emails; alerts are disabled without the key).
- Render Free blocks outbound SMTP, so alert emails go through the Resend HTTP API.
  Resend's test sender (onboarding@resend.dev) only delivers to the Resend account owner;
  to alert every user, verify a sending domain in Resend and set ALERT_FROM to it.
- /health shows device_alerts_enabled (true once RESEND_API_KEY is set).
- Billing env vars on Render (secrets, never in Git or chat): PAYHERE_MERCHANT_ID, PAYHERE_MERCHANT_SECRET,
  SUPABASE_SERVICE_KEY (Supabase secret key; lets the backend write user_plans/orders).
  PAYHERE_SANDBOX defaults to true; set it to false only after PayHere approves the live account.
  Optional: SITE_URL, BACKEND_URL. /health shows billing_enabled and payhere_sandbox.
- Manual billing (current way to sell plans):
  1. User opens Profile > plan cards > "Request plan", sees payment instructions (app_settings key payment_instructions,
     edit with SQL), pays by bank transfer, optionally writes a reference note, sends the request. One pending request per user.
  2. The owner (Supabase user listed in private.billing_admins; seeded with atlas.service.worker@gmail.com) sees
     "Admin: pending requests" in the same page and presses Approve or Reject (asks to confirm).
  3. Approve (admin_decide_plan_request -> approve_plan_request) sets user_plans.plan_id and expires_at = now + plans.billing_period_months.
     Same plan renewed before expiry adds time on top of the remaining time. A HIGHER plan (plans.sort_order) while a paid manual plan is still running starts from today and adds credit: remaining days x old price per day / new price per day extra days (max 366), e.g. Plus with 15 days left -> Business = +22 days (migration 20261230_plan_changes.sql, tested). A request for a LOWER plan while a paid plan runs is refused (PLAN_DOWNGRADE_LATER; shown as "available after ... ends" in the UI). cancel_my_plan() lets a user end a manual paid plan now (back to Free, no automatic refund, audit row action=cancel, plan_ended notification); refused for active PayHere subscriptions (PAYHERE_ACTIVE).
     Blocked while the user has an active PayHere subscription.
  4. expire_plans() runs daily by pg_cron (job expire-plans, 00:05 Colombo) and returns expired users to Free.
     ai_quota and storage_has_room already treat an expired plan as Free (private.live_plan).
  5. Every approve/reject/PayHere payment/chargeback is written to private.billing_audit (append-only, no client access).
  Add another admin: insert the user's id into private.billing_admins (SQL editor). The admin functions check is_billing_admin().
  Migrations: supabase/migrations/20261222_manual_billing_admin_and_expiry.sql and 20261222_billing_audit_payhere_tx.sql.
  Not built: admin notification of new requests, email to the user on approval, proration.
- PayHere (optional, later): the backend now calls DB functions payhere_apply / payhere_stop (one transaction, duplicate payment ids ignored,
  3 days grace for late renewals, chargeback removes only that period). Sandbox signup is paused.
- PayHere billing rules: a Free user can buy one plan; recurrence = plans.billing_period_months, amount = plans.price_lkr
  (change prices with SQL, no code change). The plan is set ONLY by the PayHere server notification after the
  md5sig, order, amount and currency checks. RECURRING_STOPPED/COMPLETE keeps the paid time until expiry; a chargeback removes that period.
- Not built yet: invoices, cancelling a PayHere subscription from inside the app (self-service cancel exists for MANUAL plans only). A merchant can cancel in the PayHere dashboard.
- Database: database/orders.sql (applied). The orders table has RLS with no policies: only the backend can use it.
- Setup steps: docs/PAYHERE_SETUP.md.
- Database: database/plans_and_devices.sql (already applied). Plans are changed only from SQL/backend:
  clients can read their own user_plans row but cannot write it. Missing row = Free.
- Change the Gemini model by editing GEMINI_MODEL on Render (no code push needed).
  gemini-2.5-flash-lite was rejected by Google for new users; gemini-3.5-flash-lite works.
- Supabase Site URL: https://diluka-ui.github.io/PROJECT-ATLAS/ ; signup uses emailRedirectTo.
- Auth email templates must print the code, not a link: "Confirm signup" and "Reset Password" both need {{ .Token }}.
  The frontend verifies with verifyOtp type "signup" and "recovery".
- GitHub Pages workflow needs permissions: actions: read, contents: read, pages: write, id-token: write.
  If a deploy fails with "No artifacts named github-pages", use Re-run all jobs.
- Never commit API keys. GitHub push protection blocked one earlier attempt (key was pasted into main.py).

## Phase B notes
- Passwords: IndexedDB store `passwords` (DB version 3, upgrades automatically). Each entry is one AES-GCM record under the vault key.
  Stored ONLY on the device: not in cloud backup, lost if browser data is cleared. Vault password change re-encrypts them.
  Code: frontend/js/passwords.js (generator/strength, pure functions) and vault.js (list/add/update/deletePassword).
- Search runs on the device after unlock (decrypts notes/files/passwords in memory). Locked vault = asks to unlock.
- Notifications: table public.notifications (RLS: users read/delete their own, update only read_at; no client insert).
  Rows come from triggers in schema private (notify_request_new -> billing admins, notify_request_decided, notify_plan_ended, notify_new_device)
  and the daily pg_cron job notify-expiring (00:10 Colombo): 3-day expiry warning once per expiry date, deletes notifications older than 90 days.
  The app polls every 60 s while the tab is visible. Text is written by the app (English/Sinhala) from kind + data.
  Migration: supabase/migrations/20261227_notifications.sql. This replaces email alerts for now (Resend not needed).
- Not built: password/notification export, push notifications.

## Apps added 2026-12-28
- Navigation: Home > Apps grid opens sub pages (page-contacts, -projects, -reminders, -backup, -translate, -studio, -support, -status).
  showPage() is generic (any element with class `page`); pages can register an open-hook in `pageHooks`; `[data-go]` buttons navigate.
- New scripts (loaded before app.js, plain functions; app.js calls initApps/initBackup/initAi/initSupport at start):
  frontend/js/apps.js (contacts, projects, reminders), backup.js, ai.js, support.js, i18n-apps.js (extra en/si strings merged into I18N).
- Vault: IndexedDB version 4 adds store `records` (kind inside the ciphertext: contact, project, task, reminder). Vault password change re-encrypts it too.
  Snapshots: Vault.exportSnapshot / importSnapshot (format v:2, merge: add missing, replace only if the backup copy is newer; deletions are not restored).
  Restore asks for the old vault password only if the vault password changed since the backup.
- Backup Vault storage: table public.snapshots (RLS own; insert only label/device_label/size/blob; blob max 1,000,000 bytes; trigger keeps newest 8).
  Auto backup is a per-device setting (localStorage) and runs at most once a day on unlock. Files keep their own backup on the Files page.
- Support: tables public.support_tickets (insert subject+message only, max 5 per user per day via trigger, RLS own),
  admin RPCs admin_list_tickets / admin_reply_ticket (checked with is_billing_admin). Notifications kinds ticket_new (to admins) and ticket_reply (to the user).
- Status page calls: Supabase select on plans, Supabase /auth/v1/health, backend /health (shows version; first call can wake the sleeping Render service).
- Backend 0.5.0: backend/ai.py (prompt builders + Gemini call), endpoints POST /translate and POST /studio (same login check, per-user rate limit
  3x the /summarize limits, plan AI quota as /summarize). Text limit 8000 characters. Languages: en, si, ta.
- Migration: supabase/migrations/20261228_snapshots_support.sql (already applied).
- Account deletion: public.delete_my_account() (SECURITY DEFINER, authenticated only, refuses billing admins) deletes the auth user; all user tables cascade.
  The app first removes the user's files from Storage (bucket vault-files, folder = user id). private.billing_audit keeps payment records.
  Migration: supabase/migrations/20261229_delete_my_account.sql (already applied). Account export: frontend/js/account.js.

- Drive Share: table public.shares (id client-generated 22 chars; RLS own; owner column grant excludes iv/ciphertext on select; insert only id/label/size/iv/ciphertext/expires_at/max_downloads; ciphertext <=5,600,000 bytes; expiry <=30 days; trigger SHARE_LIMIT = 10 active links). Public RPC `share_fetch(p_id)` (SECURITY DEFINER, anon+authenticated) atomically counts a download and returns iv+ciphertext, else raises SHARE_UNAVAILABLE. pg_cron `purge-shares` hourly. Encryption is client side (share.js): AES-GCM, random key only in link `#id.key`; plaintext = 4-byte header length + JSON {name,type} + bytes. Recipient page `frontend/share.html` + `js/share-page.js` (no supabase-js; fetch happens on button click so link previews do not consume downloads). Owner's links are also kept in the vault (records kind `sharelink`). Migration: supabase/migrations/20261229_shares.sql. The one expected advisor warning is share_fetch executable by anon.

- Ads (Free plan, Google AdSense): `frontend/js/ads.js`, OFF by default (`ADS_ENABLED=false`, empty `ADSENSE_CLIENT`/`ADSENSE_SLOT`). Slots (`.ad-slot[data-ad-page]`) only on home, notifications, translate, studio, support, status; never on pages with vault data. Shown only when `user_plans` says free/expired (errors = no ads). Consent prompt (personalised / non-personalised) before anything is loaded from Google; choice in localStorage `atlas-ads-consent`. To go live the owner needs: an AdSense-approved site on an own domain (AdSense normally does not approve github.io subpaths, and ads.txt must sit at the domain root), then set the three constants, bump `?v=` on all tags, push. Ads Manager (self-serve advertiser UI) is NOT built.

- PWA: `frontend/manifest.webmanifest`, `icons/`, `sw.js`, `js/pwa.js`. The service worker is deliberately MINIMAL (no caching, no request interception; it only makes the app installable and deletes caches from the first version). The first version cached files for offline use, and on the owner's phone the installed app closed right after opening; offline support is therefore OFF until it can be re-added and tested on a phone. Install button: Profile > Settings (shown only when the browser offers installing). Finding (2026-12-30): on a Vivo Y93, Chrome "Install app" closes the app immediately even for a bare test PWA, while "Add to Home screen" works; so this is device-specific, not an app bug.
- Image translate: backend `POST /translate-image` (v0.6.0; base64 JPEG/PNG/WebP <=1.5 MB checked by magic bytes, own rate limiter, counts as one AI request, returns original + translation). The browser shrinks photos to <=1600 px JPEG first (`shrinkImage` in ai.js).
- Authenticator codes: optional `totp` field inside each encrypted password entry (base32 key or otpauth:// link; SHA1/256/512, 6-8 digits, 5-120 s). `js/totp.js` is RFC 6238-tested. Included in backups and in "Export my data" (plain text, warned).
- Studio export: `js/docx.js` writes a .docx with a tiny built-in ZIP writer (validated with python-docx and LibreOffice; Sinhala text preserved) and prints a clean page in a hidden iframe for "Save as PDF". No libraries, no network.
- Document translate: backend `POST /translate-document` (v0.7.0): either a base64 PDF (<=3 MB, `%PDF-` magic checked, sent to Gemini as inline data) or plain text (<=20,000 chars; .docx/.txt text is extracted in the browser by `Docx.extractText`, which reads the ZIP itself and inflates with DecompressionStream). Own rate limiter (half the summarize limits), one AI request per document. Scanned PDFs depend on Gemini's own OCR.

## Cache busting
- frontend/index.html loads every own script and the stylesheet with `?v=20261230f`. When you change any JS/CSS file,
  change that version text in ALL those tags (same value everywhere, e.g. 20261230f). Otherwise phones may keep an old cached file
  and show a mix of old and new code.

## Known limitations
- Vault password forgotten = notes, files and backups unrecoverable.
- Clearing browser data loses device data unless a backup exists.
- Deleting locally does not delete cloud backups.
- Gmail-style SMTP has low daily limits; use a transactional provider (e.g. Resend) before public launch.
- Large single-paste edits in Acode can truncate; deliver big files as downloads and cp them in Termux.
- GitHub token (termux-atlas) expires 2027-01-19 (needs Contents + Workflows write).

## Pending security chores
1. Rotate the Gemini key (old one existed in a local file); set the new one only on Render.
2. Delete stray main.py, requirements.txt, app.js copies from Acode folder and Downloads.
3. Confirm Render instance type is Free.

## Next steps
1. Make sure real bank details are in app_settings payment_instructions (SQL editor).
2. Optionally: admin notification for new requests, approval email (alert emails are not planned; Resend not needed for now).
3. Optionally live-test the /summarize 429 limit (lower SUMMARIZE_PER_HOUR temporarily).
4. PayHere sandbox test later (docs/PAYHERE_SETUP.md) if a gateway is wanted; live needs PAYHERE_SANDBOX=false.
5. Remaining roadmap: Phase D (Ads, Drive Share, Family) and Phase E.
