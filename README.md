# carbonpocket.app
Website for Carbon Pocket

Deploy this site with the Cloudflare Workers static-assets configuration in
`wrangler.jsonc` (for example, run `node scripts/build-pages.mjs` followed by
`npx wrangler deploy`). The build creates `public/` from an explicit allowlist;
Wrangler serves only that directory. The GitHub Actions workflow also builds
and publishes only `public/`. Set the repository's Pages source to **GitHub
Actions** before its first deployment.

The root `_headers` file sets security response headers for hosts that support
that convention, including the Cloudflare Workers static-assets deployment.
GitHub Pages does not apply `_headers`, so each page also carries its own CSP in
a `<meta>` tag (keep it in new pages). Publishing through Pages alone still
cannot add `X-Frame-Options`, `nosniff`, or `frame-ancestors`. To get those
headers on the custom domain, serve the site through Cloudflare (or another
host/proxy that supports response-header rules); do not treat a checked-in
`_headers` file as protection on GitHub Pages.

Este projeto NUNCA executa drizzle-kit push. Migrações são aplicadas
manualmente no Neon, com SQL revisado.

## Public contributor grouping

Paid one-time checkouts and monthly/annual Stripe invoices are stored in Neon
as separate idempotent payment rows and linked to one contributor profile.
Matching uses an HMAC of the normalized email-and-name pair; raw email is not
stored in the contributor tables or returned by the public API. Only purchases
with explicit name-publication consent are linked to a public profile. The API
aggregates the stored payments into totals, active streaks, and plan badges.
Monthly payments count in their paid month; annual invoices use the Stripe
service period to credit the covered months to the streak.

Before using the ledger:

1. In the Neon SQL Editor, select the production database and run
   `scripts/add-contributor-ledger.sql`. This migration is additive and
   idempotent; do not use `drizzle-kit push`.
2. Set `CONTRIBUTOR_IDENTITY_SECRET` in the Vercel Production environment.
   Keep it stable; rotating it creates different profile identities.
3. Ensure Vercel Production has its existing `STRIPE_SECRET_KEY` and
   `DATABASE_URL` values. Historical imports run inside Vercel and do not
   require Stripe or Neon credentials on a local computer.
4. Generate a temporary random key of at least 32 bytes, set it as
   `CONTRIBUTOR_BACKFILL_KEY` in Vercel Production, and deploy. From the
   checked-out repository, run
   `.\scripts\run-vercel-contributor-backfill.ps1` in PowerShell and enter the
   same temporary key at the secure prompt. The PowerShell script only sends
   authenticated batch requests; Stripe and database access stay in Vercel.
   The job is idempotent and can safely be restarted if interrupted.
5. If an old paid one-time checkout has no public-consent metadata, the bulk
   backfill keeps it anonymous. Only after the buyer explicitly opts in, use
   `.\scripts\link-historical-checkout.ps1` to verify that specific paid
   Checkout Session and link it to the supplied public display name. Run this
   only for the buyer's own checkout. Enter its `pi_...` PaymentIntent ID or
   `cs_live_...` Checkout Session ID and the approved public name in PowerShell;
   if the console corrupts accented characters, use Unicode escapes (for
   example, `Jo\u00e3o Mattos` for `João Mattos`). Never share the ID or email
   in chat.
6. After `CONTRIBUTOR_LEDGER_BACKFILL_COMPLETE` and any authorized manual
   linking, remove
   `CONTRIBUTOR_BACKFILL_KEY` from Vercel and redeploy to disable the temporary
   endpoint. The script imports paid checkouts and invoices; it does not send
   email or print customer addresses.

## Closing a retirement round

`node scripts/close-round.js AAAA-MM --preview` shows how many kg and tonnes the
next retirement must cover and writes nothing. Without `--preview` it creates
the round and assigns every sale to it. It counts:

- website sales waiting in `attestations` (an annual plan is stored as the 12
  months paid);
- website one-time sales that are only in `contributor_payments`, for which it
  writes the missing record;
- confirmed app purchases, read from `offset_purchase` in the app's database.

Each website sale is checked in Stripe first: a full refund is left out and marked
with `reversed_at`; a partial refund or dispute is counted and listed for a manual
check. Entries whose payment reference starts with `test:` never count.

It needs `DATABASE_URL_UNPOOLED`, `STRIPE_SECRET_KEY` (live) and, to create a round,
the `COMPENSATION_*` project details. After the credits are retired, record the
registry data with `scripts/publish-round.js`.

## Contribution receipt emails

The Stripe webhook sends the Brevo transactional template after a paid
contribution is recorded and uses its send-once guard when Stripe retries an
event. Subscription checkout sends the initial receipt only when Checkout
confirms payment. Renewals send one receipt for each paid Stripe
`subscription_cycle` invoice; failed and non-cycle invoices do not trigger
receipts. If the annual plan is configured in Stripe as a one-year commitment
with annual billing, it sends one receipt for each confirmed annual payment.
That annual receipt shows 12 times the monthly kg volume, representing the
full paid coverage period. Monthly receipts show one month's kg volume. Neither
uses the contributor's cumulative total. Before deploying the code:

1. Apply `scripts/add-receipt-email-columns.sql` to the production PostgreSQL
   database.
2. The authoritative receipt template is Brevo template **#4**. Its dark-mode
   HTML lives in Brevo; the local
   `carbonpocket-calculator/email/recibo-compensacao-brevo.html` file is not
   the published template and is not a deployment source. Update template #4
   by pasting the reviewed local HTML before relying on its icon layout. Its
   parameters are `nome`, `badge_usuario`, `emissao_kg`, `email`, and
   `codigo_registro`; `badge_usuario` is now an absolute badge-image URL or an
   empty value. The code also sends `plano`, which template #4 does not render
   today.
3. Set `BREVO_API_KEY`, `BREVO_TEMPLATE_ID` (value `4`), and
   `BREVO_SENDER_EMAIL` in the Vercel environment for the webhook deployment.
   `BREVO_TEMPLATE_ID_4` is accepted as a temporary fallback if that is the
   variable name already configured. `BREVO_SENDER_NAME` is optional.
4. To send a real test, use a fresh, unreversed attestation from your own test
   purchase and the matching inbox you control:
   `node scripts/test-receipt-email.js --code CP-YYYY-XXXXXXXX --email you@example.com`.
   The test attempts the send once, then calls the idempotency guard again and
   verifies that `receipt_email_sent_at` did not change.

The test command sends a real email and claims that attestation for delivery.
Do not use a customer's live purchase for this test: the receipt will be sent
to the supplied address, and a successfully sent or ambiguous delivery will
not be sent again.
