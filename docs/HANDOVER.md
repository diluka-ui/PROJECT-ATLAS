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
| Notes export (.txt and .json, plaintext, with confirm warning) | Implemented; browser test with real vault passed, live test and deploy pending |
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
1. Live-test Notes export, then mark Tested/Deployed.
2. Optional features: vault password change, new-device login alerts.
3. Add a rate limit on /summarize before public launch.
