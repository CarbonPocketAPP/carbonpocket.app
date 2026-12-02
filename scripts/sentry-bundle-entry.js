// Build: npm i --no-save @sentry/browser@11.22.0 esbuild && npx esbuild scripts/sentry-bundle-entry.js --bundle --minify --format=iife --target=es2018 --legal-comments=none --outfile=sentry.min.js
import { init, captureException, captureMessage, setTag } from '@sentry/browser';
window.Sentry = { init, captureException, captureMessage, setTag };
