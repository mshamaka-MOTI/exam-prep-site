import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEF, natural, zeta, run, type Kind, type Road } from '../src/lib/suspension.ts';

test('התדר והריסון תואמים לדוגמה שבסיכום', () => {
  assert.ok(Math.abs(natural(DEF) - 1.35) < 0.01);
  assert.ok(Math.abs(zeta(DEF) - 0.3) < 0.005);
});
const m = (k: Kind, r: Road, p = DEF) => run(k, r, p, 13);
for (const r of ['waves', 'bump'] as Road[]) test('סדר הנוחות: ' + r, () => {
  const [w, p, s, a] = (['worn', 'passive', 'semi', 'active'] as Kind[]).map((k) => m(k, r).rms);
  assert.ok(a < s && s < p && p < w, [w, p, s, a].join(' '));
});
test('כביש משובש: רק הבולם הבלוי מנתק את הגלגל מהכביש', () => {
  assert.ok(m('worn', 'rough').air > 0);
  for (const k of ['passive', 'semi', 'active'] as Kind[]) assert.equal(m(k, 'rough').air, 0, k);
});
test('יציב בכל קצות המחוונים', () => {
  for (const mm of [250, 500]) for (const k of [15000, 45000]) for (const c of [600, 4000])
    for (const kind of ['worn', 'passive', 'semi', 'active'] as Kind[]) for (const r of ['waves', 'bump', 'rough'] as Road[]) {
      const x = m(kind, r, { m: mm, k, c });
      assert.ok(Number.isFinite(x.rms) && x.peak < 0.25, `${mm} ${k} ${c} ${kind} ${r} ${x.peak}`);
    }
});
