// Cloudflare Worker `carbonpocket-verify`: email verification for the Carbon
// Pocket app.
//
// Only the app API may start a verification or read its result. It proves
// that with the X-Verify-Secret header (VERIFY_API_SECRET in this Worker, the
// same value as VERIFY_WORKER_SECRET in the app API on Vercel). Each request
// carries `ref`, a random id the API keeps for the one device that asked, so a
// clicked link verifies that device only, never the email in general.
//
// Public routes:
//   POST /            { token }  the link click, called by carbonpocket.app/verify
// API-only routes (X-Verify-Secret):
//   POST /signup      { email, name, ref }  send the verification email
//   GET  /confirmation?ref=...              has the link for this ref been clicked?
//
// Bindings: KV VERIFY_TOKENS; secrets BREVO_API_KEY and VERIFY_API_SECRET.
// The old /add-test-token and /check-status routes are gone on purpose.

const ALLOWED_ORIGINS = new Set([
  'https://carbonpocket.app',
  'https://www.carbonpocket.app',
]);
const DAY_SECONDS = 24 * 60 * 60;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const REF_RE = /^[a-f0-9]{64}$/;
const TOKEN_RE = /^[a-f0-9]{64}$/;
// Sends per email address per hour. The API also limits each device.
const MAX_SENDS_PER_EMAIL_PER_HOUR = 3;
// The page the site build publishes; /verify.html at the root does not exist.
const VERIFY_PAGE = 'https://carbonpocket.app/verify/verify.html';
const BREVO_TEMPLATE_ID = 3;

function baseHeaders(request) {
  const headers = {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    Vary: 'Origin',
  };
  const origin = request.headers.get('Origin');
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type';
  }
  return headers;
}

function json(request, body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: baseHeaders(request) });
}

function constantTimeEqual(a, b) {
  const encoder = new TextEncoder();
  const left = encoder.encode(String(a));
  const right = encoder.encode(String(b));
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i += 1) diff |= left[i] ^ right[i];
  return diff === 0;
}

function isApiCaller(request, env) {
  const secret = env.VERIFY_API_SECRET;
  const supplied = request.headers.get('X-Verify-Secret') || '';
  return typeof secret === 'string' && secret.length >= 32 && constantTimeEqual(supplied, secret);
}

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

function randomHex(bytes) {
  const buffer = new Uint8Array(bytes);
  crypto.getRandomValues(buffer);
  return Array.from(buffer, (b) => b.toString(16).padStart(2, '0')).join('');
}

function normalizeEmail(value) {
  return String(value ?? '').trim().toLowerCase();
}

// The name goes into the email body, so keep letters, spaces, apostrophes and
// hyphens only: no digits, dots or markup that could become a phishing link.
function cleanName(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .replace(/[^\p{L}\p{M} '-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40);
}

async function readJson(request) {
  try {
    const body = await request.json();
    return body && typeof body === 'object' && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}

async function underSendLimit(env, email) {
  const key = `rl:signup:${await sha256Hex(email)}:${Math.floor(Date.now() / 3600000)}`;
  const count = Number(await env.VERIFY_TOKENS.get(key)) || 0;
  if (count >= MAX_SENDS_PER_EMAIL_PER_HOUR) return false;
  await env.VERIFY_TOKENS.put(key, String(count + 1), { expirationTtl: 2 * 3600 });
  return true;
}

async function handleSignup(request, env) {
  if (!isApiCaller(request, env)) return json(request, { success: false }, 401);

  const body = await readJson(request);
  const email = normalizeEmail(body?.email);
  const ref = typeof body?.ref === 'string' ? body.ref : '';
  if (email.length > 254 || !EMAIL_RE.test(email) || !REF_RE.test(ref)) {
    return json(request, { success: false, message: 'Invalid request.' }, 400);
  }
  if (!(await underSendLimit(env, email))) {
    return json(request, { success: false, message: 'Too many emails. Try again later.' }, 429);
  }

  const token = randomHex(32);
  await env.VERIFY_TOKENS.put(
    `token:${token}`,
    JSON.stringify({ email, ref, expires_at: Date.now() + DAY_SECONDS * 1000 }),
    { expirationTtl: DAY_SECONDS },
  );

  const name = cleanName(body?.name);
  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'api-key': env.BREVO_API_KEY },
    body: JSON.stringify({
      templateId: BREVO_TEMPLATE_ID,
      sender: { name: 'CarbonPocket', email: 'noreply@carbonpocket.app' },
      to: [{ email, ...(name ? { name } : {}) }],
      params: {
        USER_NAME: name || 'there',
        VERIFY_LINK: `${VERIFY_PAGE}?token=${token}`,
      },
      tags: ['email-verification'],
    }),
  });
  if (!response.ok) {
    await env.VERIFY_TOKENS.delete(`token:${token}`);
    console.error('BREVO_SEND_FAILED', response.status);
    return json(request, { success: false, message: 'Failed to send verification email.' }, 502);
  }
  return json(request, { success: true });
}

async function handleConfirmation(request, env, url) {
  if (!isApiCaller(request, env)) return json(request, { success: false }, 401);
  const ref = url.searchParams.get('ref') || '';
  if (!REF_RE.test(ref)) return json(request, { success: false }, 400);

  const record = await env.VERIFY_TOKENS.get(`confirmed:${ref}`);
  if (!record) return json(request, { success: true, confirmed: false });
  const data = JSON.parse(record);
  return json(request, {
    success: true,
    confirmed: true,
    email: data.email,
    verified_at: data.verified_at,
  });
}

async function handleClick(request, env) {
  const body = await readJson(request);
  const token = typeof body?.token === 'string' ? body.token.trim() : '';
  if (!TOKEN_RE.test(token)) {
    return json(request, {
      success: false,
      title: 'Invalid Token',
      message: 'This verification link is invalid. Please request a new one in the app.',
    }, 400);
  }

  const key = `token:${token}`;
  const record = await env.VERIFY_TOKENS.get(key);
  if (!record) {
    return json(request, {
      success: false,
      title: 'Invalid Token',
      message: 'This verification link is invalid or was already used. Please request a new one in the app.',
    }, 400);
  }

  const data = JSON.parse(record);
  // One use only: the link cannot be replayed.
  await env.VERIFY_TOKENS.delete(key);
  if (Date.now() > data.expires_at) {
    return json(request, {
      success: false,
      title: 'Expired Link',
      message: 'This verification link has expired. Please request a new one in the app.',
    }, 400);
  }

  await env.VERIFY_TOKENS.put(
    `confirmed:${data.ref}`,
    JSON.stringify({ email: data.email, verified_at: Date.now() }),
    { expirationTtl: DAY_SECONDS },
  );
  return json(request, { success: true });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: baseHeaders(request) });
    }

    try {
      if (url.pathname === '/signup' && request.method === 'POST') {
        return await handleSignup(request, env);
      }
      if (url.pathname === '/confirmation' && request.method === 'GET') {
        return await handleConfirmation(request, env, url);
      }
      if (url.pathname === '/check-status') {
        // Older app builds asked here whether an email was verified. That
        // answer let anyone test any address, so it is gone.
        return json(request, {
          success: false,
          verified: false,
          message: 'Please update the Carbon Pocket app.',
        }, 410);
      }
      if (url.pathname === '/' && request.method === 'POST') {
        return await handleClick(request, env);
      }
      return json(request, { success: false, message: 'Not found' }, 404);
    } catch (error) {
      console.error('VERIFY_WORKER_ERROR', error?.name);
      return json(request, {
        success: false,
        title: 'Server Error',
        message: 'Something went wrong. Please try again later.',
      }, 500);
    }
  },
};
