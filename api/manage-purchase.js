import Stripe from 'stripe';
import { eq } from 'drizzle-orm';
import { db } from '../lib/db.js';
import { attestations } from '../lib/schema.js';
import { postBrevo } from '../lib/receipt-email.js';
import { customerEmail, ownerEmail, SUPPORT_EMAIL } from '../lib/refund-email.js';
import { portalLoginUrl, REFUNDS_PAGE } from '../lib/stripe-portal.js';

// GET sends a subscriber to Stripe to cancel. POST asks for a refund.
// One file for both: Vercel's Hobby plan allows 12 functions and this is the 12th.

const CODE_RE = /^CP-\d{4}-[A-HJ-NP-Z2-9]{8}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// The same answer whether or not the purchase exists, so nobody can test codes.
const received = { received: true };

const idOf = (value) => (typeof value === 'string' ? value : value?.id) || null;
const lower = (value) => String(value ?? '').trim().toLowerCase();

// A first purchase is stored by checkout session, a renewal by invoice.
export async function findPurchase(stripe, reference) {
  if (reference.startsWith('in_')) {
    const invoice = await stripe.invoices.retrieve(reference);
    return {
      email: lower(invoice.customer_email),
      paid: invoice.status === 'paid',
      settled: invoice.status === 'paid',
      metadata: invoice.metadata,
      requestedAt: invoice.metadata?.refund_requested_at,
      amount: invoice.amount_paid,
      currency: invoice.currency,
      paidAt: invoice.status_transitions?.paid_at || invoice.created,
      invoiceId: invoice.id,
      paymentId: null,
      subscriptionId: idOf(invoice.subscription) ||
        idOf(invoice.parent?.subscription_details?.subscription),
      mark: (at) => stripe.invoices.update(invoice.id, { metadata: { refund_requested_at: at } }),
    };
  }
  if (!reference.startsWith('cs_')) return null;
  const session = await stripe.checkout.sessions.retrieve(reference);
  return {
    email: lower(session.customer_details?.email ?? session.customer_email),
    paid: session.payment_status === 'paid',
    // Also true for a purchase that cost nothing.
    settled: ['paid', 'no_payment_required'].includes(session.payment_status),
    metadata: session.metadata,
    requestedAt: session.metadata?.refund_requested_at,
    amount: session.amount_total,
    currency: session.currency,
    paidAt: session.created,
    invoiceId: idOf(session.invoice),
    paymentId: idOf(session.payment_intent),
    subscriptionId: idOf(session.subscription),
    mark: (at) => stripe.checkout.sessions.update(session.id, {
      metadata: { ...session.metadata, refund_requested_at: at },
    }),
  };
}

async function openPortal(res, base) {
  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    return res.redirect(303, await portalLoginUrl(stripe, base));
  } catch (error) {
    console.error('ERRO_STRIPE_PORTAL', error?.type, error?.code);
    // The page then shows the email address to write to instead.
    return res.redirect(303, `${base}${REFUNDS_PAGE}?portal=unavailable`);
  }
}

export default async function handler(req, res) {
  const base = String(process.env.SITE_URL || '').replace(/\/$/, '');
  res.setHeader('Access-Control-Allow-Origin', base);
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method === 'GET') return openPortal(res, base);
  if (req.method !== 'POST') return res.status(405).json({ erro: 'Method not allowed' });

  const origin = req.headers.origin;
  if (origin && origin !== base) return res.status(403).json({ erro: 'Forbidden' });

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ erro: 'Invalid request' });
    }
  }
  const code = typeof body?.code === 'string' ? body.code.trim().toUpperCase() : '';
  const email = lower(typeof body?.email === 'string' ? body.email : '');
  const lang = typeof body?.lang === 'string' ? body.lang : 'en';
  if (!CODE_RE.test(code) || email.length > 254 || !EMAIL_RE.test(email)) {
    return res.status(400).json({ erro: 'Invalid request' });
  }

  try {
    const [row] = await db
      .select({ reference: attestations.paymentReference })
      .from(attestations)
      .where(eq(attestations.code, code))
      .limit(1);
    if (!row?.reference) return res.status(200).json(received);

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const purchase = await findPurchase(stripe, row.reference);
    // requestedAt keeps a repeated request from sending the emails again.
    if (!purchase?.paid || purchase.email !== email || purchase.requestedAt) {
      return res.status(200).json(received);
    }

    const requestedAt = new Date();
    const toOwner = await postBrevo({
      to: SUPPORT_EMAIL,
      replyTo: email,
      tags: ['refund-request'],
      ...ownerEmail({ code, email, purchase, requestedAt }),
    });
    if (!toOwner.ok) throw new Error(`owner_email_${toOwner.code}`);

    const toCustomer = await postBrevo({
      to: email,
      replyTo: SUPPORT_EMAIL,
      tags: ['refund-request-confirmation'],
      ...customerEmail({ code, lang, requestedAt }),
    });
    if (!toCustomer.ok) throw new Error(`customer_email_${toCustomer.code}`);

    await purchase.mark(requestedAt.toISOString());
    return res.status(200).json(received);
  } catch (error) {
    console.error('ERRO_PEDIDO_REEMBOLSO', error?.type || error?.message, error?.code);
    return res.status(503).json({ erro: 'Unable to process request' });
  }
}
