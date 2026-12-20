# Shelf Life browser checkout

## Merchant setup

Use the Shelf Life account under the existing [Stripe login](https://dashboard.stripe.com).
Check the account selector before each step. Complete business verification, payout details, public
support details and the statement descriptor for Shelf Life. Confirm live charges and payouts
are enabled. Review applicable tax collection, refunds and buyer disclosures before opening sales.

1. In [Products](https://dashboard.stripe.com/products) use the existing **Shelf Life Style Collection**.
   The launch price is **$4.99 USD once**. The production price ID is saved in Supabase.
   If you change the amount, create a replacement one-time USD price on the same product,
   set `shelf_product` to `cosmetics_v1` on the **price**, and update `SHELF_STRIPE_PRICE`.
   The browser fetches the current amount. An inactive price, changed quote or missing metadata
   cannot start checkout.
2. In [Webhooks](https://dashboard.stripe.com/webhooks) use the existing **shelf-life-browser**
   destination for production. Avoid duplicate endpoints. For a new environment configure
   snapshot events on the matching Supabase project. The production address is
   `https://wsddmmsddghqxymwsgwt.supabase.co/functions/v1/shelf-store/webhook`.
   Subscribe to `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
   `checkout.session.async_payment_failed`, `checkout.session.expired`, `charge.refunded`
   and `charge.dispute.created`.
3. In [API keys](https://dashboard.stripe.com/apikeys) create a restricted live key with Checkout
   Sessions write and read, plus Prices and Products read. Do not grant payout access.
4. In [Supabase Edge Function secrets](https://supabase.com/dashboard/project/wsddmmsddghqxymwsgwt/functions/secrets)
   set the following values directly. Keep private values out of chat, source control and client code.

| Secret name | Value |
| --- | --- |
| SHELF_STRIPE_PRICE | Stripe price ID |
| SHELF_STRIPE_WEBHOOK | Signing secret for this event destination |
| SHELF_STRIPE_KEY | Restricted key for Shelf Life. Set this last to enable checkout. |

No publishable Stripe key is needed for hosted Checkout. Only the web origin
`https://shelflife-game.vercel.app` can launch it. The Android and iOS clients do not offer web checkout.
The offer is under **More → My items** for signed-in players with verified email. Signing in with
the same account restores access. Solo play and earned items remain available.

## Release and support

Apply migration 0017 before deploying the function. The function validates a bearer token with
Supabase Auth or verifies the raw Stripe webhook signature. It must receive the original Stripe body.
Deploy with `supabase functions deploy shelf-store --no-verify-jwt` for this function only.
The browser never grants access from a return URL. The database matches order ID, amount,
session and payment. A separate one-time enrollment granted the original eight accounts tester
access. No migration or signup trigger grants future users tester status. Inventory for display
cannot be traded unless independently earned.

For a local check, run `deno test --allow-env --no-lock --node-modules-dir=none test/store_handler_test.ts`.
The test uses synthetic credentials and responses with network access disabled. It checks Stripe
signature handling, checkout parameters, price changes, tester exclusion and receipt updates.

Before enabling purchases, verify successful and cancelled checkout, a resend, delayed payment,
refund and a fresh-device restore in a separate Stripe sandbox with a separate Supabase project
and matching test-mode guards. Production rejects test-mode events. No real card is needed to
test in a sandbox. Monitor webhook failures and resend failed events after resolving the cause.
Refunds including partial refunds, and opened disputes, revoke the license. Review a won dispute
or a partial refund manually before reinstatement. Deleting an account removes its entitlements.
To pause new sales, deactivate the price and keep the webhook credentials in place.

## Sign-in providers

Use [Supabase Authentication](https://supabase.com/dashboard/project/wsddmmsddghqxymwsgwt/auth/providers).
Both providers use the return URL `https://wsddmmsddghqxymwsgwt.supabase.co/auth/v1/callback`.
Allow the production site and `io.github.srmcno.shelflife://auth/callback` in Supabase URL configuration.

- [Google](https://supabase.com/docs/guides/auth/social-login/auth-google) needs a Google Cloud
  web OAuth client ID and client secret, with the authorized redirect above.
- [Apple](https://supabase.com/docs/guides/auth/social-login/auth-apple) needs a Sign in with Apple
  App ID and associated Services ID, Team ID, Key ID and signing key. Enter the Services ID and
  generated client secret in Supabase. Keep the signing key private and renew the client secret
  before its six-month expiry.
- Verify public [email delivery](https://supabase.com/docs/guides/auth/auth-smtp) and code templates
  separately. See [mobile release checks](mobile-release.md).

[Stripe keys](https://docs.stripe.com/keys) · [Checkout fulfillment](https://docs.stripe.com/checkout/fulfillment) ·
[Webhook signatures](https://docs.stripe.com/webhooks/signature)
