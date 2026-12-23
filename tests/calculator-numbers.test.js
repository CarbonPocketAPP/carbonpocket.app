import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const landing = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const bundle = await readFile(
  new URL('../carbonpocket-calculator/assets/index-8xHqDnEA.js', import.meta.url),
  'utf8',
);

const calculator = Object.fromEntries(
  [...bundle.matchAll(/\{code:"(\w+)",name:"[^"]*",flag:"[^"]*",region:"\w+",electricityFactor:([\d.e-]+),nationalAverage:([\d.e]+),renewablePercent:(\d+),homeKwh:(\d+)\}/g)]
    .map(([, code, factor, average, renewable, homeKwh]) => [
      code === 'OTHER' ? 'GLOBAL' : code,
      { factor: Number(factor), average: Number(average), renewable: Number(renewable), homeKwh: Number(homeKwh) },
    ]),
);

test('the calculator has 96 countries plus the world average, with plausible values', () => {
  assert.equal(Object.keys(calculator).length, 97);
  for (const [code, row] of Object.entries(calculator)) {
    assert.ok(row.factor > 0 && row.factor < 1, `${code} electricity factor`);
    assert.ok(row.average >= 25 && row.average <= 10000, `${code} average`);
    assert.ok(row.renewable >= 0 && row.renewable <= 100, `${code} renewable share`);
    assert.ok(row.homeKwh > 0, `${code} home electricity`);
  }
});

test('the landing page shows the same country averages as the calculator', () => {
  const options = [...landing.matchAll(/<option value="(\w+)"[^>]*data-avg="(\d+)"[^>]*>[^<(]*\((\d+) kg/g)];
  const script = [...landing.matchAll(/\s(\w+): \{ name: (?:'[^']*'|"[^"]*"), avg: (\d+)/g)];
  assert.ok(options.length >= 90 && script.length >= 90);
  for (const [, code, value, label] of options) {
    assert.equal(Number(value), calculator[code].average, `${code} option value`);
    assert.equal(Number(label), calculator[code].average, `${code} option label`);
  }
  for (const [, code, value] of script) {
    assert.equal(Number(value), calculator[code].average, `${code} script value`);
  }
});
