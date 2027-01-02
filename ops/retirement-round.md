# Closing a retirement round

`node scripts/close-round.js AAAA-MM --preview` shows how many kg and tonnes the
next retirement must cover and writes nothing. Without `--preview` it creates
the round and assigns every sale to it. It counts:

- website sales waiting in `attestations` (an annual plan is stored as the 12
  months paid);
- website one-time sales that are only in `contributor_payments`, for which it
  writes the missing record;
- confirmed app purchases, read from `offset_purchase` in the app's database.

ARR sales are left out and shown as `arrForaDaSoma`: these rounds retire REDD+
credits (see `arr-credits.md`).

Each website sale is checked in Stripe first: a full refund is left out and marked
with `reversed_at`; a partial refund or dispute is counted and listed for a manual
check. Entries whose payment reference starts with `test:` never count.

It needs `DATABASE_URL_UNPOOLED`, `STRIPE_SECRET_KEY` (live) and, to create a round,
the `COMPENSATION_*` project details. After the credits are retired, record the
registry data with `scripts/publish-round.js`.
