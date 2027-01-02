# AGENTS.md: carbonpocket.app website router

Start here. This file only points to where things are. It does not hold the details.

## Where am I

The Carbon Pocket website: static HTML/CSS/JS (no framework) plus Vercel serverless functions.

| Path | What it is |
|---|---|
| `index.html`, `translation.js` | Landing page and its strings |
| `carbonpocket-calculator/` | Calculator, Stripe checkout, success page, ledger, receipt page |
| `carbonpocket-calculator/contributors/` | Public contributors page and its strings |
| `curiosity/` | Question of the day and comparisons by country: figures in `data.js`, strings in `translations.js` |
| `compensation-service/` | Service terms (PT, and `en/`) |
| `privacy/`, `delete-account/`, `refunds/` | Legal pages, written by `scripts/build-legal-pages.mjs` from the 12-language texts in `legal/` |
| `verify/` | Email verification |
| `api/` | Vercel functions: checkout, Stripe webhook, contributors, ledger, session, opt-out, name, subscription cancelling, refund requests |
| `lib/` | Shared server code: Drizzle schema (`lib/schema.js`), receipt email (`lib/receipt-email.js`), Stripe metadata helpers (`lib/stripe-metadata.js`: reuse, do not copy) |
| `scripts/` | Pages build (`scripts/build-pages.mjs`), one-off maintenance scripts; reviewed SQL in `scripts/sql/` |
| `ops/` | Runbooks: contributor ledger, retirement round, receipt email |
| `tests/` | Node tests |
| `workers/verify/` | Source of the Cloudflare Worker `carbonpocket-verify` (app email verification); deployed by hand, see its README |
| `.vercelignore` | Vercel uploads only `api/`, `lib/`, the package files, `vercel.json` and `vercel-static/` |
| `vercel.json` + `vercel-static/` | Vercel serves no static files except a 404 page; `lib/` is only bundled into the functions |
| `.env.example` | Names of the env vars set in Vercel |

## How it ships

- Static pages: `scripts/build-pages.mjs` builds `public/` from an allowlist; GitHub Pages (`.github/workflows/pages.yml`) serves it at carbonpocket.app.
- GitHub also publishes the branch itself ("pages build and deployment"). `_config.yml` keeps server code and internal files out of that copy: add new internal folders there.
- API: Vercel project `carbonpocket.app` deploys `main` to production automatically.
- See `README.md` for headers and Cloudflare details.

## Rules that always apply

- Never run `drizzle-kit push`. Migrations are reviewed SQL in `scripts/sql/*.sql`, run by hand on Neon.
- Any visible text change goes in all 12 languages (en, pt, es, fr, de, it, ja, ko, zh, ru, ar, sv).
  Check each one rendered, not just the keys.
- The receipt email is sent once per purchase from the webhook. Keep the send-once guard.

## Where to go for task X

| Task | Go to |
|---|---|
| Change landing page text | `index.html` + `translation.js` |
| Change calculator or checkout text | `carbonpocket-calculator/translation.js`, `carbonpocket-calculator/translation2.js` |
| Change curiosity questions or figures | `curiosity/data.js` + `curiosity/translations.js` (`carbonpocket-calculator/share-result.js` repeats three figures). Questions and their order match the app's `lib/dailyQuestion.ts`: change both |
| Change receipt page or email text | `carbonpocket-calculator/receipt-translations.js`, `lib/receipt-email.js` |
| Change the privacy, deletion or refund page | `legal/*.js`, then `node scripts/build-legal-pages.mjs` |
| Change cancelling or refund requests | `api/manage-purchase.js`, `lib/stripe-portal.js`, `lib/refund-email.js` |
| Change payments or prices | `api/checkout.js`, `api/webhook.js`, Stripe price IDs in `.env.example` |
| Change the database | `lib/schema.js` + a new SQL file in `scripts/sql/` |
| Close or publish a retirement round | `ops/retirement-round.md` |
| Import or link past contributors | `ops/contributor-ledger.md` |
| Test or republish the receipt email template | `ops/receipt-email.md` |
| See how the code connects | `GRAPHIFY_BACKEND=none graphify extract . --code-only`, then `graphify cluster-only .` and read `graphify-out/GRAPH_REPORT.md` (ignore list in `.graphifyignore`) |
