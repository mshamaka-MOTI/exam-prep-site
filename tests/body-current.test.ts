import { test } from 'node:test';
import assert from 'node:assert/strict';
import { current, zone, isHighVoltage, bodyR, contactsFor, FIRST_AID, type Scenario } from '../src/lib/bodyCurrent.ts';

const base: Scenario = { volt: '400dc', path: 'hh', wet: false, gloves: false, shoes: false, contact: 'poles' };
const close = (a: number, b: number, tol: number, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} ≠ ${b}`);

test('הדוגמאות מ־737919/hv-hazards: 400 V ו־12 V יד ליד', () => {
  close(current(base).mA, 400, 1e-9, '400 V');
  assert.equal(zone(current(base).mA), 4);
  const r12 = current({ ...base, volt: '12dc' });
  close(r12.mA, 12, 1e-9, '12 V');
  assert.equal(zone(r12.mA), 2, '12 mA: מורגש, בדרך כלל לא מסוכן');
  // תרגיל הבדיקה בשיעור: 300 V / 1000 Ω = 300 mA
  close((300 / bodyR('hh', false)) * 1000, 300, 1e-9);
});

test('שאלת הבחינה 737913/2025-spring/q14: מברג בטור, 230 V', () => {
  close(current({ ...base, volt: '230ac', path: 'hf', tool: 4000 }).mA, 46, 0.01, 'יבש');
  close(current({ ...base, volt: '230ac', path: 'hf', wet: true, tool: 2000 }).mA, 93.5, 0.1, 'רטוב');
});

test('עור רטוב מגדיל את הזרם', () => {
  assert.ok(current({ ...base, wet: true }).mA > 2 * current(base).mA);
});

test('מערכת צפה: קוטב אחד ושלדה לא סוגרים מעגל, אלא אם יש זליגה', () => {
  const one = current({ ...base, contact: 'chassis' });
  assert.equal(one.mA, 0); assert.equal(one.why, 'no-circuit');
  close(current({ ...base, contact: 'leak' }).mA, 400, 1e-9);
  // ב־12 V המינוס הוא השלדה, ולכן קוטב ושלדה כן סוגרים מעגל
  close(current({ ...base, volt: '12dc', contact: 'chassis' }).mA, 12, 1e-9);
  assert.deepEqual(contactsFor('230ac'), ['poles']);
});

test('הגנה: כפפות חוסמות מסלול דרך הידיים, נעליים דרך הרגליים', () => {
  assert.equal(current({ ...base, gloves: true }).why, 'gloves');
  assert.equal(current({ ...base, shoes: true }).mA, 400, 'נעליים לא עוזרות ביד ליד');
  assert.equal(current({ ...base, path: 'hf', shoes: true }).why, 'shoes');
  assert.equal(current({ ...base, path: 'ff', gloves: true }).mA, 800, 'רגל לרגל: 400/500');
});

test('ספים והגדרת מתח גבוה', () => {
  assert.equal(zone(0), 0); assert.equal(zone(0.5), 1); assert.equal(zone(5), 2); assert.equal(zone(20), 3); assert.equal(zone(30), 4);
  assert.equal(isHighVoltage(48, false), false); assert.equal(isHighVoltage(72, false), true);
  assert.equal(isHighVoltage(24, true), false); assert.equal(isHighVoltage(230, true), true);
  assert.equal(FIRST_AID.length, 5);
});
