import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maskEmail } from '../lib/mask-email.js';

test('receipt email is masked to the first letter and the domain', () => {
  assert.equal(maskEmail('joana.silva@gmail.com'), 'j***@gmail.com');
  assert.equal(maskEmail('  A@example.org '), 'A***@example.org');
  assert.equal(maskEmail('weird@name@host.com'), 'w***@host.com');
});

test('missing or malformed addresses give null', () => {
  for (const value of [null, undefined, '', 'no-at-sign', '@host.com', 'name@', 42]) {
    assert.equal(maskEmail(value), null);
  }
});
