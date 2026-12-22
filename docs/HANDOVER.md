# PROJECT-ATLAS: Development Handover Update

Last updated: 2026-12-21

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
- Billing rules: a Free user can buy one plan; recurrence = plans.billing_period_months, amount = plans.price_lkr
  (change prices with SQL, no code change). The plan is set ONLY by the PayHere server notification after the
  md5sig, order, amount and currency checks. RECURRING_STOPPED/COMPLETE or chargeback returns the user to Free.
- Not built yet: self-service cancel, switching between paid plans, invoices. A merchant can cancel in the PayHere dashboard.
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
1. Set RESEND_API_KEY (+ verified domain) on Render, then test a new-device alert with a second browser.
2. Optionally live-test the /summarize 429 limit (lower SUMMARIZE_PER_HOUR temporarily).
3. PayHere sandbox test (docs/PAYHERE_SETUP.md), then live account approval and PAYHERE_SANDBOX=false.
4. Self-service cancel (PayHere Subscription Manager API) and plan switching, then Phase B services.
