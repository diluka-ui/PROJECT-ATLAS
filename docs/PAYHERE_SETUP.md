# PayHere setup (sandbox first)

Nothing charges real money while PAYHERE_SANDBOX is true (the default).

## 1. PayHere sandbox account
1. Register at https://sandbox.payhere.lk/merchant/sign-up
2. In the sandbox dashboard open Integrations (Domains and Credentials) and add the domain
   `diluka-ui.github.io`. Wait for approval (can take up to 24 hours).
3. Copy the Merchant ID and the Merchant Secret for that domain.

## 2. Supabase secret key
Supabase dashboard > Project Settings > API Keys > the **secret** key (starts with `sb_secret_`).
It bypasses RLS, so it must only live in Render's environment variables.

## 3. Render environment variables (service PROJECT-ATLAS > Environment)
| Name | Value |
|---|---|
| PAYHERE_MERCHANT_ID | sandbox Merchant ID |
| PAYHERE_MERCHANT_SECRET | sandbox Merchant Secret |
| SUPABASE_SERVICE_KEY | the sb_secret_ key |
| PAYHERE_SANDBOX | true |

Save; Render redeploys. Then https://project-atlas-wniz.onrender.com/health should show
`"billing_enabled": true, "payhere_sandbox": true`.

## 4. Test
1. Log in as a Free test user > Profile > Plans > Upgrade.
2. Fill the form > Continue to PayHere. Use the sandbox test card 4916217501611292
   (any name, any future expiry, any CVV).
3. After PayHere returns you to the app, the plan changes within a minute.
   If not: Render logs show `PayHere notify order=... outcome=...`.
4. In Supabase, `select * from orders order by created_at desc` shows status `active`.

## 5. Going live
Create a live PayHere merchant account, get the domain approved, replace the three
credentials on Render and set PAYHERE_SANDBOX=false. Test once with a small real payment.
