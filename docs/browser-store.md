# Shelf Life browser checkout

## Merchant setup

Use the Shelf Life account under the existing [Stripe login](https://dashboard.stripe.com).
Check the account selector before each step. Complete business verification, payout details, public
support details and the statement descriptor for Shelf Life. Confirm live charges and payouts
are enabled. Review applicable tax collection, refunds and buyer disclosures before opening sales.

1. The dedicated Shelf Life [Stripe catalog](https://dashboard.stripe.com/products) already has
   all three one-time USD prices with the following `shelf_product` metadata on each **price**.
   Their price IDs are configured in Supabase. Reuse them.

   | Offer | USD | Price metadata value | Who can buy |
   | --- | ---: | --- | --- |
   | Style Collection | $4.99 | `cosmetics_v1` | Players without Style |
   | Founder’s Edition, including Style | $9.99 | `founder_v1` | Players without either component |
   | Founder’s upgrade | $5.00 | `upgrade_v1` | Existing Style owners |

   Keep all three prices active for launch. The game checks the price IDs, metadata, exact amounts,
   currency and one-time status on the server. A mismatched offer stays unavailable. A price change
   requires coordinated updates to the client catalog, Edge Function and SQL validation.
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
   keep the three configured price IDs in place. The webhook signing secret and restricted key
   still need private setup. Complete sandbox checks before enabling live sales. Keep private
   values out of chat, source control and client code.

| Secret name | Value |
| --- | --- |
| SHELF_STRIPE_PRICE | Style price ID |
| SHELF_STRIPE_FOUNDER_PRICE | Full Founder’s Edition price ID |
| SHELF_STRIPE_UPGRADE_PRICE | Founder’s upgrade price ID |
| SHELF_STRIPE_WEBHOOK | Signing secret for this event destination |
| SHELF_STRIPE_KEY | Restricted key for Shelf Life. Set this last to enable checkout. |

No publishable Stripe key is needed for hosted Checkout. Only the web origin
`https://shelflife-game.netlify.app` can launch it. The Android and iOS clients do not offer web checkout.
Guests can preview items in the **Shop**. Checkout requires a verified email. Signing in with
the same account restores access. Solo play and earned items remain available.

## Release and support

Apply migrations 0017 and 0018 in order before deploying the function. The function validates a bearer token with
Supabase Auth or verifies the raw Stripe webhook signature. It must receive the original Stripe body.
Deploy with `supabase functions deploy shelf-store --no-verify-jwt` for this function only.
The browser never grants access from a return URL. The database matches order ID, amount,
session and payment. A separate one-time enrollment granted the original eight accounts tester
access. No migration or signup trigger grants future users tester status. Inventory for display
cannot be traded unless independently earned.

The same player cannot start a second payable session in another tab. A retry reuses the open
session if its success and cancel URLs both point to the Netlify game. Switching products
or replacing a session from a previous domain requires Stripe to confirm expiry first. Receiving
a cancellation redirect alone changes neither ownership nor order state. A pending upgrade retains
Style access and locks checkout until its payment resolves.

A full edition refund revokes the bundle. Refunding an upgrade preserves Style. If the original
Style payment is reversed first, a paid upgrade is held as credit. The only new offer is the $4.99
base, which reactivates both components once paid. A refund or dispute wins over duplicate or delayed
payment notifications. Testers are excluded from all offers.

For a local check, run `deno test --allow-env --no-lock --node-modules-dir=none test/store_handler_test.ts`.
The test uses synthetic credentials and responses with network access disabled. It checks Stripe
signature handling, checkout parameters, price changes, tester exclusion, cancellations and receipt updates.
Run `node --test test/combined_sql.test.mjs` for the migration and entitlement checks. The real
Postgres concurrency test in `test/store_race_pg.test.mjs` requires the project’s disposable
local PostgreSQL test harness. Never point that harness at production.

### Isolated checkout test

Use a dedicated, empty Supabase project and Stripe sandbox. Apply the normal migrations through
0018 first. Before reserving an order, run this from the repository root with the staging
project's 20-character reference. Authenticate through the private database prompt. The generator
prints a transaction for `psql` and never connects to a database itself.

```sh
sandbox_ref='replace_with_staging_project_ref'
sandbox_sql="$(python3 scripts/prepare_store_sandbox.py --project-ref "$sandbox_ref" --mode sandbox)" &&
  printf '%s\n' "$sandbox_sql" | PGSSLMODE=require psql -X -h "db.$sandbox_ref.supabase.co" -U postgres -d postgres
```

For a session pooler use the staging project's pooler host and `-U "postgres.$sandbox_ref"`.
Run the whole script through `psql` so it can check the connected host and user. Keep the generated
SQL out of the migration directory and the SQL editor. It replaces only the original 0018
receipt function in the named sandbox, accepting `cs_test_` sessions exclusively. It refuses
the production project, mismatched connections, a changed receipt function, any existing
orders and any tester grants. Use a fresh project if this check fails. Keep existing data intact.
The disposable local database check is `node --test test/store_sandbox_sql.test.mjs` with
the same local PostgreSQL harness as above.

Deploy the function to that isolated project with `SHELF_STORE_SANDBOX=true`, a restricted
sandbox key, its webhook signing secret and the three test price IDs. Target that project via
the build's public client settings, then serve the build with
`cd dist && SHELF_REAL_CLOUD_CONFIG=1 node ../test/serve.mjs`. Use exactly
`http://localhost:4175` and check the “Test only” label. A staging project without
sandbox mode cannot take payments. Production refuses sandbox settings and test events.

Before enabling live purchases, use Stripe test payment methods to verify successful and
cancelled checkout, a resend, delayed payment, refund and a fresh-device restore. Keep the
sandbox separate for its entire lifetime.

### Payment support

Monitor webhook failures and resend failed events after resolving the cause.
Refunds including partial refunds, and opened disputes, revoke the license. Review a won dispute
or a partial refund manually before reinstatement. Deleting an account removes its entitlements.
Deletion waits for a payable session to end or a delayed payment to resolve. If an account remains
blocked, check Stripe for missing deliveries and retry the corresponding webhook. A
`purchase_not_recorded` response in Stripe means the matching order was missing. Check for a
deleted account or ledger issue before refunding or resending. Never recreate a deleted account
to resolve a receipt.
To pause new sales, deactivate the prices and keep the webhook credentials in place.

## Sign-in providers

Use [Supabase Authentication](https://supabase.com/dashboard/project/wsddmmsddghqxymwsgwt/auth/providers).
Both providers use the return URL `https://wsddmmsddghqxymwsgwt.supabase.co/auth/v1/callback`.
In [Supabase URL configuration](https://supabase.com/dashboard/project/wsddmmsddghqxymwsgwt/auth/url-configuration)
set the Site URL to `https://shelflife-game.netlify.app/`. Allow that exact browser redirect
and `io.github.srmcno.shelflife://auth/callback`. The Stripe webhook and OAuth provider
callback stay on Supabase when the web host changes.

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
