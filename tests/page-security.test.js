import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// GitHub Pages ignores _headers, so each page carries its own policy.
const pages = [
  'index.html',
  'carbonpocket-calculator/index.html',
  'carbonpocket-calculator/ledger.html',
  'carbonpocket-calculator/sucesso.html',
  'carbonpocket-calculator/contributors/index.html',
  'curiosity/index.html',
  'privacy/privacy.html',
  'delete-account/delete-account.html',
  'refunds/index.html',
  'compensation-service/index.html',
  'compensation-service/en/index.html',
  'verify/verify.html',
];

test('every page has a Content-Security-Policy', async () => {
  for (const page of pages) {
    const html = await readFile(new URL(`../${page}`, import.meta.url), 'utf8');
    assert.match(html, /<meta http-equiv="Content-Security-Policy" content="default-src 'self';/, page);
    assert.match(html, /object-src 'none'; base-uri 'self'; form-action 'self'/, page);
  }
});

test('opening the verification link confirms nothing without a tap', async () => {
  const html = await readFile(new URL('../verify/verify.html', import.meta.url), 'utf8');
  assert.equal(html.match(/verifyToken\(\)/g).length, 2);
  assert.match(html, /confirmButton\.addEventListener\('click', function\(\) \{[^}]*verifyToken\(\);/);
});
