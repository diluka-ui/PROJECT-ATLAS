# Legal text: what is still needed

LAWYER APPROVAL: REPORTED RECEIVED
LEGAL DOCUMENT COMPLETION: PENDING
LIVE SITE LEGAL VERIFICATION: PENDING

Updated 2026-12-30. The owner reports that a lawyer approved every item in `docs/LEGAL-REVIEW.md`. The exact approved decisions are not
recorded in the repository, so `frontend/terms.html` and `frontend/privacy.html` (English and Sinhala) must be treated as the earlier drafts.
Nothing below has been invented. **No legal page will be edited or deployed until the owner supplies the exact approved wording and confirms it.**

## 1. Audit of what the repository contains today (2026-12-30)

| # | Item | What the repo says now | Status |
|---|------|------------------------|--------|
| 1 | Draft banner | `terms.html` line 23 and `privacy.html` line 23: "Draft written for the owner... not legal advice; have it reviewed ... before a public launch" (and the Sinhala copy). | Still shows. Remove or replace only when final text is supplied. |
| 2 | Refund policy | `terms.html` section 3: "Refund terms: to be set by the owner." Also: cancelling ends the plan at once and remaining days are "not refunded automatically (contact support...)". Sinhala copy has the same. | **Final decision missing.** |
| 3 | Governing law and dispute resolution | `terms.html` section 6: "Governing law: to be confirmed by the owner (Sri Lanka)." No courts, no arbitration, no dispute process. | **Final decision missing.** |
| 4 | Minimum age | Not mentioned anywhere in either page. | **Final decision missing** (clause does not exist yet). |
| 5 | Legal business name and postal address | Only the contact email `atlas.service.worker@gmail.com` (Terms section 7, Privacy "Contact"). No name, no address, no registration number. | **Final decision missing.** |
| 6 | Data retention period | `privacy.html`: "Payment records that we must keep for accounting may remain without your profile." No period. Nothing about how long support messages, billing log, sign-in records or notification rows are kept after use. | **Final decision missing** (no period stated). |
| 7 | Personal data protection wording | Privacy page has export/delete wording only. Nothing on: legal basis or consent, user rights wording (access, correction, deletion, objection), a data protection officer or registration, a complaints route, or transfer of data abroad (Supabase region Singapore, Render, Google Gemini, ads network). | **Approved by lawyer, exact wording not in repo.** |
| 8 | "Other legal and operational points" in `docs/LEGAL-REVIEW.md` | Listed in section "Facts the drafts now state" and "Things to do outside the code" (ads consent, law-enforcement and copyright requests, PayHere wording). | **Approved outcome not in repo.** |
| 9 | "Last updated" dates | Both pages say 2026-12-30 (our edit date, not an approval date). | Needs the approved version date. |

## 2. Exact information needed to complete the documents

Please send the lawyer-approved wording (or the final document files). For each item write the value exactly as it must appear. Fields are blank on purpose.

1. **Refund policy** (English and Sinhala): ______ (the exact clause: window, conditions, partial refund on cancel or upgrade, who to contact, how long a refund takes)
2. **Governing law and dispute resolution**: law ______; courts or arbitration body and place ______; any pre-dispute steps ______
3. **Minimum age**: ______ years; parent or guardian consent wording ______
4. **Legal business name** ______; **registration number** (if any) ______; **postal address** ______; **contact email/phone to show** ______
5. **Data retention**: for each of these, the exact period: account data after deletion ______; billing log and payment records ______; support messages ______; sign-in and device records ______; AI request counters ______; backups and snapshots ______; shared-file rows after expiry ______
6. **Personal data protection**: governing act or wording ______; user rights wording ______; officer or contact for data requests ______; complaints route ______; wording on data sent abroad ______; any registration number ______
7. **Other approved points** (ads consent wording, law-enforcement and copyright requests, PayHere wording): ______
8. **Approved version date** to print as "Last updated": ______
9. Whether the "Draft ... not legal advice" banner is to be **removed** or replaced by other text: ______

## 2b. Outstanding documentation issues (owner list, 2026-12-30)
1. Draft banners remain on Terms and Privacy (kept until the final approved wording is inserted).
2. Refund policy still "to be set by the owner".
3. Governing law still "to be confirmed by the owner (Sri Lanka)"; courts and dispute resolution not specified.
4. Minimum age not mentioned.
5. Business identity: email only; legal business name and postal address missing.
6. Data retention: no specific period stated.
7. Personal data protection: user rights, complaint procedure and international transfers not adequately covered.
8. "Last updated" shows the editing date (2026-12-30), not necessarily the approval date.
Rules: nothing is invented; the live site stays unchanged until the final text is confirmed; the final wording is compared with the lawyer-approved documents (owner supplies them) before and after deployment.

## 3. What will happen once the owner confirms

1. Update `frontend/terms.html` and `frontend/privacy.html` (English and Sinhala) with exactly that wording, and nothing else. Record the values in `docs/LEGAL-REVIEW.md`.
2. Bump the `?v=` cache value on all tags as usual, run the existing tests, hand over the files for the owner to push.
3. After the push and the GitHub Pages deploy, **verify the deployed site**: fetch the live `terms.html` and `privacy.html` and compare their text with the approved wording; report any difference. (My tools could not reach the live site earlier, so if that is still true the owner opens the pages and confirms; the status then moves to VERIFIED only with that confirmation.)
4. Only then change the status lines to: LEGAL DOCUMENT COMPLETION: COMPLETE, and LIVE SITE LEGAL VERIFICATION: VERIFIED.

## 4. Not changed
Application code, database and all features are untouched by this audit. Only documentation changed.
