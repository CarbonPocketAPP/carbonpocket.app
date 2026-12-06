# Worker `carbonpocket-verify` (app email verification)

Source of the Cloudflare Worker at `https://carbonpocket-verify.bold-firefly-b719.workers.dev`.
It used to live only in the Cloudflare dashboard; keep this file and the deployed code the same.

Only the app API (`artifacts/api-server` in the app repo) talks to it, with a shared secret.
The API stores a random `ref` on the device that asked, so a clicked link verifies that
device only. The website's `verify/verify.html` page posts the clicked token to `POST /`.

## Bindings

| Name | Kind | Value |
| --- | --- | --- |
| `VERIFY_TOKENS` | KV namespace | the existing one (links and click results live 24 hours) |
| `BREVO_API_KEY` | Secret | Brevo API key (already set) |
| `VERIFY_API_SECRET` | Secret | Random 32+ characters. The same value goes in the app API's Vercel variable `VERIFY_WORKER_SECRET` |

`VERIFIED_EMAILS` is no longer used. Its binding can stay until nothing depends on it.

## Deploy

1. Cloudflare dashboard > Workers & Pages > `carbonpocket-verify` > Settings > Variables and Secrets:
   add the secret `VERIFY_API_SECRET`.
2. Add the same value as `VERIFY_WORKER_SECRET` in the Vercel project `carbon-pocket-app-android`.
3. Edit code: replace everything with `worker.js` from this folder, then Deploy.
4. Merge the app API change and redeploy it, so the API starts sending the secret.

Between steps 3 and 4 nobody can verify an email: old API code calls routes that no longer exist.

## Test

`npm test` runs `tests/verify-worker.test.js` against this file with an in-memory KV and a fake Brevo.
