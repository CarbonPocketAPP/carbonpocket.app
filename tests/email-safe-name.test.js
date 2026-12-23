import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emailSafeName } from '../api/name.js';

test('names in emails cannot become links or addresses', () => {
  for (const hostile of ['evil.com', 'Win at https://evil.com/x', 'www.evil.co.uk', 'me@evil.com', 'http:\\\\evil.com']) {
    assert.doesNotMatch(emailSafeName(hostile), /[/\\@:]|\.\S/, hostile);
  }
  assert.equal(emailSafeName('Ana Souza Jr.'), 'Ana Souza Jr.');
  assert.equal(emailSafeName('J.R. Silva'), 'J. R. Silva');
  assert.equal(emailSafeName('Zoë 李 2000'), 'Zoë 李 2000');
  assert.equal(emailSafeName('Anonymous'), '');
  assert.equal(emailSafeName(null), '');
});
