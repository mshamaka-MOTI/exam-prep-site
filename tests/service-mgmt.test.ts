import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  QUADS, quadOf, MX_ITEMS, plannedHours, dayPlan, availableHours, TIME_WASTERS, NOT_WASTERS,
  BP_CHAPTERS, BP_ITEMS, LESSON_TB, totals, missingAmount, randomTB, applyError, ERRORS, EQUITY,
  RECRUIT_STEPS, TRAIN_STEPS, herzbergOf, HYGIENE, MOTIVATORS, type ErrKind,
} from '../src/lib/serviceMgmt.ts';

// מעבדת ניהול מרכז שירות: הכול לפי השיעור 737001/people-management

test('מטריצת דחוף־חשוב', () => {
  assert.equal(quadOf(true, true), 'do');
  assert.equal(quadOf(false, true), 'plan', 'חשוב ולא דחוף = מתכננים');
  assert.equal(quadOf(true, false), 'deleg', 'דחוף ולא חשוב = מאצילים');
  assert.equal(quadOf(false, false), 'drop');
  assert.equal(QUADS.plan.action, 'מתכננים');
  // הדוגמאות מהשיעור במקום הנכון
  const q = (t: string) => { const m = MX_ITEMS.find((x) => x.t.includes(t))!; return quadOf(m.urgent, m.important); };
  assert.equal(q('הדרכת עובדים'), 'plan');
  assert.equal(q('תקלת בטיחות'), 'do');
  assert.equal(q('הזמנת חלקים'), 'deleg');
  assert.equal(q('דואר אלקטרוני'), 'drop');
  (['do', 'plan', 'deleg', 'drop'] as const).forEach((id) => assert.ok(MX_ITEMS.some((m) => quadOf(m.urgent, m.important) === id)));
});

test('תכנון יום: מרווח 15–20%', () => {
  assert.equal(availableHours(3, 8), 24);
  assert.ok(Math.abs(plannedHours(24, 20) - 19.2) < 1e-9);
  assert.ok(Math.abs(plannedHours(40, 15) - 34) < 1e-9);
  const d = dayPlan(3, 8, 20, 6);
  assert.ok(Math.abs(d.margin - 4.8) < 1e-9);
  assert.ok(Math.abs(d.overflow - 1.2) < 1e-9, 'גוזלי זמן שעוברים את המרווח דוחים עבודה');
  assert.equal(dayPlan(3, 8, 20, 2).overflow, 0);
  assert.equal(TIME_WASTERS.filter((w) => NOT_WASTERS.includes(w)).length, 0);
});

test('תוכנית עסקית: 9 פרקים, כל פריט שייך לפרק קיים', () => {
  assert.equal(BP_CHAPTERS.length, 9);
  const ids = new Set(BP_CHAPTERS.map((c) => c.id));
  BP_ITEMS.forEach((i) => assert.ok(ids.has(i.ch), i.t));
  assert.equal(BP_ITEMS.find((i) => i.t.includes('נקודת האיזון'))!.ch, 'fin');
  assert.equal(BP_ITEMS.find((i) => i.t.includes('מתחרים'))!.ch, 'market');
  assert.equal(BP_ITEMS.find((i) => i.t.includes('מנהל המקצועי'))!.ch, 'staff');
});

test('מאזן בוחן: הדוגמה מהשיעור ומאזנים אקראיים', () => {
  const t = totals(LESSON_TB);
  assert.equal(t.debit, 385000);
  assert.equal(t.credit, 385000);
  assert.ok(t.balanced);
  assert.equal(missingAmount(LESSON_TB, 7), 210000);
  assert.equal(missingAmount(LESSON_TB, 1), 120000);
  let seed = 1;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 200; k++) {
    const tb = randomTB(rnd);
    assert.ok(totals(tb).balanced);
    assert.ok(tb[EQUITY].amount >= 10000);
    tb.forEach((a) => assert.equal(a.amount % 1000, 0));
  }
  // מה מאזן הבוחן מגלה ומה לא
  (Object.keys(ERRORS) as ErrKind[]).forEach((k) => {
    const r = applyError(LESSON_TB, k, 5000);
    assert.equal(!totals(r.tb).balanced, ERRORS[k].shows, k);
  });
  assert.equal(totals(applyError(LESSON_TB, 'one-side', 7000).tb).diff, 7000);
  assert.equal(applyError(LESSON_TB, 'not-recorded', 7000).row, -1);
});

test('גיוס, הדרכה והרצברג', () => {
  assert.deepEqual(RECRUIT_STEPS.map((s) => s.name), ['הגדרת תפקיד', 'מקורות גיוס', 'סינון וראיון', 'קבלה', 'קליטה']);
  assert.deepEqual(TRAIN_STEPS.map((s) => s.name), ['זיהוי צורך', 'תכנון', 'ביצוע', 'הערכה']);
  assert.equal(herzbergOf('שכר'), 'hyg');
  assert.equal(herzbergOf('הכרה'), 'mot');
  assert.equal(herzbergOf('משהו'), null);
  assert.equal(HYGIENE.filter((h) => MOTIVATORS.includes(h)).length, 0);
});
