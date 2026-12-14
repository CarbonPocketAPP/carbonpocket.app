import { timingSafeEqual } from 'node:crypto';
import { sendGiftNotification } from '../lib/receipt-email.js';
import { sanitizeName } from './name.js';

// Called only by the mobile app's API server (artifacts/api-server in the
// APP - CÓDIGO repo), right after its RevenueCat webhook funds a gift
// purchase. Auth mirrors that webhook's own bearer-token check
// (REVENUECAT_WEBHOOK_AUTH there, APP_GIFT_NOTIFY_AUTH here - same value
// on both sides).
function isAuthorized(req) {
  const expected = process.env.APP_GIFT_NOTIFY_AUTH;
  if (typeof expected !== 'string' || expected.length === 0) return false;
  const header = req.headers.authorization || '';
  const supplied = header.startsWith('Bearer ') ? header.slice(7) : '';
  const expectedBytes = Buffer.from(expected);
  const suppliedBytes = Buffer.from(supplied);
  return suppliedBytes.length === expectedBytes.length &&
    timingSafeEqual(suppliedBytes, expectedBytes);
}

export default async function handler(req, res) {
  res.setHeader('Allow', 'POST, OPTIONS');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'method_not_allowed' });
  }
  if (!isAuthorized(req)) {
    return res.status(401).json({ ok: false, error: 'unauthorized' });
  }

  const body = req.body || {};
  const recipientEmail = typeof body.recipientEmail === 'string' ? body.recipientEmail.trim() : '';
  const recipientName = sanitizeName(body.recipientName);
  const giverName = typeof body.giverName === 'string' ? sanitizeName(body.giverName) : null;
  const offsetKg = Number(body.offsetKg);

  const result = await sendGiftNotification({ recipientEmail, recipientName, giverName, offsetKg });
  if (!result.sent) {
    const clientError = result.reason === 'invalid_email' || result.reason === 'invalid_offset_volume';
    return res.status(clientError ? 400 : 502).json({ ok: false, error: result.reason });
  }
  return res.status(200).json({ ok: true });
}
