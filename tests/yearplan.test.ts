// בדיקות למנוע התוכנית השנתית של המורה. הרצה: node --test tests/yearplan.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  allocate, planClass, hoursByDay, closedReason, cleanPlan, emptyPlan, toCsv, weekStart, cellKey,
  type YPlan, type YExam, type YClass,
} from '../src/lib/yearplan.ts';
import { YEAR_5787 } from '../src/data/schoolyear.ts';

const exam: YExam = {
  code: '737923', name: 'שאלון בדיקה', body: 'moe',
  dates: [{ date: '2027-03-18' }],
  topics: [
    { id: 'x/a', title: 'א', order: 1, past: 10, weight: 1, focus: 3, labs: [] },
    { id: 'x/b', title: 'ב', order: 2, past: 0, weight: 0, focus: 0, labs: [] },
    { id: 'x/c', title: 'ג', order: 3, past: 5, weight: 0.5, focus: 0, labs: [] },
  ],
};
const cls = (over: Partial<YClass> = {}): YClass => ({ id: 'c1', name: 'יג 1', exam: '737923', topics: ['x/c', 'x/a', 'x/b'], examDate: '2027-03-18', reviewWeeks: 3, ...over });
function plan(over: Partial<YPlan> = {}): YPlan {
  // ראשון: 2 שעות, שלישי: 3 שעות = 5 שעות שבועיות
  const grid = { [cellKey(0, 1)]: 'c1', [cellKey(0, 2)]: 'c1', [cellKey(2, 3)]: 'c1', [cellKey(2, 4)]: 'c1', [cellKey(2, 5)]: 'c1', [cellKey(1, 1)]: 'other' };
  return { v: 1, year: '5787', start: '2027-01-03', days: 5, periods: 10, grid, classes: [cls()], blocked: [], updated: 0, ...over };
}

test('allocate: סכום מדויק, לפחות 1 לכל אחד, יחסי למשקל', () => {
  const a = allocate([3, 1, 2], 30);
  assert.equal(a.reduce((s, x) => s + x, 0), 30);
  assert.ok(a.every((x) => x >= 1));
  assert.ok(a[0] > a[2] && a[2] > a[1]);
  assert.deepEqual(allocate([1, 1, 1], 2), [1, 1, 0]);
  assert.deepEqual(allocate([1, 2], 0), [0, 0]);
});

test('hoursByDay סופר רק את הכיתה ורק ימים במערכת', () => {
  assert.deepEqual(hoursByDay(plan(), 'c1'), [2, 0, 3, 0, 0, 0, 0]);
  const p = plan({ grid: { [cellKey(5, 1)]: 'c1' } });
  assert.equal(hoursByDay(p, 'c1')[5], 0, 'שישי לא נספר בשבוע של 5 ימים');
  assert.equal(hoursByDay({ ...p, days: 6 }, 'c1')[5], 1);
});

test('closedReason: חגים מהלוח הרשמי וימים חסומים', () => {
  assert.equal(closedReason('2027-04-20', YEAR_5787, []), 'פסח');
  assert.equal(closedReason('2027-04-29', YEAR_5787, []), null, 'אסרו חג פסח הוא יום לימודים');
  assert.equal(closedReason('2027-03-23', YEAR_5787, []), 'פורים');
  assert.equal(closedReason('2027-01-05', YEAR_5787, [{ from: '2027-01-05', to: '2027-01-05', label: 'טיול' }]), 'טיול');
});

test('planClass: שעות נטו אחרי חגים, חזרה לפני הבחינה, כל השעות משובצות', () => {
  const cp = planClass(plan(), cls(), exam, YEAR_5787);
  assert.equal(cp.weekly, 5);
  // פורים (23–24/3) אחרי הבחינה (18/3), אז לא מוריד שעות בתוכנית הזאת
  const taught = cp.weeks.flatMap((w) => w.items).reduce((s, i) => s + i.hours, 0);
  assert.equal(taught, cp.totals.teach, 'כל שעות ההוראה שובצו לנושאים');
  assert.equal(cp.topics.reduce((s, t) => s + t.hours, 0), cp.totals.teach);
  // סדר לפי order: א, ב, ג
  assert.deepEqual(cp.topics.map((t) => t.id), ['x/a', 'x/b', 'x/c']);
  // הנושא עם הכי הרבה משקל (בחינות עבר + מיקוד) מקבל הכי הרבה שעות
  assert.ok(cp.topics[0].hours > cp.topics[2].hours && cp.topics[2].hours > cp.topics[1].hours);
  // 3 שבועות חזרה, הבחינה ביום חמישי 18/3: שבוע הבחינה + שני השבועות שלפניו
  const rev = cp.weeks.filter((w) => w.kind === 'review' || (w.kind === 'exam' && w.hours > 0));
  assert.equal(rev.length, 3);
  assert.equal(cp.weeks.find((w) => w.exam)?.start, weekStart('2027-03-18'));
  assert.ok(cp.weeks.filter((w) => w.kind === 'review').every((w) => !w.items.length), 'בשבועות חזרה אין נושאים חדשים');
  assert.ok(cp.weeks.filter((w) => w.start > '2027-03-18').every((w) => w.kind === 'after' && !w.items.length));
  // 2027-01-03 עד 2027-03-17: 11 שבועות מלאים × 5 = 55 שעות (אין חגים בטווח)
  assert.equal(cp.totals.available, 55);
  assert.equal(cp.totals.review, 15);
  assert.equal(cp.totals.teach, 40);
});

