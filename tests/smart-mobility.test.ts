import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MICRO_VMAX, tripMinutes, cost, breakEven, cheaper, randomTariffs, carpool, energyWh, energyKwh, rangeKm, rcdTrips, perKm, RULES,
} from '../src/lib/smartMobility.ts';

// הדוגמאות מהשיעור 737003/smart-mobility ומהמבחנים
const close = (a: number, b: number, tol: number, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} ≠ ${b}`);

test('מיקרומוביליות: קילומטר ב־25 קמ"ש = 2.4 דקות', () => {
  assert.equal(MICRO_VMAX, 25);
  close(tripMinutes(1), 2.4, 1e-9);
  close(tripMinutes(2.5), 6, 1e-9);
});

test('נקודת איזון: 5 + 0.5x = 2 + 0.8x → 10 דקות (אביב תשפ"ו)', () => {
  const a = { open: 5, perMin: 0.5 }, b = { open: 2, perMin: 0.8 };
  close(breakEven(a, b)!, 10, 1e-9);
  close(breakEven(b, a)!, 10, 1e-9, 'סדר הפוך');
  assert.equal(cost(a, 20), 15); close(cost(b, 20), 18, 1e-9);
  assert.equal(cheaper(a, b, 20), 'a');
  assert.equal(cheaper(a, b, 5), 'b');
  assert.equal(cheaper(a, b, 10), 'equal');
  assert.equal(breakEven(a, { open: 1, perMin: 0.5 }), null, 'קווים מקבילים');
  // שאלת תרגול mob-03
  close(breakEven({ open: 6, perMin: 0.3 }, { open: 2, perMin: 0.5 })!, 20, 1e-9);
});

test('תעריפים אקראיים: נקודת איזון שלמה, א׳ פתיחה יקרה ודקה זולה', () => {
  for (let i = 0; i < 300; i++) {
    const { a, b, x } = randomTariffs();
    assert.ok(a.open > b.open && a.perMin < b.perMin);
    close(breakEven(a, b)!, x, 1e-6);
    assert.equal(cheaper(a, b, x + 1), 'a');
    assert.equal(cheaper(a, b, x - 1), 'b');
  }
});

test('carpool: 40 ק"מ, 2 ש"ח לק"מ, 22 ימים, ארבעה אנשים (אביב תשפ"ה)', () => {
  const c = carpool(40, 2, 22, 4);
  assert.equal(c.alone, 3520);
  assert.equal(c.share, 880);
  assert.equal(c.saved, 2640);
});

test('אנרגיה וטווח: 220 V, 10 A, שעתיים', () => {
  assert.equal(energyWh(220, 10, 2), 4400);
  close(energyKwh(220, 10, 2), 4.4, 1e-9);
  close(rangeKm(4.4, 6), 26.4, 1e-9, 'השיעור: 6 ק"מ לקוט"ש');
  close(rangeKm(4.4, 5), 22, 1e-9, 'אביב תשפ"ג: 5 ק"מ לקוט"ש');
  close(energyKwh(230, 10, 3), 6.9, 1e-9, 'mob-04');
});

test('כללי טעינה ביתית ומפסק פחת 0.03 A', () => {
  assert.equal(rcdTrips(0.02), false);
  assert.equal(rcdTrips(0.03), false);
  assert.equal(rcdTrips(0.05), true);
  assert.equal(RULES.rcd.prevents, 'shock');
  assert.equal(RULES.socket.prevents, 'fire');
  assert.equal(RULES.onecar.prevents, 'overcurrent');
});

test('start-stop: בלי עמידה אין הבדל; עם עמידה הפליטה לק"מ עולה רק בלי start-stop', () => {
  close(perKm(10, 0.1, 0, 0.05, false), 0.1, 1e-12);
  assert.ok(perKm(10, 0.1, 6, 0.05, false) > perKm(10, 0.1, 6, 0.05, true));
  close(perKm(10, 0.1, 6, 0.05, true), 0.1, 1e-12);
  close(perKm(10, 0.1, 6, 0.05, false), 0.13, 1e-12);
});
