import * as Sentry from '@sentry/node';

// The DSN is a public client key, safe to commit. SENTRY_DSN overrides it.
const dsn = process.env.SENTRY_DSN
  || 'https://f9c27e4fd25bde3165940f57a898fc5d@o4512532169883648.ingest.us.sentry.io/4512532190855168';

if (!Sentry.isInitialized()) {
  Sentry.init({
    dsn,
    environment: process.env.VERCEL_ENV || 'development',
    release: process.env.VERCEL_GIT_COMMIT_SHA,
    // Errors only. Never attach request bodies, cookies or IPs.
    sendDefaultPii: false,
    tracesSampleRate: 0,
    enabled: process.env.VERCEL_ENV === 'production' || process.env.VERCEL_ENV === 'preview',
  });
}

// Report a handled error and wait briefly so the event leaves before the
// serverless function freezes.
export async function reportError(error, { route, tags = {}, extra = {} } = {}) {
  try {
    Sentry.withScope((scope) => {
      if (route) scope.setTag('route', route);
      for (const [key, value] of Object.entries(tags)) scope.setTag(key, value);
      scope.setExtras(extra);
      Sentry.captureException(error);
    });
    await Sentry.flush(2000);
  } catch {
    // Monitoring must never break the request.
  }
}
