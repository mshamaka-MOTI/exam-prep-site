import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diffState, radiusFromSlider, sliderForRadius, STATES, T_ICE } from '../src/lib/differential.ts';

const near = (a: number, b: number, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

test('נסיעה ישרה: הכול כמו הבית, הסטליט עומד', () => {
  const d = diffState({ R: Infinity, nc: 400, mode: 'open', ice: false });
  assert.equal(d.nL, 400); assert.equal(d.nR, 400); assert.equal(d.nS, 0);
  near(d.nP, 400 * 3.9);
});
test('פנייה: ממוצע הגלגלים = הבית, החיצוני מהיר', () => {
  for (const R of [4, 6, 10, 40]) {
    const d = diffState({ R, nc: 500, mode: 'open', ice: false });
    near((d.nL + d.nR) / 2, 500);
    assert.ok(d.nR > d.nC && d.nL < d.nC);
    assert.ok(d.nS > 0);
  }
});
test('קרח בדיפרנציאל פתוח: פי 2 ו־0, מומנט קטן ושווה, תקוע', () => {
  const d = diffState({ R: Infinity, nc: 300, mode: 'open', ice: true });
  assert.equal(d.nL, 0); assert.equal(d.nR, 600);
  assert.equal(d.tL, T_ICE); assert.equal(d.tR, T_ICE);
  assert.ok(d.stuck); assert.equal(d.kmh, 0);
});
test('נעילה: הגלגלים יחד; בפנייה יש גרירה', () => {
  const ice = diffState({ R: Infinity, nc: 300, mode: 'lock', ice: true });
  assert.equal(ice.nL, ice.nR); assert.ok(ice.tL > ice.tR); assert.ok(!ice.stuck);
  const turn = diffState({ R: 6, nc: 300, mode: 'lock', ice: false });
  assert.ok(turn.scrub); assert.equal(turn.nS, 0);
});
test('LSD על קרח: יותר מומנט לגלגל שאוחז, הממוצע נשמר', () => {
  const d = diffState({ R: Infinity, nc: 400, mode: 'lsd', ice: true });
  assert.ok(d.tL > d.tR); near((d.nL + d.nR) / 2, 400); assert.ok(d.kmh > 0);
});
test('מחוון הפנייה הפיך, ו־0 הוא ישר', () => {
  assert.equal(radiusFromSlider(0), Infinity);
  near(radiusFromSlider(1), 40); near(radiusFromSlider(100), 4);
  assert.ok(Math.abs(radiusFromSlider(sliderForRadius(10)) - 10) < 0.3);
});
test('ארבעה מצבים מרכזיים', () => {
  assert.equal(STATES.length, 4);
  const spider = STATES.map((s) => Math.abs(diffState(s.input).nS));
  assert.equal(Math.max(...spider), spider[2]); // הכי מהר: קרח בדיפרנציאל פתוח
});
