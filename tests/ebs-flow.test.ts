import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ebs, approach, suspect, PRE_BAR, WEAR_MAX, P_MAX, TAU } from '../src/lib/ebsFlow.ts';

const base = { pedal: 0.5, load: 'loaded' as const, fault: 'none' as const };

test('מצב רגיל: פקודה חשמלית, ABS וחלוקה לפי עומס', () => {
  const o = ebs(base);
  assert.equal(o.mode, 'ebs');
  assert.equal(o.abs, true); assert.equal(o.loadSplit, true); assert.equal(o.lamp, false);
  assert.equal(o.backupValveOpen, false, 'שסתום הגיבוי חוסם את מעגל הגיבוי לאחורי כשה־EBS תקין');
  assert.deepEqual(o.actual, o.desired);
  // ריקה: פחות לחץ בסרן האחורי באותה לחיצה
  const e = ebs({ ...base, load: 'empty' });
  assert.ok(e.actual.r < o.actual.r);
  assert.equal(e.actual.f, o.actual.f);
});

test('גיבוי פנאומטי בתקלת נתיך או יחידה: בולם, בלי ABS, בלי חלוקה לפי עומס, איטי, נורית', () => {
  for (const fault of ['fuse', 'ecu'] as const) {
    const full = ebs({ ...base, fault, load: 'empty' });
    assert.equal(full.mode, 'backup');
    assert.equal(full.abs, false); assert.equal(full.loadSplit, false); assert.equal(full.lamp, true);
    assert.ok(full.actual.f > 0 && full.actual.r > 0, 'הבלמים עובדים');
    assert.equal(full.backupValveOpen, true);
    assert.equal(full.desired, null);
    assert.ok(full.tau > TAU.ebs, 'תגובה איטית יותר');
    // אין וסת לפי עומס: ריקה וטעונה מקבלות אותו לחץ אחורי
    assert.equal(full.actual.r, ebs({ ...base, fault, load: 'loaded' }).actual.r);
    assert.ok(full.actual.r > ebs({ ...base, load: 'empty' }).actual.r, 'בגיבוי משאית ריקה נבלמת חזק מדי מאחור');
  }
});

test('דחיפת לחץ של כ־2 bar לנגרר רק בתחילת הבלימה', () => {
  const start = ebs({ ...base, pedal: 0.1, t: 0.1 });
  assert.equal(start.pre, true);
  assert.equal(start.desired!.t, PRE_BAR);
  const later = ebs({ ...base, pedal: 0.1, t: 2 });
  assert.equal(later.pre, false);
  assert.ok(later.desired!.t < PRE_BAR);
  assert.equal(ebs({ ...base, pedal: 0, t: 0.1 }).pre, false);
  assert.equal(ebs({ ...base, fault: 'fuse', pedal: 0.1, t: 0.1 }).pre, false);
});

test('השוואת בלאי: עד 0.5 bar הפרש, רק בבלימה רגילה', () => {
  const plain = ebs({ ...base, pedal: 0.4 });
  const w = ebs({ ...base, pedal: 0.4, worn: 'r' });
  assert.equal(w.wear, WEAR_MAX);
  assert.ok(w.actual.r < plain.actual.r && w.actual.f > plain.actual.f);
  assert.ok(Math.abs((plain.actual.r - w.actual.r) + (w.actual.f - plain.actual.f) - WEAR_MAX) < 1e-9);
  assert.equal(ebs({ ...base, pedal: 0.95, worn: 'r' }).wear, 0, 'לא בבלימה חזקה');
  assert.equal(ebs({ ...base, pedal: 0.4, worn: 'r', fault: 'ecu' }).wear, 0, 'לא בגיבוי');
});

test('קו אספקה לנגרר נקרע: הנגרר נבלם לבד', () => {
  const o = ebs({ ...base, pedal: 0, fault: 'supply' });
  assert.equal(o.trailerAuto, true);
  assert.equal(o.mode, 'ebs');
});

test('אבחון: רצוי מול בפועל ומד לחץ מול סורק', () => {
  const m = ebs({ ...base, fault: 'mod-r' });
  assert.ok(m.scanner!.r < m.desired!.r - 0.3, 'מודולטור: בפועל נמוך מהרצוי');
  assert.equal(m.actual.r, m.scanner!.r, 'מד הלחץ מסכים עם הסורק');
  assert.deepEqual(suspect(m), ['r']);
  const s = ebs({ ...base, fault: 'sens-t' });
  assert.equal(s.actual.t, s.desired!.t);
  assert.ok(Math.abs(s.actual.t - s.scanner!.t) > 0.3, 'חיישן: מד הלחץ שונה מהסורק');
  assert.deepEqual(suspect(s), ['t']);
  assert.deepEqual(suspect(ebs(base)), []);
});

test('עליית לחץ: מתקרבת ליעד', () => {
  const p = approach(0, 6, 0.12, 0.12);
  assert.ok(p > 3.5 && p < 4.2);
  assert.ok(approach(0, 6, 0.12, 0.6) < p, 'בגיבוי לאט יותר');
  assert.equal(P_MAX.rLoaded > P_MAX.rEmpty, true);
});
