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

const bundle = await readFile(
  new URL('../carbonpocket-calculator/assets/index-8xHqDnEA.js', import.meta.url),
  'utf8',
);
const calculator = Object.fromEntries(
  [...bundle.matchAll(/\{code:"(\w+)",name:"[^"]*",flag:"[^"]*",region:"(\w+)",electricityFactor:([\d.e-]+),nationalAverage:([\d.e]+),renewablePercent:(\d+)/g)]
    .map(([, code, region, factor, average, renewable]) => [
      code === 'OTHER' ? 'GLOBAL' : code,
      { region, factor: Number(factor), average: Number(average), renewable: Number(renewable) },
    ]),
);
const countries = ['GLOBAL', ...globalThis.curiosityCountries];

test('electricity and cars match the calculator in every country', () => {
  assert.deepEqual([...countries].sort(), Object.keys(calculator).sort());
  const petrol = { brazil: 0.165, usa: 0.31, europe: 0.21, global: 0.21 };
  for (const code of countries) {
    const data = globalThis.curiosityData(code);
    assert.ok(Math.abs(data.items.shower.kg / 2.1 - calculator[code].factor) < 1e-9, code);
    assert.equal(data.petrol, petrol[calculator[code].region], code);
  }
  const byId = Object.fromEntries(globalThis.curiosityData('GLOBAL').questions.map((q) => [q.id, q]));
  for (const [id, field] of [['average_person', 'average'], ['renewables', 'renewable']]) {
    for (const [code, value] of Object.entries(byId[id].values)) assert.equal(value, calculator[code][field], `${id} ${code}`);
  }
});

test('every question has three different options, one of them right, in every country', () => {
  for (const code of countries) {
    const { questions, items } = globalThis.curiosityData(code);
    assert.equal(questions.length, 30);
    for (const question of questions) {
      assert.equal(new Set(question.options).size, 3, `${code} ${question.id}`);
      assert.ok(question.options.includes(question.answer), `${code} ${question.id}`);
      if (question.about) assert.ok(items[question.about], question.id);
    }
  }
});

test('the question changes at local midnight', () => {
  const late = globalThis.curiosityDay(new Date(2026, 11, 23, 23, 59));
  assert.equal(globalThis.curiosityDay(new Date(2026, 11, 23, 0, 0)), late);
  assert.equal(globalThis.curiosityDay(new Date(2026, 11, 24, 0, 0)), late + 1);
});

test('every language has the same strings and placeholders', () => {
  const { items, questions } = globalThis.curiosityData('GLOBAL');
  for (const set of [strings, shareStrings]) {
    assert.deepEqual(Object.keys(set).sort(), [...languages].sort());
    for (const language of languages) assert.deepEqual(shape(set[language]), shape(set.en), language);
  }
  for (const language of languages) {
    assert.deepEqual(Object.keys(strings[language].i).sort(), Object.keys(items).sort());
    assert.deepEqual(Object.keys(strings[language].q).sort(), questions.map(({ id }) => id).sort());
    for (const { id, kind, options } of questions) {
      assert.equal(strings[language].q[id].length, 2);
      if (kind === 'food') for (const option of options) assert.ok(strings[language].c[option], option);
    }
  }
});

test('the calculator page loads the shareable result', async () => {
  const page = await readFile(new URL('../carbonpocket-calculator/index.html', import.meta.url), 'utf8');
  assert.match(page, /src="share-result\.js/);
});
