import { and, eq, inArray, isNull, like, sql } from 'drizzle-orm';
import { generateCode } from './contributions.js';
import { creditType } from './stripe-metadata.js';
import { attestations, contributorPayments, retirementBatches } from './schema.js';

// The app keeps its own purchases in this database, on the same Neon server.
export const APP_DB_NAME = 'carbonpocket_app';

// Asks Stripe whether a website sale was refunded. A sale that cannot be
// checked stops the round instead of being guessed. Also says which credit type
// was sold, from the metadata saved at checkout.
export async function stripeSaleState(stripe, reference) {
  let charge;
  let amount;
  let metadata;
  if (reference?.startsWith('in_')) {
    const invoice = await stripe.invoices.retrieve(reference, { expand: ['charge'] });
    charge = invoice.charge;
    amount = invoice.amount_paid;
    metadata = (invoice.subscription_details ?? invoice.parent?.subscription_details)?.metadata;
  } else if (reference?.startsWith('cs_')) {
    const session = await stripe.checkout.sessions.retrieve(reference, {
      expand: ['payment_intent.latest_charge', 'invoice.charge'],
    });
    charge = session.payment_intent?.latest_charge ?? session.invoice?.charge;
    amount = session.amount_total;
    metadata = session.metadata;
  } else {
    throw new Error(`Referência de pagamento desconhecida: ${reference}`);
  }
  const credit = creditType(metadata);
  if (!charge) {
    if (amount === 0) return { refunded: false, review: null, credit };
    throw new Error(`Não foi possível conferir o pagamento ${reference} na Stripe.`);
  }
  if (charge.refunded) return { refunded: true, review: null, credit };
  const review = charge.disputed ? 'contestado' : charge.amount_refunded > 0 ? 'reembolso parcial' : null;
  return { refunded: false, review, credit };
}

// Everything the next REDD+ retirement must cover. ARR sales are only listed
// (`arr`): they need a retirement of ARR credits.
// It counts:
// - website sales waiting for a round (`pending`);
// - website one-time sales whose record was never written (`missing`);
// - app purchases, read from the app's own records (`app`).
// Entries made by hand for tests (`test:...`) never count.
export async function collectRound({ db, appDb, stripe }) {
  const pending = await db
    .select({
      id: attestations.id,
      code: attestations.code,
      reference: attestations.paymentReference,
      kg: attestations.kg,
    })
    .from(attestations)
    .where(and(
      eq(attestations.status, 'pending_batch'),
      isNull(attestations.batchId),
      isNull(attestations.reversedAt),
      sql`coalesce(${attestations.paymentReference}, '') not like 'test:%'`,
    ));

  const missing = await db
    .select({ reference: contributorPayments.stripeReference, kg: contributorPayments.kg })
    .from(contributorPayments)
    .leftJoin(attestations, eq(attestations.paymentReference, contributorPayments.stripeReference))
    .where(and(
      eq(contributorPayments.origin, 'site'),
      like(contributorPayments.stripeReference, 'cs\\_%'),
      isNull(attestations.id),
    ));

  const { rows: purchases } = await appDb.execute(sql`
    select transaction_id, product_id, offset_kg from offset_purchase
    where status = 'confirmed' order by purchased_at`);
  const recorded = new Set((await db
    .select({ reference: attestations.paymentReference })
    .from(attestations)
    .where(like(attestations.paymentReference, 'app:%'))).map((row) => row.reference));
  const unrecordedApp = purchases
    .map((row) => ({
      reference: `app:${row.transaction_id}`,
      kg: Number(row.offset_kg),
      isArr: String(row.product_id).startsWith('carbonpocket.arr.'),
    }))
    .filter((row) => !recorded.has(row.reference));
  const app = unrecordedApp.filter((row) => !row.isArr);

  const round = { pending: [], missing: [], app, arr: unrecordedApp.filter((row) => row.isArr), refunded: [], review: [] };
  for (const list of ['pending', 'missing']) {
    for (const sale of list === 'pending' ? pending : missing) {
      const state = await stripeSaleState(stripe, sale.reference);
      if (state.review) round.review.push({ ...sale, reason: state.review });
      (state.refunded ? round.refunded : state.credit === 'arr' ? round.arr : round[list]).push(sale);
    }
  }

  const counted = [...round.pending, ...round.missing, ...round.app];
  if (counted.some((sale) => !Number.isSafeInteger(sale.kg) || sale.kg <= 0)) {
    throw new Error('Há uma venda pendente sem kg válido.');
  }
  round.totalKg = counted.reduce((total, sale) => total + sale.kg, 0);
  round.totalTonnes = Math.ceil(round.totalKg / 1000);
  return round;
}

// Writes the collected round: all of it, or nothing.
export async function saveRound(db, { cycle, round, projectDetails }) {
  return db.transaction(async (tx) => {
    const sameRound = and(
      eq(retirementBatches.cycle, cycle),
      eq(retirementBatches.registry, 'verra'),
    );
    const findBatch = () => tx.select().from(retirementBatches).where(sameRound).for('update');

    let [batch] = await findBatch();
    if (!batch) {
      await tx
        .insert(retirementBatches)
        .values({
          cycle,
          registry: 'verra',
          totalTonnes: String(round.totalTonnes),
          status: 'planned',
          ...projectDetails(),
        })
        .onConflictDoNothing({
          target: [retirementBatches.cycle, retirementBatches.registry],
        });
      [batch] = await findBatch();
    }
    if (!batch) throw new Error('Não foi possível bloquear ou criar a rodada.');
    if (batch.status !== 'planned') {
      throw new Error('A rodada já foi aposentada ou publicada.');
    }

    const refundedIds = round.refunded.map((sale) => sale.id).filter(Boolean);
    if (refundedIds.length > 0) {
      await tx
        .update(attestations)
        .set({ reversedAt: new Date() })
        .where(inArray(attestations.id, refundedIds));
    }

    if (round.pending.length > 0) {
      const updated = await tx
        .update(attestations)
        .set({ batchId: batch.id, status: 'attributed' })
        .where(and(
          inArray(attestations.id, round.pending.map((sale) => sale.id)),
          isNull(attestations.batchId),
          isNull(attestations.reversedAt),
        ))
        .returning({ id: attestations.id });
      if (updated.length !== round.pending.length) {
        throw new Error('As vendas pendentes mudaram durante o fechamento. Rode de novo.');
      }
    }

    const unrecorded = [...round.missing, ...round.app];
    if (unrecorded.length > 0) {
      await tx.insert(attestations).values(unrecorded.map((sale) => ({
        code: generateCode(),
        paymentReference: sale.reference,
        kg: sale.kg,
        tonnesAttributed: String(sale.kg / 1000),
        batchId: batch.id,
        status: 'attributed',
      })));
    }

    // A planned round can be closed again to add later sales, so its total
    // always comes from everything assigned to it.
    const [{ kg }] = await tx
      .select({ kg: sql`sum(${attestations.kg})` })
      .from(attestations)
      .where(eq(attestations.batchId, batch.id));
    const totalKg = Number(kg);
    const totalTonnes = Math.ceil(totalKg / 1000);
    await tx
      .update(retirementBatches)
      .set({ totalTonnes: String(totalTonnes) })
      .where(eq(retirementBatches.id, batch.id));
    return { totalKg, totalTonnes };
  });
}
