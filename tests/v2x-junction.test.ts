import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ms, distIn, stopDist, detect, carA, losClear, hazardAt, lightAt, conflictY, startY, P, blockers, LANE, type Scn } from '../src/lib/v2xJunction.ts';

const close = (a: number, b: number, tol: number, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} ≠ ${b}`);
const SCN: Scn[] = ['car', 'light', 'ped', 'ems'];

test('השהיה: הדוגמאות מהשיעור 737001/smart-mobility', () => {
  close(ms(50), 13.89, 0.005, '50 קמ"ש');
  close(distIn(ms(50), 0.1), 1.39, 0.005, '50 קמ"ש, 0.1 s');
  close(distIn(ms(72), 0.05), 1, 1e-9, '72 קמ"ש, 0.05 s');
});

test('דרך עצירה: s = v·t + v²/(2a)', () => {
  close(stopDist(20, 1, 8), 20 + 25, 1e-9);
  close(stopDist(ms(50)), 13.89 + 13.78, 0.02);
  assert.ok(stopDist(ms(100)) > 2 * stopDist(ms(50)), 'דרך הבלימה גדלה בריבוע המהירות');
});

test('קו ראייה: הבניין חוסם, ההודעה לא', () => {
  // רכב A רחוק בדרום, רכב B מאחורי הבניין הדרום־מערבי
  assert.equal(losClear(LANE, -100, -40, -3), false);
  // שניהם ליד הצומת: רואים
  assert.equal(losClear(LANE, -8, -8, -3), true);
  assert.equal(lightAt(0), 'g'); assert.equal(lightAt(P.T - 1), 'y'); assert.equal(lightAt(P.T + 0.1), 'r');
});

test('כל הסכנות מגיעות לנקודת המפגש יחד עם רכב A', () => {
  for (const s of ['car', 'ped', 'ems'] as Scn[]) {
    const h = hazardAt(s, P.T);
    close(h.x, LANE, 1e-9, s); close(h.y, conflictY[s], 1e-9, s);
    close(startY(s, 50) + ms(50) * P.T, conflictY[s], 1e-9);
    // בהתחלה הסכנה מוסתרת
    assert.equal(losClear(LANE, startY(s, 50), hazardAt(s, 0).x, hazardAt(s, 0).y, blockers(s)), false, s);
  }
});

test('ב־50 קמ"ש: חיישנים לבד מאחרים, V2X מספיק', () => {
  for (const s of SCN) {
    const d = detect(s, 50);
    assert.equal(d.okSensor, false, s + ' חיישנים');
    assert.equal(d.okV2x, true, s + ' V2X');
    assert.ok(d.gain > 4, s + ' זמן שהורווח ' + d.gain);
    close(d.tV2x, P.latency, 1e-9);
    // הרכב עם V2X נעצר לפני נקודת המפגש, בלי V2X עובר אותה
    const end = 20;
    assert.ok(carA(s, 50, 'v2x', end).y < conflictY[s], s);
    assert.ok(carA(s, 50, 'sensors', end).y > conflictY[s], s);
    close(carA(s, 50, 'v2x', end).v, 0, 1e-9);
    assert.ok(carA(s, 50, 'v2x', end).y <= -12, s + ' עוצר לפני קו העצירה');
    assert.ok(carA(s, 50, 'v2x', P.T).v === 0, s + ' עוצר לפני שהסכנה מגיעה');
  }
  // ב־30 קמ"ש החיישנים מספיקים ברכב B: המהירות משנה
  assert.equal(detect('car', 30).okSensor, true);
});
