// Writes the three legal pages from legal/*.js, with the English text in the HTML.
// Run after changing those texts: node scripts/build-legal-pages.mjs
import { readFile, writeFile } from 'node:fs/promises';
import vm from 'node:vm';
import { pathToFileURL } from 'node:url';

const root = new URL('../', import.meta.url);
export const PAGES = [
  { file: 'privacy/privacy.html', texts: 'privacy', url: '/privacy/privacy', description: 'What data Carbon Pocket uses, why, for how long, and your rights.' },
  { file: 'delete-account/delete-account.html', texts: 'deletion', url: '/delete-account/delete-account', description: 'How to delete your Carbon Pocket data.' },
  { file: 'refunds/index.html', texts: 'refunds', url: '/refunds/', description: 'Cancel a Carbon Pocket subscription or ask for a refund.' },
];
const LINKS = { privacy: '/privacy/privacy', deletion: '/delete-account/delete-account', refunds: '/refunds/' };
const LANGUAGES = [
  ['en', '🇬🇧 English'], ['pt', '🇧🇷 Português'], ['es', '🇪🇸 Español'], ['fr', '🇫🇷 Français'],
  ['de', '🇩🇪 Deutsch'], ['it', '🇮🇹 Italiano'], ['ja', '🇯🇵 日本語'], ['ko', '🇰🇷 한국어'],
  ['zh', '🇨🇳 中文'], ['ru', '🇷🇺 Русский'], ['ar', '🇸🇦 العربية'], ['sv', '🇸🇪 Svenska'],
];

export async function loadTexts(name) {
  const context = { window: {} };
  vm.runInNewContext(await readFile(new URL(`legal/${name}.js`, root), 'utf8'), context);
  return context.window.CP_LEGAL;
}

const escape = (text) => text.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const inline = (text) => escape(text)
  .replace(/\{(\w+)\|([^}]+)\}/g, (_, key, label) => `<a href="${LINKS[key]}">${label}</a>`)
  .replaceAll('info@carbonpocket.app', '<a href="mailto:info@carbonpocket.app">info@carbonpocket.app</a>');

function block(item, text) {
  if (typeof item === 'string') return `<p>${inline(item)}</p>`;
  if (item.list) return `<ul>${item.list.map((line) => `<li>${inline(line)}</li>`).join('')}</ul>`;
  if (item.rows) {
    return item.rows.map(([data, ...cells]) => `<div class="legal-row"><h3>${escape(data)}</h3><dl>${cells
      .map((cell, i) => `<div><dt>${escape(text.labels[i])}</dt><dd>${escape(cell)}</dd></div>`).join('')}</dl></div>`).join('\n');
  }
  if (item.action === 'cancel') {
    return `<p><a class="legal-button" href="https://carbonpocketapp.vercel.app/api/manage-purchase">${escape(item.label)}</a></p>`;
  }
  return ''; // The refund form needs JavaScript; the text gives the email address.
}

export async function renderPage({ texts, url, description }) {
  const text = (await loadTexts(texts)).en;
  const sections = text.sections.map(([heading, ...blocks]) =>
    `<section>\n<h2>${escape(heading)}</h2>\n${blocks.map((item) => block(item, text)).filter(Boolean).join('\n')}\n</section>`).join('\n');
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'${texts === 'refunds' ? ' https://carbonpocketapp.vercel.app' : ''}; object-src 'none'; base-uri 'self'; form-action 'self'">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#0a120e">
  <title>${escape(text.title)} | CarbonPocket</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="https://carbonpocket.app${url}">
  <link rel="icon" type="image/png" href="/carbonpocket-calculator/carbonpocket-app-icon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/brand.css">
  <link rel="stylesheet" href="/legal/legal.css">
</head>
<body>
<!-- Written by scripts/build-legal-pages.mjs. Change legal/${texts}.js instead. -->
<header class="legal-top">
  <a class="site-brand" href="/" aria-label="CarbonPocket">Carbon<span>Pocket</span></a>
  <select id="langSelect" class="lang-select" aria-label="Language">
${LANGUAGES.map(([code, name]) => `    <option value="${code}">${name}</option>`).join('\n')}
  </select>
</header>
<main id="legal">
<h1>${escape(text.title)}</h1>
${text.updated ? `<p class="legal-updated">${escape(text.updated)}</p>\n` : ''}${sections}
</main>
<footer><a id="back" href="/">${escape(text.back)}</a><p><bdi lang="pt" dir="ltr">João Mattos Levorin · CNPJ 63.965.607/0001-26 · Arceburgo, Minas Gerais, Brasil</bdi></p></footer>
<script src="/legal/${texts}.js"></script>
<script src="/legal/legal.js"></script>
</body>
</html>
`;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  for (const page of PAGES) await writeFile(new URL(page.file, root), await renderPage(page));
}
