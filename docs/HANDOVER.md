# PROJECT-ATLAS: Development Handover Update

Last updated: 2026-12-20 (evening session)

## Architecture decisions (approved by owner)
- Device-First storage: notes and files live in IndexedDB on the device, encrypted with AES-GCM.
- Key derived (PBKDF2, 310k iterations) from a separate Vault password. Never sent to any server.
- Supabase Auth for accounts. Supabase DB holds profiles and optional encrypted notes backups.
- Supabase Storage (private bucket vault-files, 10 MB bucket limit, 5 MB app limit) holds optional encrypted file backups under <user_id>/.
- Backup is user-triggered, ciphertext only.
- Backend (FastAPI) hosting postponed until the Gemini feature needs it.
- Frontend hosted on GitHub Pages via GitHub Actions (repo is public; no secrets committed).
- Theme: Gold Premium (dark default, light mode available). Languages: English and Sinhala.

## Status
| Item | Status |
|---|---|
| FastAPI /health endpoint | Implemented, tested locally (not used by frontend now) |
| Supabase Auth (register, login, logout, confirm email) | Implemented, tested |
| Profile trigger and profile name edit | Implemented, tested |
| Device Vault (IndexedDB + AES-GCM) | Implemented, tested |
| Notes: title, search, edit, pin | Implemented, tested (owner report) |
| Encrypted files + cloud file backup/restore | Implemented, tested (owner report) |
| Notes cloud backup/restore | Implemented, tested |
| Light/Dark toggle, English/Sinhala toggle | Implemented, tested (owner report) |
| RLS backups and profiles | Tested via SQL Editor |
| Storage policies (vault-files) | Applied; cross-user access NOT tested |
| GitHub Pages deploy | Deployed: https://diluka-ui.github.io/PROJECT-ATLAS/ |
| Pages workflow fix (actions: read added) | Applied by owner, run 8 succeeded (owner report) |
| Confirm-email link on deployed URL | NOT tested |
| Backend hosting | Not started (postponed) |
| Gemini API integration | Not started |

## Known limitations
- Vault password forgotten = notes, files and backups unrecoverable.
- Clearing browser data loses device data unless a backup exists.
- Restore needs the vault password used when the backup was made.
- Deleting locally does not delete cloud backups.
- Backend CORS allows local origins only; update when hosting.
- GitHub token (termux-atlas) expires 2027-01-19.

## Next steps
1. Test Storage policy isolation between two users.
2. Plan Gemini integration, then decide backend hosting.
3. Test confirm-email link on deployed URL.
4. Update CORS when backend is hosted.