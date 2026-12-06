// The website's tables (contributor_payments, contributor_profiles, ...) live
// in the `neondb` database. The Neon integration's DATABASE_URL can name
// another database on the same server: since 2026-12-04 it named the app's
// `carbonpocket_app`, and every query failed with "relation does not exist".
// So the website names its database itself; WEBSITE_DB_NAME overrides it.
export const DEFAULT_WEBSITE_DB_NAME = 'neondb';

export function withWebsiteDatabase(url, name = process.env.WEBSITE_DB_NAME) {
  if (!url) return url;
  const database = (name || DEFAULT_WEBSITE_DB_NAME).trim();
  if (!/^[A-Za-z0-9_-]{1,63}$/.test(database)) return url;
  try {
    const parsed = new URL(url);
    parsed.pathname = `/${database}`;
    return parsed.toString();
  } catch {
    return url;
  }
}

// pg currently treats sslmode=require as verify-full and warns about it on
// every cold start. Say verify-full explicitly: same behavior, no warning,
// and it stays strict when pg v9 switches to libpq semantics.
export function normalizeSslMode(url) {
  if (!url || /uselibpqcompat=/i.test(url)) return url;
  return url.replace(/([?&]sslmode=)(prefer|require|verify-ca)\b/i, '$1verify-full');
}
