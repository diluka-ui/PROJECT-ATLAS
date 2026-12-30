# PROJECT ATLAS: Future Roadmap

Last updated: 2026-12-30
Status legend: Planned / Implemented / Tested / Deployed.
Items marked Planned are not implemented yet. Completed items are marked in the tables below.

## Already built (see HANDOVER.md for details)
Auth, Email confirmation with 6-digit OTP (custom SMTP, resend), Device Vault, Notes, Files,
encrypted cloud backup, AI summarize (Render + Gemini), Light/Dark, English/Sinhala.
These are Implemented + Tested + Deployed.
Password reset by email code: Implemented + Tested + Deployed.

## Rules for adding roadmap items
1. Do not change the existing architecture (Device-First storage, Supabase, FastAPI, GitHub Pages).
2. Inspect existing files before creating new ones; do not rewrite working code unnecessarily.
3. Build step by step, one service at a time. Track Planned / Implemented / Tested / Deployed separately.
4. Secrets (email app passwords, API keys) live only in backend environment variables, never in the frontend or Git.

## Suggested phases

### Phase A: Foundations (needed by many later services)
| Item | Status |
|---|---|
| System email (atlas.service.worker@gmail.com) as sender for auth email | Planned |
| Custom SMTP for Supabase Auth (a dedicated transactional provider is still recommended for production) | Implemented, Tested, Deployed |
| 6-digit Email OTP (signup verification, resend) | Implemented, Tested, Deployed |
| Password reset with 6-digit email code | Implemented, Tested, Deployed |
| New-device login alerts | Implemented, Deployed (alert email needs RESEND_API_KEY on Render; email not yet tested) |
| Plan tiers data model: Free / Plus / Pro / Business / ATLAS ONE | Implemented (tables + read-only RLS) |
| Manual billing (bank transfer, plan request, owner approval, expiry, audit log) | Implemented, Tested, Deployed |
| PayHere card billing | Implemented, off; sandbox test paused |
| Control Center dashboard (account, security, subscriptions, devices) | Implemented, Tested, Deployed (basic, on Profile page) |

### Phase B: Services that fit the Device-First design
| Item | Status |
|---|---|
| ATLAS Password Manager (encrypted vault, generator, strength checker, authenticator 2FA codes) | Implemented, Tested, Deployed (cloud copy via Backup Vault); authenticator codes Tested |
| Plan changes: cancel plan, upgrade credit (proration), lower plan only after the current ends | DB applied 2026-12-30 and rollback-tested; UI browser-tested; awaiting live test |
| Legal review (Terms, Privacy, refund policy, governing law, minimum age, business/owner details, personal data protection, data retention, other points in docs/LEGAL-REVIEW.md) | **LAWYER REVIEW: APPROVED; FINAL LEGAL TEXT IN REPOSITORY: PENDING VERIFICATION; LIVE SITE LEGAL TEXT: NOT YET VERIFIED** (lawyer approval reported by the owner on 2026-12-30; the exact approved decisions are not yet in the repository, see docs/LEGAL-FINAL-TEXT-NEEDED.md). Do not edit or deploy the legal pages until the owner supplies and confirms the exact wording |
| ATLAS install to phone (PWA: home-screen app) | Built. On the owner's Vivo Y93, Chrome "Install app" (WebAPK) closes immediately, even for a bare test PWA, so it is a phone/Chrome issue. "Add to Home screen" works and is the recommended way there. Offline mode OFF |
| ATLAS Search (notes, file names, passwords; on-device) | Implemented, Tested, Deployed (AI-powered search still Planned) |
| ATLAS Notifications (security, subscription) | Implemented, Tested, Deployed in-app (bell); AI notices and push still Planned |
| ATLAS Ads (AdSense slots for Free plan, consent, off by default) | Implemented, switched OFF until AdSense approval |
| ATLAS Drive Share (E2E encrypted link sharing, expiry, download limit, revoke) | Implemented, Tested, Deployed |
| ATLAS Backup Vault (version history, restore, daily auto backup on unlock) | Implemented, Tested, Deployed |
| ATLAS Contacts | Implemented, Tested, Deployed |
| ATLAS Support / Status pages | Implemented, Tested, Deployed |

### Phase C: AI-powered services (Gemini via backend)
| Item | Status |
|---|---|
| ATLAS Translate (Sinhala / English / Tamil text) | Implemented, Tested, Deployed (photo text translate Tested, Deployed; document translate PDF/.docx/.txt Implemented, awaiting live test) |
| ATLAS Studio (AI writing, rewrite, proofread, prompts) | Implemented, Tested, Deployed; export to Word (.docx) and PDF Implemented, awaiting live test (presentations still Planned) |
| ATLAS Automate (scheduled tasks, workflows) | Partly: Reminders implemented; workflows Planned |
| ATLAS Projects (tasks, progress; team sharing still Planned) | Implemented, Tested, Deployed |

### Phase D: Monetisation and sharing (needs Phase A tiers first)
| Item | Status |
|---|---|
| ATLAS Ads: AdSense slots built (see Phase B); the "1 non-skippable ad/day" video-ad policy below is NOT built | Partly |
| ATLAS Ads Manager (advertisers, campaigns, scheduling, limits, analytics, revenue, invalid view detection) | Planned |
| ATLAS Drive Share (extra: password-protected links, view-only) | Basic version done in Phase B; extras Planned |
| ATLAS Family (groups, shared storage, parental controls) | Planned |

### Phase E: Long-term, large platforms
| Item | Status |
|---|---|
| ATLAS Meet (video/voice calls, screen share, transcription) | Planned |
| ATLAS Browser | Planned |
| ATLAS Developer Hub, Marketplace | Planned |
| ATLAS OS (unified web environment) | Planned |

## Ads policy (approved)
- Free tier only. Max one ad per user per day. Cannot be skipped. Must play fully.
- No ads for Plus / Pro / Business / ATLAS ONE.
- Never share AI memories or private files with advertisers.
- No targeting on sensitive personal data. Block age-inappropriate ads. Label ads clearly as Sponsored.

## System email notes
- Address: atlas.service.worker@gmail.com (dedicated system email).
- Intended uses: OTP, verification, password reset, security alerts, new-device alerts, recovery, system and subscription notices.
- Before use: enable 2-step verification and recovery email. Gmail SMTP has low daily sending limits,
  so a transactional provider is recommended for production.
- App passwords/credentials: backend secrets only. Never in Git or the frontend.

## Open questions before Phase D
- Where ad videos are hosted and how views are verified.
- Payment provider for paid tiers (manual bank transfer for now; PayHere is built but off; other gateways checked: Stripe not available in Sri Lanka).
- Legal pages: privacy policy and terms. Lawyer review APPROVED (reported by the owner, 2026-12-30); final text in repository PENDING VERIFICATION; live site text NOT YET VERIFIED (docs/LEGAL-FINAL-TEXT-NEEDED.md).
