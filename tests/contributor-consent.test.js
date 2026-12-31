import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recordContributorPayment } from '../lib/contributor-ledger.js';
import { contributorProfiles } from '../lib/schema.js';

process.env.CONTRIBUTOR_IDENTITY_SECRET = 'test-secret-test-secret-test-secret';

// Keeps what would be written over a profile that already exists.
function fakeDatabase() {
  const seen = {};
  const tx = {
    insert: (table) => ({
      values: () => {
        const rows = { returning: async () => [{ id: 'id-1' }] };
        return {
          onConflictDoNothing: () => rows,
          onConflictDoUpdate: ({ set }) => {
            assert.equal(table, contributorProfiles);
            seen.set = set;
            return rows;
          },
        };
      },
    }),
    update: () => ({ set: () => ({ where: async () => {} }) }),
  };
  return { seen, transaction: (run) => run(tx) };
}

const payment = {
  stripeReference: 'in_1', kg: 100, country: 'BR', planType: 'mensal', paymentType: 'invoice',
  occurredAt: new Date(), email: 'a@b.co', name: 'Ana', consent: true,
};

test('a renewal never puts back a name that was taken off the public page', async () => {
  const db = fakeDatabase();
  await recordContributorPayment(db, payment);
  assert.equal('consentToPublish' in db.seen.set, false);
});

test('ticking the box again on a new purchase does', async () => {
  const db = fakeDatabase();
  await recordContributorPayment(db, { ...payment, freshConsent: true });
  assert.equal(db.seen.set.consentToPublish, true);
});
