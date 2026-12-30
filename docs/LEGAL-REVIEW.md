# Legal review

**LAWYER REVIEW: APPROVED**
**FINAL LEGAL TEXT IN REPOSITORY: PENDING VERIFICATION**
**LIVE SITE LEGAL TEXT: NOT YET VERIFIED**

The owner reports (2026-12-30) that a lawyer approved all items below. The exact approved decisions are not yet recorded in the repository: see `docs/LEGAL-FINAL-TEXT-NEEDED.md` for the audit and the information still required. Do not change the legal pages or the approved decisions without the owner's permission. The list below is kept as the record of what was reviewed.

Last updated: 2026-12-30. `frontend/terms.html` and `frontend/privacy.html` are DRAFTS written from how the app really works.
They are not legal advice. Please have a lawyer in Sri Lanka read them before a public launch. These are the open decisions:

## Needs the owner's decision (the drafts say "to be set by the owner")
1. **Refunds.** Today: cancelling a plan ends it at once, remaining days are not refunded automatically; refunds only through support.
   Decide: a refund window (for example 7 days after payment), partial refund on cancel, or none. Then rewrite Terms section 3.
2. **Governing law and disputes.** Draft says "to be confirmed (Sri Lanka)". Decide the law, the courts, and whether to add arbitration.
3. **Minimum age.** Nothing is stated. Common choice: 13 or 16. Add one sentence to Terms section 1 (and ask a lawyer about consent for minors).
4. **Who is the business?** Add your legal name or business name and postal address to Privacy and Terms (a contact email alone is thin).
5. **Personal data law.** Sri Lanka has a Personal Data Protection Act (No. 9 of 2022). Ask a lawyer whether it applies to you now, what
   registration or officer duties it brings, and how to word user rights (access, correction, deletion). The app already offers
   "Export my data" and "Delete account"; say so as a right.
6. **Data retention.** Billing log rows are kept after an account is deleted (accounting). Decide for how long (for example 7 years) and write it down.

## Facts the drafts now state (check they match how you want to run it)
- Plans do not renew by themselves; a user can cancel any time; upgrades convert the remaining value into extra days; lower plans only after the current one ends.
- Free plan may show ads (Google AdSense or another network); ads are never shown on pages with vault data; the user chooses personalised or not before anything loads.
- AI features send text, photos and PDF/Word/text documents to Google Gemini through our server; we do not store them.
- Shared links: we keep size, expiry, download count, the optional plaintext label and the owner account; we cannot read the file or its name.
- Support messages and replies are kept until the account is deleted.

## Things to do outside the code
- If you switch ads on: AdSense or the network's own rules need the privacy page to name them, and (for AdSense in some regions) a consent tool. Keep the consent prompt that is built in.
- Decide how you answer a law-enforcement request or a copyright complaint (we cannot see shared files, only delete a share if asked with its id).
- Keep the PayHere/bank wording in Terms in sync if you start live PayHere billing.
