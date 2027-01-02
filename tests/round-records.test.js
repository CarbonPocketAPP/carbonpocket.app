import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.DATABASE_URL ||= 'postgresql://u:p@localhost:5432/x';
const { paidKg } = await import('../lib/contributions.js');
const { stripeSaleState } = await import('../lib/round-records.js');

test('an annual plan is recorded as 12 months, everything else as charged', () => {
  assert.equal(paidKg('260', 'anual'), 3120);
  assert.equal(paidKg('260', 'mensal'), 260);
  assert.equal(paidKg('260', 'unico'), 260);
  assert.equal(paidKg('260', undefined), 260);
  assert.equal(paidKg('', 'anual'), null);
});

const stripeWith = ({ session, invoice }) => ({
  checkout: { sessions: { retrieve: async () => session } },
  invoices: { retrieve: async () => invoice },
});

test('refunds are found on one-time, first subscription and renewal payments', async () => {
  const refunded = { refunded: true, amount_refunded: 1100 };
  const cases = [
    ['cs_1', { session: { payment_intent: { latest_charge: refunded } } }],
    ['cs_2', { session: { payment_intent: null, invoice: { charge: refunded } } }],
    ['in_1', { invoice: { charge: refunded } }],
  ];
  for (const [reference, data] of cases) {
    assert.equal((await stripeSaleState(stripeWith(data), reference)).refunded, true);
  }
});

test('a partial refund or dispute still counts but is listed for review', async () => {
  const state = (charge) => stripeSaleState(stripeWith({ invoice: { charge } }), 'in_1');
  assert.deepEqual(await state({ refunded: false, amount_refunded: 0 }), { refunded: false, review: null, credit: 'redd' });
  assert.equal((await state({ refunded: false, amount_refunded: 5 })).review, 'reembolso parcial');
  assert.equal((await state({ refunded: false, amount_refunded: 0, disputed: true })).review, 'contestado');
});

test('a sale that cannot be checked stops the round', async () => {
  await assert.rejects(stripeSaleState(stripeWith({ invoice: { charge: null, amount_paid: 1100 } }), 'in_1'));
  await assert.rejects(stripeSaleState(stripeWith({}), 'pi_1'));
  await assert.rejects(stripeSaleState(stripeWith({}), null));
  assert.equal((await stripeSaleState(stripeWith({ session: { amount_total: 0 } }), 'cs_1')).refunded, false);
});
