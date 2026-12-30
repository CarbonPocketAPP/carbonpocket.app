import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (file) => readFile(new URL(`../${file}`, import.meta.url), 'utf8');

test('Vercel uploads every file the site build copies', async () => {
  const build = await read('scripts/build-pages.mjs');
  const ignore = (await read('.vercelignore')).split('\n');
  const lists = [...build.matchAll(/const (?:rootFiles|staticDirectories) = \[([^\]]*)\]/g)];
  assert.equal(lists.length, 2);
  const entries = lists.flatMap((list) => [...list[1].matchAll(/'([^']+)'/g)].map((m) => m[1]));
  assert.ok(entries.length > 15);
  for (const entry of entries) assert.ok(ignore.includes(`!/${entry}`), entry);
});

test('Vercel redirects never touch the API', async () => {
  const { redirects } = JSON.parse(await read('vercel.json'));
  for (const { source } of redirects) assert.doesNotMatch(source, /api/);
});
