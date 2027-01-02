# Contribution receipt emails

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

1. Apply `scripts/sql/add-receipt-email-columns.sql` to the production PostgreSQL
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
