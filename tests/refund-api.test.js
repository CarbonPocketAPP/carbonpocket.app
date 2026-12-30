import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.DATABASE_URL ||= 'postgresql://u:p@localhost:5432/x';
const { findPurchase } = await import('../api/manage-purchase.js');
const { portalLoginUrl } = await import('../lib/stripe-portal.js');

test('a first purchase is read from the checkout session and a renewal from the invoice', async () => {
  const stripe = {
    checkout: { sessions: { retrieve: async (id) => ({ id, payment_status: 'paid', amount_total: 1100, currency: 'brl', created: 1, customer_details: { email: ' A@B.co ' }, payment_intent: 'pi_1', metadata: {} }) } },
    invoices: { retrieve: async (id) => ({ id, status: 'paid', amount_paid: 1100, currency: 'brl', created: 1, customer_email: 'a@b.co', subscription: 'sub_1' }) },
  };
  const first = await findPurchase(stripe, 'cs_live_1');
  assert.deepEqual([first.email, first.paid, first.paymentId, first.subscriptionId], ['a@b.co', true, 'pi_1', null]);
  const renewal = await findPurchase(stripe, 'in_1');
  assert.deepEqual([renewal.email, renewal.paid, renewal.invoiceId, renewal.subscriptionId], ['a@b.co', true, 'in_1', 'sub_1']);
  assert.equal(await findPurchase(stripe, 'app_1'), null);
});

test('the portal link is reused, and created only when none allows cancelling', async () => {
  let created = 0;
  const make = (data) => ({ billingPortal: { configurations: {
    list: async () => ({ data }),
    create: async (params) => { created += 1; assert.equal(params.features.subscription_cancel.enabled, true); return { login_page: { url: 'https://billing.stripe.com/p/login/new' } }; },
  } } });
  const ready = { login_page: { enabled: true, url: 'https://billing.stripe.com/p/login/old' }, features: { subscription_cancel: { enabled: true } } };
  assert.equal(await portalLoginUrl(make([ready]), 'https://carbonpocket.app'), ready.login_page.url);
  assert.equal(created, 0);
  await portalLoginUrl(make([{ ...ready, features: { subscription_cancel: { enabled: false } } }]), 'https://carbonpocket.app');
  assert.equal(created, 1);
});