test('planClass: חג מוריד שעות, ושבוע חג שלם הוא חופשה', () => {
  const cp = planClass(plan({ start: '2027-03-28' }), cls({ examDate: '2027-06-01', reviewWeeks: 2 }), exam, YEAR_5787);
  const pesach = cp.weeks.find((w) => w.start === '2027-04-18')!; // 18–24/4 כולו פסח
  assert.equal(pesach.kind, 'off');
  assert.equal(pesach.hours, 0);
  assert.equal(pesach.lost, 5);
  assert.ok(pesach.events.includes('פסח'));
  const half = cp.weeks.find((w) => w.start === '2027-04-11')!; // ראשון 11/4 לימודים, שלישי 13/4 פסח
  assert.equal(half.hours, 2);
  assert.equal(half.lost, 3);
  const indep = cp.weeks.find((w) => w.start === '2027-05-09')!; // יום העצמאות ברביעי: לא נוגע לכיתה
  assert.equal(indep.hours, 5);
  assert.ok(indep.notes.some((n) => n.includes('12:00')), 'יום הזיכרון מוצג כהערה');
});

test('planClass: ימים חסומים של המורה', () => {
  const cp = planClass(plan({ blocked: [{ from: '2027-01-10', to: '2027-01-16', label: 'סמינר' }] }), cls(), exam, YEAR_5787);
  const w = cp.weeks.find((x) => x.start === '2027-01-10')!;
  assert.equal(w.kind, 'off');
  assert.deepEqual(w.events, ['סמינר']);
  assert.equal(cp.totals.available, 50);
});

test('planClass: אזהרות', () => {
  assert.ok(planClass(plan({ grid: {} }), cls(), exam, YEAR_5787).warnings.some((w) => w.includes('אין לכיתה שעות')));
  assert.ok(planClass(plan(), cls({ topics: [] }), exam, YEAR_5787).warnings.some((w) => w.includes('לא נבחרו')));
  const tight = planClass(plan({ start: '2027-03-01' }), cls({ reviewWeeks: 2 }), exam, YEAR_5787);
  assert.ok(tight.topics.every((t) => t.hours >= 1));
  const none = planClass(plan({ start: '2027-03-07' }), cls({ reviewWeeks: 5 }), exam, YEAR_5787);
  assert.ok(none.warnings.some((w) => w.includes('אין זמן')));
});

test('planClass: בלי בחינה – עד סוף השנה', () => {
  const cp = planClass(plan(), cls({ examDate: '', reviewWeeks: 0 }), exam, YEAR_5787);
  assert.ok(cp.weeks.every((w) => w.kind !== 'after'));
  const last = cp.weeks.filter((w) => w.items.length).pop()!;
  assert.ok(last.start >= '2027-06-01');
});

test('cleanPlan דוחה זבל ומנקה שדות', () => {
  assert.equal(cleanPlan(null), null);
  assert.equal(cleanPlan({ v: 2 }), null);
  const p = cleanPlan({ ...plan(), grid: { '0-1': 'c1', bad: 'x', '1-2': 5 }, blocked: [{ from: '2027-01-01', to: '2026-01-01' }, { from: 'x' }], classes: [{ id: 'c1', exam: '737923', reviewWeeks: 99 }] })!;
  assert.deepEqual(p.grid, { '0-1': 'c1' });
  assert.deepEqual(p.blocked, [{ from: '2027-01-01', to: '2027-01-01', label: '' }]);
  assert.equal(p.classes[0].reviewWeeks, 12);
  assert.deepEqual(p.classes[0].topics, []);
});

test('emptyPlan מתחיל היום, ו־toCsv מוציא שורות לכל שבוע ונושא', () => {
  assert.equal(emptyPlan(YEAR_5787, '2026-12-27').start, '2026-12-27');
  assert.equal(emptyPlan(YEAR_5787, '2026-07-01').start, YEAR_5787.start);
  const csv = toCsv([planClass(plan(), cls(), exam, YEAR_5787)]);
  assert.ok(csv.startsWith('﻿'));
  assert.ok(csv.includes('יג 1'));
  assert.ok(csv.includes('חזרה לבחינה'));
});
