import test from 'node:test';
import assert from 'node:assert/strict';
import { coils, electrical, withError, phases, slot, shape, tooth, wrap, LOBES, PAIRS, TAU, RAD } from '../public/labs/resolver/js/model.js';
import { ORDER as O1, INFO as I1 } from '../public/labs/resolver/js/scenes.js';
import { ORDER as O2, INFO as I2 } from '../public/labs/resolver-service/js/scenes.js';
import { CUES as Q1 } from '../public/labs/resolver/js/cues.js';
import { CUES as Q2 } from '../public/labs/resolver-service/js/cues.js';
import { CARS } from '../public/labs/resolver-service/js/data.js';
import { SCRIPTS } from '../src/data/narration-scripts.ts';
const near = (a: number, b: number, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);

test('מהמרווח מתקבלים סינוס וקוסינוס של הזווית, ומהם חוזרים לזווית', () => {
  for (const n of [2, 3, 4]) for (let d = 0; d < 360; d += 7) {
    const a = d * RAD, c = coils(a, n); near(c.sin, Math.sin(n * a)); near(c.cos, Math.cos(n * a));
    near(Math.cos(electrical(c.sin, c.cos) - n * a), 1); near(Math.cos(electrical(c.sin * 0.4, c.cos * 0.4) - n * a), 1);
  }
});
test('הפלדה מול שיני הקוסינוס בזווית 0, ומול שיני הסינוס אחרי שמינית סיבוב', () => {
  near(shape(tooth(0).phi, 0), 1); near(shape(tooth(1).phi, TAU / 8), 1); assert.equal(tooth(0).coil, 'cos'); assert.equal(tooth(1).coil, 'sin');
});
test('השדה שהזרמים בחריצים יוצרים פונה לכיוון שמצויר', () => {
  for (let d = 0; d < 360; d += 11) { const f = d * RAD, I = phases(PAIRS * f); let x = 0, y = 0; for (let k = 0; k < 12; k++) { const q = slot(k), i = I[q.ph] * q.sign, e = PAIRS * q.phi; x += i * Math.sin(e); y -= i * Math.cos(e); } near(Math.cos(Math.atan2(y, x) - PAIRS * f), 1, 1e-6); }
});
test('מומנט לפי הסטייה: מלא, 87 אחוז ואפס', () => { near(withError(0), 1); assert.equal(Math.round(withError(30 * RAD) * 100), 87); near(withError(Math.PI / 2), 0); });
test('לכל סצנה יש טקסט, תזמון וקטע קול, באותו סדר', () => {
  for (const [o, i, q, id] of [[O1, I1, Q1, 'resolver'], [O2, I2, Q2, 'resolver-service']] as any) { assert.deepEqual(Object.keys(i), o); assert.deepEqual(Object.keys(q), o); assert.deepEqual((NARRATION_(id)).map((g: any) => g.cmd), o); }
});
test('טווחי ההתנגדות עולים, ולכל דגם שלושה סלילים', () => { for (const c of Object.values(CARS) as any[]) { assert.equal(c.r.length, 3); for (const [a, b] of c.r) assert.ok(a < b); } });
function NARRATION_(id: string) { return (SCRIPTS as any)[id]; }
