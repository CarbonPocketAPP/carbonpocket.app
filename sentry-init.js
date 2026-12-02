// Sentry error reporting for carbonpocket.app.
// sentry.min.js is a self-hosted @sentry/browser 11.22.0 bundle, rebuilt with
// scripts/sentry-bundle-entry.js (see the comment there).
(function () {
  if (!window.Sentry || !/(^|\.)carbonpocket\.app$/.test(window.location.hostname)) return;
  window.Sentry.init({
    dsn: 'https://50b1791075a342e3b27fd4fe391a9745@o4512532169883648.ingest.us.sentry.io/4512532190724096',
    environment: 'production',
    sendDefaultPii: false,
    // Errors from browser extensions and third-party scripts are noise.
    allowUrls: [/https?:\/\/([a-z0-9-]+\.)*carbonpocket\.app/],
    ignoreErrors: ['ResizeObserver loop', 'Non-Error promise rejection captured'],
  });
})();
