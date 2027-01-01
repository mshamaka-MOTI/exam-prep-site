import test from 'node:test';
import assert from 'node:assert/strict';
import { ac, moved, dc, step, K, series, at, rounded, FREQ, LEAD, V0, R } from '../public/labs/rlc/js/model.js';
import { ORDER, INFO, Battery } from '../public/labs/rlc/js/scenes.js';
import { CUES } from '../public/labs/rlc/js/cues.js';
import * as AC from '../public/labs/rlc-ac/js/scenes.js';
import { CUES as QAC } from '../public/labs/rlc-ac/js/cues.js';
import { SCRIPTS } from '../src/data/narration-scripts.ts';
const near = (a: number, b: number, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);
const D = 1e-5, slope = (f: (x: number) => number, x: number) => (f(x + D) - f(x - D)) / (2 * D);

test('חוק המתחים: בכל רגע סכום המתחים שווה למתח המקור, גם במספרים שכתובים על המסך', () => {
  for (const f of Object.values(FREQ) as number[]) for (let a = 0; a < 10; a += 0.01) { const v = at(f, a), r = rounded(v); near(v.R + v.L + v.C, v.S); near(r.R + r.L + r.C, r.S, 1e-6); for (const k of ['R', 'L', 'C', 'S'] as const) assert.ok(Math.abs(r[k] - v[k]) < 0.1); }
});
test('השיאים: לא מתחברים ישר, אלא בשורש סכום הריבועים', () => {
  for (const f of Object.values(FREQ) as number[]) { const s = series(f); near(Math.hypot(s.VR, s.VL - s.VC), V0); assert.ok(s.VR + s.VL + s.VC > V0); near(s.VR, s.I * R); }
  const m = series(FREQ.mid); near(m.VL, m.VC); near(m.phi, 0); assert.ok(series(FREQ.high).phi > 0 && series(FREQ.low).phi < 0);
});
test('בזרם חילופין: מתח הסליל הוא קצב השינוי של הזרם, ומתח הקבל הוא המטען שנאסף', () => {
  for (let a = 0; a < 7; a += 0.05) { near(ac('R', a).v, ac('R', a).i); near(ac('L', a).v, slope((x) => ac('L', x).i, a), 1e-6); near(slope((x) => ac('C', x).v, a), ac('C', a).i, 1e-6); near(ac('C', a).v, moved(a)); }
  near(LEAD.L, Math.PI / 2); near(LEAD.C, -Math.PI / 2);
});
test('בסוללה: הנגד והרכיב ביחד תמיד מתח הסוללה, והמטען שזז הוא סכום הזרם', () => {
  for (const k of [1, 2]) for (let t = 0.01; t < 6; t += 0.07) { const L = dc('L', t, k), C = dc('C', t, k); near(L.i + L.v, 1); near(C.i + C.v, 1); near(L.v, k * slope((x) => dc('L', x, k).i, t), 1e-5); near(C.i, k * slope((x) => dc('C', x, k).v, t), 1e-5); near(slope((x) => dc('L', x, k).moved, t), L.i, 1e-5); near(slope((x) => dc('C', x, k).moved, t), C.i, 1e-5); }
  near(dc('L', 0).i, 0); near(dc('L', 0).v, 1); near(dc('C', 0).i, 1); near(dc('C', 0).v, 0);
});
test('שלושת הרכיבים וסוללה: סכום המתחים קבוע, מתח הסליל לפי קצב השינוי, ומתח הקבל לפי המטען', () => {
  for (let u = 0.01; u < 25; u += 0.03) { const v = step(u), r = rounded({ R: v.R * V0, L: v.L * V0, C: v.C * V0, S: V0 }); near(v.R + v.L + v.C, 1); near(v.L, slope((x) => step(x).i, u), 1e-5); near(v.i, K * slope((x) => step(x).C, u), 1e-5); near(slope((x) => step(x).moved, u), v.i, 1e-5); near(r.R + r.L + r.C, V0, 1e-6); }
  near(step(0).i, 0); near(step(0).L, 1); near(step(0).C, 0); near(step(25).C, 1, 2e-3); near(step(25).i, 0, 2e-3); assert.ok(step(5).L < 0); assert.equal(step(-0.1).L, 0);
});
test('לכל סצנה יש טקסט, תזמון וקטע קול, באותו סדר, בשתי האנימציות', () => { for (const [o, n, c, id] of [[ORDER, INFO, CUES, 'rlc'], [AC.ORDER, AC.INFO, QAC, 'rlc-ac']] as any) { assert.deepEqual(Object.keys(n), o); assert.deepEqual(Object.keys(c), o); assert.deepEqual((SCRIPTS as any)[id].map((g: any) => g.cmd), o); } });
test('במתח ישר: המתג נסגר בזמן, והקבל נשאר טעון כשפותחים אותו', () => {
  const s = new Battery(false); s.command('cap'); while (s.t < (CUES as any).cap.s[1] + 2.2) s.update(0.01); assert.ok(s.a > 0.5 && s.a < 0.52);
  s.command('again'); for (let k = 0; k < 100; k++) s.update(0.01); s.command('open'); const at = s.a - 0.5; near((s.x as any).open, at); for (let k = 0; k < 50; k++) s.update(0.01); assert.ok(s.a - 0.5 > at); near((s.x as any).open, at);
});
test('בכל סצנה הציור עוצר ברגע שההסבר מדבר עליו', () => {
  const P = (m: string, j: number, d: number) => { const s = new AC.Battery(false); s.command(m); const t = (QAC as any)[m].s[j] + d; while (s.t < t) s.update(0.01); return s.a; };
  near(Math.sin(P('coilac', 1, 2) - Math.PI / 2), 0, 1e-3); near(Math.sin(P('coilac', 2, 2) - Math.PI / 2), 1, 1e-3); near(Math.sin(P('capac', 2, 1.5) - Math.PI / 2), 0, 1e-3);
});
