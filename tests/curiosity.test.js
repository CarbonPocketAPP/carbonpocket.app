import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

await import('../curiosity/data.js');
await import('../curiosity/translations.js');
await import('../carbonpocket-calculator/share-result.js');
const strings = globalThis.CURIOSITY_STRINGS;
const shareStrings = globalThis.SHARE_RESULT_STRINGS;
const languages = ['en', 'pt', 'es', 'fr', 'de', 'it', 'ja', 'ko', 'zh', 'ru', 'ar', 'sv'];

const shape = (value) => (typeof value === 'string'
  ? (value.match(/\{\w+\}/g) || []).sort().join()
  : Object.fromEntries(Object.keys(value).sort().map((key) => [key, shape(value[key])])));

for (const language of ['en', 'pt']) test(`quiz answers match the factors and are among the options (${language})`, () => {
  const { items, questions, moneyKg } = globalThis.curiosityData(language);
  for (const question of questions) {
    assert.ok((question.options || question.choices).includes(question.answer), question.id);
    if (question.choices) continue;
    assert.ok(Math.abs(question.answer / question.exact - 1) < 0.1, `${question.id}: ${question.exact}`);
  }
  const perKg = { chicken: items.chicken.kg / 0.2, pork: items.pork.kg / 0.2, cheese: items.cheese.kg / 0.1 };
  assert.equal(Object.entries(perKg).sort((a, b) => b[1] - a[1])[0][0], 'cheese');
  assert.equal(Math.round(moneyKg / items.chicken.kg / 10) * 10, 50);
});

test('every language has the same strings and placeholders', () => {
  const { items, questions } = globalThis.curiosityData('en');
  for (const set of [strings, shareStrings]) {
    assert.deepEqual(Object.keys(set).sort(), [...languages].sort());
    for (const language of languages) assert.deepEqual(shape(set[language]), shape(set.en), language);
  }
  for (const language of languages) {
    assert.deepEqual(Object.keys(strings[language].i).sort(), Object.keys(items).sort());
    for (const { id } of questions) assert.equal(strings[language].q[id].length, 2);
  }
});

test('the calculator page loads the shareable result', async () => {
  const page = await readFile(new URL('../carbonpocket-calculator/index.html', import.meta.url), 'utf8');
  assert.match(page, /src="share-result\.js/);
});
