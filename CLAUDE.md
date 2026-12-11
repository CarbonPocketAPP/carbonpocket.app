# Site — carbonpocket.app

Website + API for Carbon Pocket. For deploy steps and ops runbooks (ledger backfill, receipt-email setup), see `README.md` — this file is the architecture map, not the runbook.

## Two deploy targets, one repo
- **Static frontend** (`carbonpocket-calculator/`, `index.html`, `privacy/`, `verify/`, `delete-account/`, `compensation-service/`) is built by `scripts/build-pages.mjs` into `public/` and deployed to **Cloudflare Workers** via `wrangler.jsonc`. `_headers` sets security headers for that deploy only — not for GitHub Pages.
- **API** (`api/*.js`) is **Vercel serverless functions** (zero-config, no `vercel.json`). Env vars are set in the Vercel dashboard, not `.env` (that file is permission-denied to Claude by design — don't try to read it; grep `process.env.X` usages in code instead to see what a var is for).

## `api/` — thin HTTP handlers only
Each file exports a default `handler(req, res)`. They validate the request, set CORS/cache headers, and delegate business logic to `lib/`. Don't put business logic here — see `lib/` below.

| File | Role |
|---|---|
| `checkout.js` | Creates a Stripe Checkout session (one-time/monthly/annual). |
| `webhook.js` | Verifies Stripe signatures, records payments, sends receipts. The core event handler — see flow below. |
| `session.js` | Looks up a completed Checkout session for the success page. |
| `contributor-backfill.js` | Auth-gated batch endpoint that drives `lib/contributor-backfill.js`'s cursor through old Stripe data (one page per call) and the manual single-checkout linking action. Key-protected, meant to be disabled after use (see README). |
| `contributors.js` | Public contributor list/totals for the site. |
| `ledger.js` | Public retirement-batch ledger data. |
| `opt-out.js` | Lets a contributor revoke public-name consent. |
| `health.js` | Key-protected health check. |
| `name.js` | Exports `sanitizeName()` — the one display-name sanitizer, reused everywhere a name is shown. |
| `admin/` | Empty — no handler here yet. |

## `lib/` — business logic + shared helpers
| File | Role |
|---|---|
| `contributions.js` | `registrarContribuicao`/`registrarContribuicaoFatura` — creates an attestation code+row for a paid checkout/invoice. |
| `contributor-ledger.js` | `recordContributorPayment`, `linkAttestationToContributor`, `linkExistingContributorPayment` — the identity layer (HMAC of email+name via `CONTRIBUTOR_IDENTITY_SECRET`) and the actual DB writes to `contributorPayments`/`contributorProfiles`. |
| `contributor-backfill.js` | Cursor-paginated replay of historical Stripe checkouts/subscriptions into the ledger (via `contributor-ledger.js`), plus `linkHistoricalOneTimeCheckout` for the one-off manual-link action. |
| `stripe-metadata.js` | Shared Stripe-metadata helpers: `clampKg`, `normalizeCountryCode`, `isPublicConsent`, `invoiceLineForSubscription`. **Use these instead of re-deriving them** — four files (`webhook.js`, `contributor-backfill.js`×2, `contributions.js`) used to each have their own copy of this logic; it was consolidated here. |
| `db.js` | Drizzle/Neon pooled connection (`db`). |
| `schema.js` | Drizzle table definitions (`attestations`, `contributorPayments`, `contributorProfiles`, `retirementBatches`). |
| `receipt-email.js` | `sendContributionReceipt` — Brevo transactional email, send-once guarded. |

## Core payment flow
`api/checkout.js` creates the Stripe session → Stripe calls `api/webhook.js` → `webhook.js` calls `lib/contributions.js` (attestation) + `lib/contributor-ledger.js` (payment/identity) → on success, `lib/receipt-email.js` sends the receipt. `scripts/backfill-contributor-ledger.js` and `api/contributor-backfill.js`+`lib/contributor-backfill.js` replay the same recording logic for historical data — they reuse `lib/contributor-ledger.js` and `lib/stripe-metadata.js` rather than duplicating it.

## `scripts/` — one-off ops scripts, not the app
Run manually against production (Stripe/Neon creds required); not part of the request path. `db-unpooled.js` is the direct (non-pooled) Neon connection these scripts use instead of `lib/db.js`. `*.cjs` files (`preinstall.cjs`, `patch-image-size.cjs`, etc.) are npm lifecycle/security-patch scripts, unrelated to the ledger scripts.

## Don't
- Don't hand-edit anything that should go through `lib/stripe-metadata.js` — if you need kg clamping, country-code validation, consent checking, or invoice-line lookup, import it from there.
- Don't run `drizzle-kit push` (see README) — migrations are applied manually in Neon.
