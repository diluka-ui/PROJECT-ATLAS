# PROJECT-ATLAS: Development Handover Update

Last updated: 2026-12-20

## Architecture decisions (approved by owner)
- Device-First storage: notes live in IndexedDB on the device, encrypted with AES-GCM.
- Key derived (PBKDF2, 310k iterations) from a separate Vault password. Never sent to any server.
- Supabase Auth for accounts. Supabase DB only holds profiles and optional encrypted backups.
- Optional Encrypted Backup: user-triggered, ciphertext only, newest backup kept.
- Backend (FastAPI) hosting postponed until the Gemini feature needs it.
- Frontend hosted on GitHub Pages (repo is public; no secrets committed).

## Status
| Item | Status |
|---|---|
| FastAPI /health endpoint | Implemented, tested locally |
| Supabase Auth (register, login, logout, confirm email) | Implemented, tested |
| Profile trigger (handle_new_user) | Implemented, tested |
| Device Vault (IndexedDB + AES-GCM) | Implemented, tested |
| Encrypted Backup/Restore | Implemented, tested (local <-> Pages) |
| RLS backups (cross-user insert/read) | Tested via SQL Editor |
| RLS profiles (cross-user read/update) | Tested via SQL Editor |
| GitHub Pages deploy | Deployed: https://diluka-ui.github.io/PROJECT-ATLAS/ |
| Confirm-email link on deployed URL | NOT tested |
| Backend hosting | Not started (postponed) |
| Gemini API integration | Not started |
| Supabase Storage (file upload) | Not started |

## Known limitations
- Vault password forgotten = notes and backups unrecoverable.
- Clearing browser data loses device notes unless a backup exists.
- Deployed site shows "Server offline" (backend is local only).
- Backend CORS allows local origins only; update when hosting.
- GitHub token (termux-atlas) expires 2027-01-19.

## Supabase
- Project URL: https://xhylsqklstulpyjffeod.supabase.co
- Secret/service_role keys must never be committed.

## Next steps
1. Test confirm-email link on the deployed URL.
2. Plan Gemini integration (backend hosting decision then).
3. Supabase Storage / file upload.
4. Update CORS and API_URL when backend is hosted.
