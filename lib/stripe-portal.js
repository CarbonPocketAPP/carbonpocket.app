export const REFUNDS_PAGE = '/refunds/';

// Finds Stripe's hosted sign-in page, where a subscriber gets a sign-in link by
// email and can cancel. Creates it the first time, so nothing has to be copied
// from the Stripe dashboard.
export async function portalLoginUrl(stripe, base) {
  const { data } = await stripe.billingPortal.configurations.list({ active: true, limit: 100 });
  const existing = data.find((item) =>
    item.login_page?.enabled &&
    item.login_page.url &&
    item.features?.subscription_cancel?.enabled);
  if (existing) return existing.login_page.url;

  const created = await stripe.billingPortal.configurations.create({
    business_profile: {
      privacy_policy_url: `${base}/privacy/privacy`,
      terms_of_service_url: `${base}/compensation-service/`,
    },
    default_return_url: `${base}${REFUNDS_PAGE}`,
    features: {
      invoice_history: { enabled: true },
      payment_method_update: { enabled: true },
      subscription_cancel: { enabled: true, mode: 'at_period_end' },
    },
    login_page: { enabled: true },
  }, { idempotencyKey: 'carbonpocket-portal-login-v1' });
  return created.login_page.url;
}
