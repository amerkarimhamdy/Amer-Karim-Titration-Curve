import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import T from '../lib.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const libSource = readFileSync(path.join(root, 'lib.js'), 'utf8');
const pageSource = readFileSync(path.join(root, 'index.html'), 'utf8');
const near = (got, want, tol) => Math.abs(got - want) <= tol;

test('25 mL of 0.1 M acid takes 25 mL of 0.1 M base', () => {
  assert.ok(near(T.equivalenceVolume(0.1, 25, 0.1).volumeMl, 25, 1e-9));
});

test('a stronger base needs less of it', () => {
  assert.ok(near(T.equivalenceVolume(0.1, 25, 0.2).volumeMl, 12.5, 1e-9));
});

test('a strong acid starts at pH 1 and reaches 7 at the equivalence point', () => {
  assert.ok(near(T.pH(0.1, 25, 0.1, 0, false).pH, 1, 1e-9));
  assert.ok(near(T.pH(0.1, 25, 0.1, 25, false).pH, 7, 1e-9));
  assert.equal(T.pH(0.1, 25, 0.1, 25, false).region, 'نقطة التكافؤ');
});

test('half way through a strong titration the pH is 1.48', () => {
  assert.ok(near(T.pH(0.1, 25, 0.1, 12.5, false).pH, 1.477, 0.002));
});

test('past the equivalence point the base takes over', () => {
  const r = T.pH(0.1, 25, 0.1, 27.5, false);
  assert.ok(near(r.pH, 11.678, 0.002));
  assert.equal(r.region, 'قاعدة زايدة');
});

test('a weak acid starts higher than a strong one of the same concentration', () => {
  const weak = T.pH(0.1, 25, 0.1, 0, true, 4.76).pH;
  const strong = T.pH(0.1, 25, 0.1, 0, false).pH;
  assert.ok(weak > strong);
  assert.ok(near(weak, 2.88, 0.01));
});

test('half way through a weak titration the pH is the pKa', () => {
  const r = T.pH(0.1, 25, 0.1, 12.5, true, 4.76);
  assert.ok(near(r.pH, 4.76, 0.01));
  assert.equal(r.region, 'منطقة تنظيم (محلول منظم)');
});

test('the equivalence point of a weak acid is basic, not neutral', () => {
  const r = T.pH(0.1, 25, 0.1, 25, true, 4.76);
  assert.ok(near(r.pH, 8.73, 0.02));
  assert.ok(r.pH > 7);
  assert.equal(r.region, 'نقطة التكافؤ (ملح قاعدي)');
});

test('the curve has seven points and rises with the volume', () => {
  const c = T.curve(0.1, 25, 0.1, false);
  assert.equal(c.length, 7);
  assert.ok(near(c[0].pH, 1, 1e-9));
  assert.ok(near(c[5].pH, 7, 1e-9));
  for (let i = 1; i < c.length; i++) assert.ok(c[i].pH > c[i - 1].pH);
});

test('the jump at the equivalence point is smaller for a weak acid', () => {
  const weak = T.curve(0.1, 25, 0.1, true, 4.76);
  const strong = T.curve(0.1, 25, 0.1, false);
  const weakJump = weak[5].pH - weak[4].pH;
  const strongJump = strong[5].pH - strong[4].pH;
  assert.ok(weakJump < strongJump, 'the weak jump should be smaller');
});

test('every refusal carries its Arabic message', () => {
  assert.throws(() => T.pH(0, 25, 0.1, 5, false), /تركيز الحمض لازم يكون أكبر من صفر/);
  assert.throws(() => T.pH(0.1, 0, 0.1, 5, false), /حجم الحمض لازم يكون أكبر من صفر/);
  assert.throws(() => T.pH(0.1, 25, 0, 5, false), /تركيز القاعدة لازم يكون أكبر من صفر/);
  assert.throws(() => T.pH(0.1, 25, 0.1, -1, false), /الحجم المضاف مش ممكن يكون سالب/);
  assert.throws(() => T.pH(0.1, 25, 0.1, 5, true, 20), /pKa لازم يكون بين صفر و14/);
  assert.throws(() => T.equivalenceVolume(0, 25, 0.1), /تركيز الحمض لازم يكون أكبر من صفر/);
});

test('the library works in a bare context with no module object', () => {
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(libSource, sandbox);
  assert.ok(sandbox.Titration);
  assert.ok(near(sandbox.Titration.pH(0.1, 25, 0.1, 25, false).pH, 7, 1e-9));
});

test('the page loads the same library and does no arithmetic of its own', () => {
  const tags = pageSource.match(/<script src="lib\.js[^"]*"><\/script>/g) || [];
  assert.equal(tags.length, 1);
  ['Titration.pH', 'Titration.curve', 'Titration.equivalenceVolume'].forEach((call) => {
    assert.ok(pageSource.includes(call), 'the page must call ' + call);
  });
  assert.ok(!/Math\.log10/.test(pageSource), 'the page must not take logs itself');
});
