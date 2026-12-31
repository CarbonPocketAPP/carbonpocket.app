import { timingSafeEqual } from 'node:crypto';
import { recordContributorPayment } from '../lib/contributor-ledger.js';
import { db } from '../lib/db.js';
import { clampKg, normalizeCountryCode } from '../lib/stripe-metadata.js';

// Called only by the mobile app's API server (artifacts/api-server in the
// APP - CÓDIGO repo), right after its RevenueCat webhook funds a purchase.
// Auth mirrors app-gift-notify.js's own bearer-token check
// (CONTRIBUTOR_LEDGER_AUTH here, same value on both sides) - never
// REVENUECAT_WEBHOOK_AUTH or APP_GIFT_NOTIFY_AUTH, which guard different calls.
function isAuthorized(req) {
  const expected = process.env.CONTRIBUTOR_LEDGER_AUTH;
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
  const transactionId = typeof body.transactionId === 'string' ? body.transactionId.trim() : '';
  const kg = clampKg(body.kg);
  const planType = body.planType === 'mensal' || body.planType === 'anual' ? body.planType : null;
  const paymentType = body.paymentType === 'invoice' ? 'invoice' : 'checkout';
  const occurredAtMs = Number(body.occurredAtMs);
  const coverageStartMs = body.coverageStartMs === null || body.coverageStartMs === undefined
    ? null : Number(body.coverageStartMs);
  const coverageEndMs = body.coverageEndMs === null || body.coverageEndMs === undefined
    ? null : Number(body.coverageEndMs);
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const consent = body.consent === true;
  const country = normalizeCountryCode(body.country);

  if (!transactionId || !kg || !Number.isFinite(occurredAtMs)) {
    return res.status(400).json({ ok: false, error: 'invalid_payload' });
  }

  try {
    const result = await recordContributorPayment(db, {
      stripeReference: transactionId,
      kg,
      country,
      planType,
      paymentType,
      origin: 'app',
      occurredAt: new Date(occurredAtMs),
      coverageStart: Number.isFinite(coverageStartMs) ? new Date(coverageStartMs) : null,
      coverageEnd: Number.isFinite(coverageEndMs) ? new Date(coverageEndMs) : null,
      email,
      name,
      consent,
      // The app marks renewals as 'invoice'.
      freshConsent: paymentType === 'checkout',
    });
    return res.status(200).json({ ok: true, created: result.created });
  } catch (error) {
    console.error('ERRO_APP_CONTRIBUTION', error?.name, error?.message);
    return res.status(400).json({ ok: false, error: 'invalid_contribution' });
  }
}
