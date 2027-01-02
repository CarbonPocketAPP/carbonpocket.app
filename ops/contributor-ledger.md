# Public contributor grouping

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
   `scripts/sql/add-contributor-ledger.sql`. This migration is additive and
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
