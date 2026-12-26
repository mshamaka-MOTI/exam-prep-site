import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MU0, NU_C, muAt, etaAt, tc, shaftTorque, shaftSpeed, wpSolid, wpTube, tauMPa, critFactor,
  brakeZ, sideDiff, stallVerdict, regDecision, ZONE_309,
} from '../src/lib/engineerCalc.ts';

// מעבדת engineer-calc: החישובים זהים לדוגמאות שבשיעור 97006/engineer-topics ובשאלות התרגול שלו
const close = (a: number, b: number, tol: number, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} ≠ ${b}`);

test('ממיר מומנט: הדוגמה מהשיעור ו־eng-02', () => {
  const r = tc(150, 2000, 1000, 1.5);
  close(r.nu, 0.5, 1e-12); close(r.MT, 225, 1e-9); close(r.eta, 0.75, 1e-12);
  close(tc(100, 2400, 1200, 1.6).eta, 0.8, 1e-12, 'eng-02');
});

test('אופיין להמחשה: מתאים למה שהשיעור אומר', () => {
  assert.ok(MU0 >= 2 && MU0 <= 2.5, 'יחס מומנט בזינוק 2–2.5');
  assert.ok(NU_C >= 0.85 && NU_C <= 0.9, 'נקודת צימוד 0.85–0.9');
  close(muAt(0), MU0, 1e-12); close(etaAt(0), 0, 1e-12, 'בזינוק הנצילות אפס');
  close(muAt(NU_C), 1, 1e-12); close(muAt(0.95), 1, 1e-12, 'אחרי נקודת הצימוד μ = 1');
  close(muAt(0.5), 1.5, 0.02, 'הדוגמה מהשיעור: μ ≈ 1.5 ב־ν = 0.5');
  for (let nu = 0.01; nu < 1; nu += 0.01) assert.ok(muAt(nu) <= muAt(nu - 0.01) + 1e-12, 'μ לא עולה');
});

test('גל הינע: מומנט, סל"ד ומאמץ פיתול כמו בשיעור', () => {
  close(shaftTorque(200, 3.5, 0.95), 665, 1e-9);
  close(shaftSpeed(3500, 3.5), 1000, 1e-9);
  close(wpSolid(0.03), 5.3e-6, 0.01e-6);
  close(tauMPa(665, wpSolid(0.03)), 125, 1);
  // צינור עם קוטר פנימי אפס = גל מלא; צינור חלש מעט יותר מגל מלא באותו קוטר חיצוני
  close(wpTube(0.05, 0), wpSolid(0.05), 1e-15);
  assert.ok(wpTube(0.05, 0.04) < wpSolid(0.05) && wpTube(0.05, 0.04) > 0.5 * wpSolid(0.05));
});

test('מהירות קריטית: יורדת עם ריבוע האורך, עולה עם הקוטר', () => {
  close(critFactor({ D: 0.06, d: 0.054, L: 1.6 }, { D: 0.06, d: 0.054, L: 0.8 }), 4, 1e-9, 'חצי אורך = פי 4');
  assert.ok(critFactor({ D: 0.06, d: 0.054, L: 1 }, { D: 0.08, d: 0.072, L: 1 }) > 1);
});

test('כושר בלימה: הדוגמה מהשיעור ו־eng-05', () => {
  close(brakeZ([2800, 2700, 1600, 1300], 1500), 57, 0.2);
  close(brakeZ([3000, 3000, 1500, 1500], 1500), 61.2, 0.1);
  close(sideDiff(1600, 1300), 18.75, 1e-9); close(sideDiff(1300, 1600), 18.75, 1e-9);
});

test('בדיקת חנק ותקנות 308–309', () => {
  assert.equal(stallVerdict(2800, 2400), 'high');
  assert.equal(stallVerdict(2000, 2400), 'low');
  assert.equal(stallVerdict(2420, 2400), 'ok');
  assert.equal(regDecision({ zone: 'airbag' }), 'ban309');
  assert.equal(regDecision({ zone: 'frame', repaired: true }), 'toTest');
  assert.equal(regDecision({ zone: 'fender' }), 'none');
  assert.equal(regDecision({ inspector: true }), 'notice308');
  assert.equal(regDecision({ zone: 'floor', assessorPct: 65 }), 'total');
  assert.equal(regDecision({ zone: 'floor', assessorPct: 45 }), 'ban309', 'עד 60% אינו אבדן גמור');
  assert.equal(ZONE_309.length, 7);
});
