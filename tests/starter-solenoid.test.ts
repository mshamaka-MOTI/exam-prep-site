import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  stateAt, soundOf, pullVoltage, totalRatio, pinionRatio, pinionRpm, crankRpm, planetarySpeeds,
  T_ON, T_CLOSE, T_OFF, T_RET, T_END, CHAT_PULL,
} from '../src/lib/starter-solenoid.ts';

const close = (a: number, b: number, tol: number, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} ≠ ${b}`);

test('הדוגמה מ־737911/electrical: 4 · 135 / 9 ו־167 סל"ד', () => {
  close(pinionRatio(135, 9), 15, 1e-9, 'יחס גלגל קטן–גלגל תנופה');
  close(totalRatio(4, 135, 9), 60, 1e-9, 'יחס כולל');
  close(pinionRpm(10000, 4), 2500, 1e-9, 'סל"ד הגלגל הקטן');
  assert.equal(Math.round(crankRpm(10000, 4, 135, 9)), 167);
  close(2500 / 15, crankRpm(10000, 4, 135, 9), 1e-9, 'שתי הדרכים לחשב');
});

test('תמסורת פלנטרית עם טבעת נייחת: 12/12/36 נותן 4:1', () => {
  const s = planetarySpeeds(12, 12);
  assert.equal(s.ringTeeth, 36);
  close(s.ratio, 4, 1e-9);
  close(s.carrier, 0.25, 1e-9, 'המוביל ברבע ממהירות השמש');
  close(s.planet, -0.5, 1e-9, 'הלוויין מסתובב הפוך');
  // בדיקת מגע: נקודת המגע עם הטבעת הנייחת עומדת (מהירות היקפית אפס)
  const rs = 12, rp = 12, rc = rs + rp;
  close(s.carrier * rc + s.planet * rp, 0, 1e-9, 'מגע עם הטבעת');
  close(s.carrier * rc - s.planet * rp, 1 * rs, 1e-9, 'מגע עם השמש');
});

test('רצף תקין: שני הסלילים, אחר כך רק החזקה, ואז חזרה', () => {
  const rest = stateAt(0);
  assert.equal(rest.phase, 'rest'); assert.equal(rest.pull + rest.hold + rest.motor, 0);
  const p = stateAt((T_ON + T_CLOSE) / 2);
  assert.equal(p.phase, 'pull');
  assert.ok(p.pull > 0.5 && p.hold > 0.5, 'שני הסלילים מוליכים');
  assert.ok(p.motor > 0 && p.motor < 0.3, 'זרם המשיכה עובר במנוע: מסתובב לאט');
  assert.equal(p.crank, 'slow'); assert.equal(p.contacts, false);
  assert.ok(pullVoltage(p.v50, p.vM) > 5, 'יש מתח על סליל המשיכה');
  const c = stateAt(1);
  assert.equal(c.phase, 'closed'); assert.equal(c.pull, 0, 'סליל המשיכה מפסיק'); assert.equal(c.hold, 1);
  assert.equal(pullVoltage(c.v50, c.vM), 0, 'אותו מתח בשני הקצוות');
  assert.ok(c.motor > 0.4); assert.equal(c.crank, 'full'); assert.ok(c.conduct);
  const r = stateAt(T_OFF + T_RET / 2);
  assert.equal(r.phase, 'release'); assert.equal(r.hold, 0); assert.equal(r.motor, 0);
  assert.ok(r.plunger > 0 && r.plunger < 1, 'הקפיץ מחזיר');
  assert.equal(stateAt(T_END).phase, 'rest');
  // זרם המנוע אחרי הסגירה: שיא ואז ירידה
  assert.ok(stateAt(T_CLOSE + 0.001).motor > stateAt(T_CLOSE + 0.5).motor);
});

test('תקלות: התסמינים כמו בטבלה שבשיעור', () => {
  // מגעים שרופים: קליק, אין סיבוב, סליל המשיכה ממשיך להוליך כי הדק M בלי מתח
  const k = stateAt(1, 'contacts');
  assert.equal(soundOf('contacts'), 'click'); assert.equal(k.crank, 'none'); assert.equal(k.plunger, 1);
  assert.ok(k.pull > 0); assert.ok(pullVoltage(k.v50, k.vM) > 5); assert.equal(k.conduct, false);
  // נתק בהדק 50: אין קליק, הבוכנה לא זזה
  for (let t = 0; t < T_END; t += 0.01) { const s = stateAt(t, 't50'); assert.equal(s.plunger, 0); assert.equal(s.pull + s.hold + s.motor, 0); }
  assert.equal(soundOf('t50'), 'none');
  // סליל החזקה פתוח: הבוכנה הולכת וחוזרת שוב ושוב, ואין זרם החזקה
  assert.equal(soundOf('hold'), 'chatter');
  let ups = 0, prev = 0;
  for (let t = 0; t < T_OFF; t += 0.005) { const s = stateAt(t, 'hold'); assert.equal(s.hold, 0); if (s.plunger > 0.95 && prev <= 0.95) ups++; prev = s.plunger; }
  assert.ok(ups >= 3, 'כמה נקישות: ' + ups);
  assert.equal(stateAt(T_ON + CHAT_PULL / 2, 'hold').pull, 1);
  // מצבר חלש: קליק, זרם מנוע קטן, סיבוב חלש
  const b = stateAt(1, 'battery');
  assert.equal(b.crank, 'weak'); assert.ok(b.motor < stateAt(1).motor); assert.ok(b.v50 < stateAt(1).v50 || b.v50 <= 7);
});
