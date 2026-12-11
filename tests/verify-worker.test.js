import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../workers/verify/worker.js';

const SECRET = 'a'.repeat(40);
const REF = 'b'.repeat(64);
const API = { 'X-Verify-Secret': SECRET, 'Content-Type': 'application/json' };

function setup() {
  const store = new Map();
  const kv = {
    get: async (key) => (store.has(key) ? store.get(key) : null),
    put: async (key, value) => { store.set(key, value); },
    delete: async (key) => { store.delete(key); },
  };
  const sent = [];
  const env = { VERIFY_TOKENS: kv, BREVO_API_KEY: 'test-brevo-key', VERIFY_API_SECRET: SECRET };
  const call = (path, init = {}) => worker.fetch(new Request(`https://worker.test${path}`, init), env);
  return { sent, call };
}

test('the verification Worker binds links to the API caller and the device ref', async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  const { sent, call } = setup();
  globalThis.fetch = async (_url, opts) => {
    sent.push(JSON.parse(opts.body));
    return new Response('{"messageId":"1"}', { status: 201 });
  };

  // The old open routes are gone.
  assert.equal((await call('/add-test-token', { method: 'POST', body: '{"token":"t","email":"v@x.com"}' })).status, 404);
  assert.equal((await call('/check-status?email=v@x.com')).status, 410);

  // Only the API (shared secret) may send email.
  const anonymous = await call('/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'v@x.com', ref: REF }),
  });
  assert.equal(anonymous.status, 401);
  assert.equal(sent.length, 0);

  const signup = await call('/signup', {
    method: 'POST',
    headers: API,
    body: JSON.stringify({ email: 'V@X.com ', name: 'Ana <a href=x>http://evil.com</a> 123', ref: REF }),
  });
  assert.equal(signup.status, 200);
  const message = sent.at(-1);
  assert.deepEqual(message.to.map((entry) => entry.email), ['v@x.com']);
  assert.ok(!/[<>:/0-9.]/.test(message.params.USER_NAME), 'name carries no markup, links or digits');
  assert.match(message.params.VERIFY_LINK, /^https:\/\/carbonpocket\.app\/verify\/verify\.html\?token=[a-f0-9]{64}$/);
  const token = message.params.VERIFY_LINK.split('token=')[1];

  const pending = await call(`/confirmation?ref=${REF}`, { headers: API });
  assert.deepEqual(await pending.json(), { success: true, confirmed: false });
  assert.equal((await call(`/confirmation?ref=${REF}`)).status, 401, 'confirmation is API-only');

  // The click from the website, then a replay of the same link.
  const click = await call('/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://carbonpocket.app' },
    body: JSON.stringify({ token }),
  });
  assert.equal(click.status, 200);
  assert.equal(click.headers.get('access-control-allow-origin'), 'https://carbonpocket.app');
  const replay = await call('/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  });
  assert.equal(replay.status, 400, 'a link works once');

  const confirmed = await (await call(`/confirmation?ref=${REF}`, { headers: API })).json();
  assert.equal(confirmed.confirmed, true);
  assert.equal(confirmed.email, 'v@x.com');

  // At most 3 emails per address per hour.
  for (let i = 0; i < 2; i += 1) {
    const again = await call('/signup', { method: 'POST', headers: API, body: JSON.stringify({ email: 'v@x.com', ref: REF }) });
    assert.equal(again.status, 200);
  }
  const limited = await call('/signup', { method: 'POST', headers: API, body: JSON.stringify({ email: 'v@x.com', ref: REF }) });
  assert.equal(limited.status, 429);

  // Other websites get no CORS permission.
  const preflight = await call('/', { method: 'OPTIONS', headers: { Origin: 'https://evil.example' } });
  assert.equal(preflight.headers.get('access-control-allow-origin'), null);
});
