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

## Runbooks

- `ops/contributor-ledger.md`: how public contributors are grouped, and the historical import
- `ops/retirement-round.md`: closing and publishing a retirement round
- `ops/receipt-email.md`: receipt emails, the Brevo template and how to test a send
