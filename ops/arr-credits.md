# Putting ARR credits on sale

ARR (afforestation, reforestation and revegetation) credits are prepared on the
website but hidden. Supplier: BR Carbon. They follow the REDD+ plans and prices
until the owner sets final prices.

Two switches, both off: `ARR_ENABLED` in `carbonpocket-calculator/index.html`
shows the choice, and `ARR_SALES=true` on Vercel makes `api/checkout.js` accept it.

Before turning them on:

1. Owner confirms the certification standard, the project and the prices.
2. Create three ARR prices in Stripe (one-time, monthly, annual; per kg in BRL) and set
   `STRIPE_PRICE_ARR_UNICO`, `STRIPE_PRICE_ARR_MENSAL` and `STRIPE_PRICE_ARR_ANUAL`.
   If they differ from REDD+, change the price shown in `index.html` (`PRECOS`, `PRECO_BR_AVULSO_POR_KG`).
3. Add the project and standard to `checkout_buying_arr` (12 languages), `sucesso.html`
   and the receipt email. Put the changed email template in Brevo (`receipt-email.md`).
4. Update the service terms (`compensation-service/`): section 3.2 names only REDD+ credits.
5. Decide how ARR credits are retired. `scripts/close-round.js` leaves ARR sales out
   and shows their kg.

The app has its own list: `ops/checklists/arr-credits.md` in the app repo.
