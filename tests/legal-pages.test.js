import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PAGES, loadTexts, renderPage } from '../scripts/build-legal-pages.mjs';
import { REFUND_CONFIRMATION, customerEmail, ownerEmail } from '../lib/refund-email.js';

const LANGUAGES = ['ar', 'de', 'en', 'es', 'fr', 'it', 'ja', 'ko', 'pt', 'ru', 'sv', 'zh'];

// The same tree with every text replaced by its links, so translations can be compared.
function shape(value) {
  if (typeof value === 'string') return (value.match(/\{\w+\||info@carbonpocket\.app/g) || []).sort().join();
  if (Array.isArray(value)) return value.map(shape);
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, key === 'action' ? item : shape(item)]));
}

test('legal pages have the same content in all 12 languages', async () => {
  for (const { texts } of PAGES) {
    const all = await loadTexts(texts);
    assert.deepEqual(Object.keys(all).sort(), LANGUAGES);
    for (const lang of LANGUAGES) {
      assert.equal(JSON.stringify(shape(all[lang])), JSON.stringify(shape(all.en)), `${texts} ${lang}`);
    }
  }
});

test('legal pages were rebuilt after the last text change', async () => {
  for (const page of PAGES) {
    const html = await readFile(new URL(`../${page.file}`, import.meta.url), 'utf8');
    assert.equal(html, await renderPage(page), `${page.file}: run node scripts/build-legal-pages.mjs`);
  }
});

test('refund emails name the purchase in every language', () => {
  const requestedAt = new Date('2026-12-30T10:00:00Z');
  assert.deepEqual(Object.keys(REFUND_CONFIRMATION).sort(), LANGUAGES);
  for (const lang of LANGUAGES) {
    const { subject, htmlContent } = customerEmail({ code: 'CP-2026-ABCD2345', lang, requestedAt });
    assert.match(subject, /CP-2026-ABCD2345/);
    assert.match(htmlContent, /CP-2026-ABCD2345/);
    assert.match(htmlContent, /2026-12-30 10:00 UTC/);
  }
  assert.match(customerEmail({ code: 'X', lang: '__proto__', requestedAt }).subject, /^We received/);
});

test('the owner email escapes the customer address and links to Stripe', () => {
  const { htmlContent } = ownerEmail({
    code: 'CP-2026-ABCD2345',
    email: '<b>@x.co',
    requestedAt: new Date('2026-12-30T10:00:00Z'),
    purchase: { paidAt: Date.parse('2026-12-27T10:00:00Z') / 1000, amount: 5500, currency: 'brl', paymentId: 'pi_1', subscriptionId: 'sub_1' },
  });
  assert.doesNotMatch(htmlContent, /<b>/);
  assert.match(htmlContent, /55\.00 BRL/);
  assert.match(htmlContent, /3 days before/);
  assert.match(htmlContent, /payments\/pi_1/);
  assert.match(htmlContent, /subscriptions\/sub_1/);
});
