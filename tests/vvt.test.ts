import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BASE, CONDS, RANGE, duty, minClearance, valves, type Cond, type Mode } from '../src/lib/vvt.ts';
import { flowOf, phaser } from '../src/lib/vvt-draw.ts';

test('מגע שסתום–בוכנה: אין בגל זיזים בכל הטווח, אין במצבי הנהיגה, ויש כשפותחים מוקדם וגבוה בלי גל זיזים', () => {
  for (const m of ['vvt', 'vvl'] as const) for (let si = RANGE.si[0]; si <= RANGE.si[1]; si++) for (const se of RANGE.se) assert.ok(minClearance(valves(m, { ...BASE, si, se })).mm > 1.5);
  for (const m of ['vvt', 'vvl', 'free'] as Mode[]) for (const c of Object.keys(CONDS) as Cond[]) assert.ok(minClearance(valves(m, { ...BASE, ...CONDS[c].set[m] })).mm > 0, `${m} ${c}`);
  assert.ok(minClearance(valves('free', { ...BASE, io: 40, fl: 10 })).mm < 0);
});
test('מסובב הפאזה: PWM גבוה מקדים, נמוך מאחר, 50% מחזיק, ובלי לחץ שמן הפין נעול', () => {
  const p = { si: 0, oil: true, t: 0 };
  assert.equal(flowOf({ ...p, duty: duty(20) }), 'adv');
  assert.equal(flowOf({ ...p, duty: duty(-20) }), 'ret');
  assert.equal(flowOf({ ...p, duty: duty(0) }), 'hold');
  assert.equal(flowOf({ ...p, oil: false, duty: 50 }), 'lock');
  for (let si = RANGE.si[0]; si <= RANGE.si[1]; si += 5) assert.ok(!/NaN|undefined/.test(phaser({ si, duty: 100, oil: true, t: 1 })));
});
