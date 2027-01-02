import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

process.env.DATABASE_URL ||= 'postgresql://u:p@localhost:5432/x';
const { default: checkout } = await import('../api/checkout.js');
const { collectRound, stripeSaleState } = await import('../lib/round-records.js');
const page = (path) => readFile(new URL(`../carbonpocket-calculator/${path}`, import.meta.url), 'utf8');

test('ARR is hidden on the page and refused by the checkout API', async () => {
  assert.match(await page('index.html'), /const ARR_ENABLED = false;/);
  const res = {
    setHeader() {},
    status(code) { this.code = code; return this; },
    json(body) { this.body = body; return this; },
  };
  await checkout({
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: { categoria: 'unico', emissaoKg: 100, credito: 'arr' },
  }, res);
  assert.equal(res.code, 400);
  assert.equal(res.body.erro, 'Credit type not available');
});

test('ARR texts exist in all 12 languages', async () => {
  const translations = vm.runInNewContext(`${await page('translations.js')}; translations`);
  assert.equal(Object.keys(translations).length, 12);
  for (const [lang, texts] of Object.entries(translations)) {
    assert.ok(texts.checkout_credit_redd && texts.checkout_credit_arr, lang);
    assert.match(texts.checkout_buying_arr, /\[KG\]/, lang);
  }
});

const paid = { refunded: false, amount_refunded: 0 };
const sales = {
  cs_redd: { payment_intent: { latest_charge: paid }, metadata: {} },
  cs_arr: { payment_intent: { latest_charge: paid }, metadata: { credito: 'arr' } },
};
const stripe = {
  checkout: { sessions: { retrieve: async (id) => sales[id] } },
  invoices: { retrieve: async () => ({ charge: paid, subscription_details: { metadata: { credito: 'arr' } } }) },
};

test('renewals keep the credit type of their subscription', async () => {
  assert.equal((await stripeSaleState(stripe, 'in_1')).credit, 'arr');
  assert.equal((await stripeSaleState(stripe, 'cs_redd')).credit, 'redd');
});

test('a REDD+ retirement round leaves ARR sales out', async () => {
  const results = [
    [{ id: 1, reference: 'cs_redd', kg: 300 }, { id: 2, reference: 'cs_arr', kg: 500 }],
    [],
    [],
  ];
  const query = () => {
    const rows = results.shift();
    const chain = { from: () => chain, leftJoin: () => chain, where: async () => rows };
    return chain;
  };
  const appDb = { execute: async () => ({ rows: [
    { transaction_id: 'a', product_id: 'carbonpocket.offset.once.100kg', offset_kg: 100 },
    { transaction_id: 'b', product_id: 'carbonpocket.arr.once.200kg', offset_kg: 200 },
  ] }) };
  const round = await collectRound({ db: { select: query }, appDb, stripe });
  assert.equal(round.totalKg, 400);
  assert.deepEqual(round.arr.map((sale) => sale.kg).sort(), [200, 500]);
});
