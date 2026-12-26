import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LESSON_PARTS, DEMO_PARTS, analyze, summary, classOf, laborPrice, quoteTotal, chargedHours,
  utilization, efficiency, productivity, reorderPoint,
} from '../src/lib/paretoAbc.ts';

const close = (a: number, b: number, tol: number, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} ≠ ${b}`);

test('פארטו: הדוגמה מהשיעור 737003/service-center', () => {
  const { rows, total, units } = analyze(LESSON_PARTS);
  assert.equal(total, 43000);
  assert.equal(units, 145);
  assert.deepEqual(rows.map((r) => r.value), [30000, 10000, 3000]);
  // "מחשבי הרכב הם כ־3% מהפריטים אבל כ־70% מהערך"
  close(rows[0].qtyShare, 3, 0.5, 'אחוז מהפריטים');
  close(rows[0].share, 70, 0.5, 'אחוז מהערך');
  // "5 מחשבי רכב שווים יותר מ־140 רפידות ומסננים יחד"
  assert.ok(rows[0].value > rows[1].value + rows[2].value);
  close(rows[1].cum, 93.02, 0.01);
  close(rows[2].cum, 100, 1e-9);
  assert.deepEqual(rows.map((r) => r.cls), ['A', 'B', 'C']);
});

test('ABC: גבולות 80/15/5 ומחסן לדוגמה', () => {
  assert.equal(classOf(95, true), 'A', 'הפריט הראשון תמיד A');
  assert.equal(classOf(80, false), 'A');
  assert.equal(classOf(80.01, false), 'B');
  assert.equal(classOf(95, false), 'B');
  assert.equal(classOf(95.01, false), 'C');
  const { rows, total } = analyze(DEMO_PARTS);
  assert.equal(total, 100000);
  assert.deepEqual(rows.map((r) => r.name).slice(0, 3), ['מחשב מנוע', 'ערכת מצמד', 'משאבת מים']);
  const s = summary(rows);
  assert.equal(s.A.n, 3); assert.equal(s.B.n, 3); assert.equal(s.C.n, 4);
  close(s.A.valueShare, 79, 1e-9); close(s.B.valueShare, 16, 1e-9); close(s.C.valueShare, 5, 1e-9);
  assert.ok(s.A.qtyShare < 10, 'מעט יחידות, רוב הערך');
  // אחוזים מצטברים עולים ומסתיימים ב־100
  rows.forEach((r, i) => i && assert.ok(r.cum >= rows[i - 1].cum));
  close(rows.at(-1)!.cum, 100, 1e-9);
  // טבלה ריקה לא קורסת
  assert.equal(analyze([]).total, 0);
});

test('זמן תקן, הצעת מחיר ומדדי ביצוע (הדוגמה מהשיעור)', () => {
  assert.equal(laborPrice(3, 250), 750);
  assert.equal(quoteTotal(3, 250, 1200), 1950);
  assert.equal(chargedHours(3, 3.5), 3, 'סעיף 139: מחייבים לפי זמן התקן, לא יותר');
  // מכונאי 8 שעות במוסך, 7 שעות על רכבים, עבודות ששוות 8.4 שעות תקן
  close(utilization(7, 8), 87.5, 1e-9);
  close(efficiency(8.4, 7), 120, 1e-9);
  close(productivity(8.4, 8), 105, 1e-9);
  close((utilization(7, 8) * efficiency(8.4, 7)) / 100, productivity(8.4, 8), 1e-9, 'פריון = ניצולת × יעילות');
  close(utilization(6, 8), 75, 1e-9, 'שאלת הבדיקה בשיעור');
  // נקודת הזמנה: 6 · 3 + 10 = 28, ו־4 · 5 + 6 = 26
  assert.equal(reorderPoint(6, 3, 10), 28);
  assert.equal(reorderPoint(4, 5, 6), 26);
});
