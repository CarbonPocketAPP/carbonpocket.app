import Stripe from 'stripe';
import { eq } from 'drizzle-orm';
import { db } from '../lib/db.js';
import { attestations, contributorPayments, contributorProfiles } from '../lib/schema.js';
import { findPurchase } from './manage-purchase.js';

const responseMessage = 'Your request has been received.';
const CODE_RE = /^CP-\d{4}-[A-HJ-NP-Z2-9]{8}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default async function handler(req, res) {
  const base = String(process.env.SITE_URL || '').replace(/\/$/, '');
  res.setHeader('Access-Control-Allow-Origin', base);
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ message: responseMessage });
  }

  const origin = req.headers.origin;
  if (origin && origin !== base) {
    return res.status(403).json({ message: responseMessage });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ message: responseMessage });
    }
  }

  const code = typeof body?.code === 'string' ? body.code.trim() : '';
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!CODE_RE.test(code) || email.length > 254 || !EMAIL_RE.test(email)) {
    return res.status(200).json({ message: responseMessage });
  }

  try {
    const [contribution] = await db
      .select({
        paymentReference: attestations.paymentReference,
        contributorId: attestations.contributorId,
      })
      .from(attestations)
      .where(eq(attestations.code, code))
      .limit(1);
    if (!contribution?.paymentReference) {
      return res.status(200).json({ message: responseMessage });
    }

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    // Works for a first purchase and for a subscription renewal.
    const purchase = await findPurchase(stripe, contribution.paymentReference);
    if (!purchase?.settled || purchase.email !== email) {
      return res.status(200).json({ message: responseMessage });
    }

    const optedOut = { opt_out: 'true', exibir_nome: 'false' };
    if (contribution.paymentReference.startsWith('cs_')) {
      await stripe.checkout.sessions.update(contribution.paymentReference, {
        metadata: { ...purchase.metadata, ...optedOut },
      });
    }
    if (purchase.subscriptionId) {
      const subscription = await stripe.subscriptions.retrieve(purchase.subscriptionId);
      await stripe.subscriptions.update(purchase.subscriptionId, {
        metadata: { ...subscription.metadata, ...optedOut },
      });
    }

    // A renewal's profile is linked to its payment, not to its receipt code.
    const [payment] = contribution.contributorId ? [] : await db
      .select({ contributorId: contributorPayments.contributorId })
      .from(contributorPayments)
      .where(eq(contributorPayments.stripeReference, contribution.paymentReference))
      .limit(1);
    const contributorId = contribution.contributorId || payment?.contributorId;
    if (contributorId) {
      await db
        .update(contributorProfiles)
        .set({
          consentToPublish: false,
          updatedAt: new Date(),
        })
        .where(eq(contributorProfiles.id, contributorId));
    }
  } catch (error) {
    console.error('ERRO_STRIPE_EXCLUSAO_NOME', error?.type, error?.code);
    return res.status(503).json({ message: 'Unable to process request. Please try again later.' });
  }

  return res.status(200).json({ message: responseMessage });
}
