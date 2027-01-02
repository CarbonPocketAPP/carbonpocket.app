// Shared helpers for reading Stripe session/invoice metadata, used by both
// the webhook (real-time) and the backfill batch (historical) code paths.

export function clampKg(value) {
  const n = Number(value);
  if (
    value === null ||
    value === undefined ||
    String(value).trim() === '' ||
    !Number.isFinite(n) ||
    n <= 0
  ) {
    return null;
  }
  return Math.min(100000, Math.max(25, Math.round(n)));
}

export function normalizeCountryCode(rawCountry) {
  const code = String(rawCountry || '').toUpperCase();
  return /^[A-Z]{2}$/.test(code) ? code : 'nao_informado';
}

export function isPublicConsent(metadata = {}) {
  return metadata.opt_out === 'false' && metadata.exibir_nome === 'true';
}

// Sales from before ARR existed carry no credit type: they are REDD+.
export function creditType(metadata) {
  return metadata?.credito === 'arr' ? 'arr' : 'redd';
}

export function invoiceLineForSubscription(invoice, subscriptionId) {
  const lines = invoice.lines?.data || [];
  return lines.find((line) =>
    line.subscription === subscriptionId ||
    line.parent?.subscription_item_details?.subscription === subscriptionId,
  );
}
