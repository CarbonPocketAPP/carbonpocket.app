import { and, eq, isNull } from 'drizzle-orm';
import { attestations } from './schema.js';
import { emailSafeName } from '../api/name.js';

const BREVO_ENDPOINT = 'https://api.brevo.com/v3/smtp/email';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function formatKg(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) return '0';
  return number.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

function isReceiptPage(url) {
  if (typeof url !== 'string' || !url) return false;
  try {
    const parsed = new URL(url);
    return parsed.pathname.endsWith('/carbonpocket-calculator/sucesso.html') &&
      parsed.searchParams.has('session_id');
  } catch {
    return false;
  }
}

function isValidEmail(email) {
  return typeof email === 'string' && email.length <= 254 && EMAIL_RE.test(email);
}

// Brevo answers errors with { code, message }. Keep both so a failed receipt
// says why in the database and logs. Email addresses are masked out.
async function brevoErrorSuffix(response) {
  try {
    const body = await response.json();
    const code = typeof body?.code === 'string' ? body.code.slice(0, 60) : '';
    const message = typeof body?.message === 'string'
      ? body.message.replace(/[^\s@]+@[^\s@]+/g, '<email>').slice(0, 200)
      : '';
    return [code, message].filter(Boolean).map((part) => `:${part}`).join('');
  } catch {
    return '';
  }
}

// Send either a Brevo template (params) or a plain message (subject + htmlContent).
export async function postBrevo({
  to, toName, params, templateId: templateIdOverride, tags, subject, htmlContent, replyTo,
}) {
  const apiKey = process.env.BREVO_API_KEY;
  const templateId = Number(
    templateIdOverride ?? (process.env.BREVO_TEMPLATE_ID || process.env.BREVO_TEMPLATE_ID_4),
  );
  const senderEmail = process.env.BREVO_SENDER_EMAIL;

  if (
    !apiKey ||
    !senderEmail ||
    (!htmlContent && (!Number.isInteger(templateId) || templateId <= 0))
  ) {
    return { ok: false, retryable: false, code: 'brevo_not_configured' };
  }

  try {
    const response = await fetch(BREVO_ENDPOINT, {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify({
        sender: {
          email: senderEmail,
          name: process.env.BREVO_SENDER_NAME || 'Carbon Pocket',
        },
        to: [{ email: to, ...(toName ? { name: toName } : {}) }],
        ...(htmlContent ? { subject, htmlContent } : { templateId, params }),
        ...(replyTo ? { replyTo: { email: replyTo } } : {}),
        tags: tags || ['contribution-receipt'],
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (response.ok) return { ok: true };
    const code = `http_${response.status}${await brevoErrorSuffix(response)}`;
    if (response.status >= 400 && response.status < 500) {
      return { ok: false, ambiguous: false, code };
    }
    return { ok: false, ambiguous: true, code };
  } catch (error) {
    const timedOut = error?.name === 'TimeoutError' || error?.name === 'AbortError';
    return {
      ok: false,
      retryable: true,
      ambiguous: true,
      code: timedOut ? 'timeout' : 'network',
    };
  }
}

export async function sendContributionReceipt(database, options) {
  const { code, email, badge, plan, credit, displayKg, receiptUrl } = options || {};
  const name = emailSafeName(options?.name);

  if (!code) return { sent: false, reason: 'missing_code' };
  if (!isValidEmail(email)) return { sent: false, reason: 'invalid_email' };
  if (
    displayKg !== undefined &&
    (!Number.isFinite(displayKg) || displayKg <= 0)
  ) {
    return { sent: false, reason: 'invalid_receipt_volume' };
  }

  const [claimed] = await database
    .update(attestations)
    .set({
      receiptEmailSentAt: new Date(),
      receiptEmailError: null,
    })
    .where(and(
      eq(attestations.code, code),
      isNull(attestations.receiptEmailSentAt),
      isNull(attestations.reversedAt),
    ))
    .returning({ kg: attestations.kg });

  if (!claimed) {
    return { sent: false, reason: 'already_sent_or_ineligible' };
  }

  const result = await postBrevo({
    to: email,
    toName: name || undefined,
    params: {
      nome: name || 'Contributor',
      badge_usuario: badge || '',
      // Brevo template #4 does not render this extra parameter today.
      plano: plan || 'Contribution',
      credito_arr: credit === 'arr',
      emissao_kg: formatKg(displayKg ?? claimed.kg),
      email,
      codigo_registro: code,
      recibo_url: receiptUrl || '',
      // True when recibo_url is our own receipt page, which takes ?lang=xx.
      // Renewal receipts link to Stripe's hosted invoice instead.
      recibo_pagina: isReceiptPage(receiptUrl),
    },
  });

  if (result.ok) return { sent: true };

  if (result.ambiguous) {
    await database
      .update(attestations)
      .set({ receiptEmailError: `ambiguous_${result.code}` })
      .where(eq(attestations.code, code));
    return { sent: false, reason: 'ambiguous_failure' };
  }

  await database
    .update(attestations)
    .set({
      receiptEmailSentAt: null,
      receiptEmailError: result.code,
    })
    .where(eq(attestations.code, code));
  return { sent: false, reason: result.code };
}

/**
 * The app gift notification ("a friend offset Nkg on your behalf"). Reuses
 * the same receipt template as sendContributionReceipt (its `is_gift`/
 * `nome_remetente` params switch it into the gift wording) instead of a
 * separate template. Unlike sendContributionReceipt, there is no
 * attestations row for an app gift, so this has no database and no
 * send-once guard of its own - the caller (the app's RevenueCat webhook) is
 * responsible for not calling this twice for the same purchase.
 */
export async function sendGiftNotification({ recipientEmail, offsetKg, ...names }) {
  const recipientName = emailSafeName(names.recipientName);
  const giverName = emailSafeName(names.giverName);
  if (!isValidEmail(recipientEmail)) return { sent: false, reason: 'invalid_email' };
  if (!Number.isFinite(offsetKg) || offsetKg <= 0) {
    return { sent: false, reason: 'invalid_offset_volume' };
  }

  const result = await postBrevo({
    to: recipientEmail,
    toName: recipientName || undefined,
    tags: ['app-gift-notification'],
    params: {
      nome: recipientName || 'Friend',
      email: recipientEmail,
      emissao_kg: formatKg(offsetKg),
      is_gift: true,
      nome_remetente: giverName || 'A friend',
    },
  });

  return result.ok ? { sent: true } : { sent: false, reason: result.code };
}
