# AGENTS.md: carbonpocket.app website router

The Carbon Pocket website: static HTML/CSS/JS (no framework) plus Vercel serverless functions in `api/`, with shared server code in `lib/`.

## Read less

- Find code with the graphify map instead of opening files (`uv tool install graphifyy` once):
  `GRAPHIFY_BACKEND=none graphify extract . --code-only` (3 seconds), then `graphify explain "<function or file>"`
  (where it is, what calls it) or `graphify affected "<function>"` (what a change touches). Open only those lines.
- Never open these whole, use grep: `translation.js`, `carbonpocket-calculator/translation*.js`, `curiosity/translations.js`, `legal/privacy.js` (40 to 190 KB each), and `carbonpocket-calculator/assets/` (minified bundle).

## Rules that always apply

- Never run `drizzle-kit push`. Migrations are reviewed SQL in `scripts/sql/*.sql`, run by hand on Neon.
- Any visible text change goes in all 12 languages (en, pt, es, fr, de, it, ja, ko, zh, ru, ar, sv).
  Check each one rendered, not just the keys.
- The receipt email is sent once per purchase from the webhook. Keep the send-once guard.
- Keep the CSP `<meta>` tag in every new page.
- This repo is public, and GitHub also publishes the branch itself: add new internal folders to `_config.yml`.

## Where to go for task X

| Task | Go to |
|---|---|
| Change landing page text | `index.html` + `translation.js` |
| Change calculator or checkout text | `carbonpocket-calculator/translation.js`, `carbonpocket-calculator/translation2.js` |
| Change the contributors page | `carbonpocket-calculator/contributors/` |
| Change curiosity questions or figures | `curiosity/data.js` + `curiosity/translations.js` (`carbonpocket-calculator/share-result.js` repeats three figures). Questions and their order match the app's `lib/dailyQuestion.ts`: change both |
| Change receipt page or email text | `carbonpocket-calculator/receipt-translations.js`, `lib/receipt-email.js`; template and test send: `ops/receipt-email.md` |
| Change the privacy, deletion or refund page | `legal/*.js`, then `node scripts/build-legal-pages.mjs` (it writes `privacy/`, `delete-account/`, `refunds/`) |
| Change the service terms | `compensation-service/` (PT) and `compensation-service/en/` |
| Change cancelling or refund requests | `api/manage-purchase.js`, `lib/stripe-portal.js`, `lib/refund-email.js` |
| Change payments or prices | `api/checkout.js`, `api/webhook.js`, `lib/stripe-metadata.js` (reuse, do not copy), Stripe price IDs in `.env.example` |
| Change the database | `lib/schema.js` + a new SQL file in `scripts/sql/` |
| Change app email verification | `verify/` (page) and `workers/verify/` (Cloudflare Worker, deployed by hand, see its README) |
| Put ARR credits on sale (prepared, hidden) | `ops/arr-credits.md` |
| Close or publish a retirement round | `ops/retirement-round.md` |
| Import or link past contributors | `ops/contributor-ledger.md` |

## How it ships

- Static pages: `scripts/build-pages.mjs` builds `public/` from an allowlist; GitHub Pages (`.github/workflows/pages.yml`) serves it at carbonpocket.app. Headers and Cloudflare: `README.md`.
- API: Vercel project `carbonpocket.app` deploys `main` to production automatically. `.vercelignore` uploads only `api/`, `lib/`, the package files, `vercel.json` and `vercel-static/` (a 404 page).
- Tests: `npm test`.
