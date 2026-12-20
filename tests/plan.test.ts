// בדיקות למנוע התוכנית האישית. הרצה: npm test (node --test, בלי ספריות)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  weeklyGoal, todayTasks, streak, readiness, weekProgress, weeksCompleted, phase, daysLeft, topicTarget, addDays,
  type Plan, type ExamData, type Marks, type Hist,
} from '../src/lib/plan.ts';
import type { TopicState, Status } from '../src/lib/progress.ts';

const TODAY = '2027-01-10'; // יום ראשון
const noon = (k: string) => Date.parse(k + 'T10:00:00Z'); // צהריים בישראל

function exam(code: string, topics: number, perTopic = 8): ExamData {
  const ts = Array.from({ length: topics }, (_, i) => ({
    id: `${code}/t${i}`, title: `נושא ${i}`, weight: i === 0 ? 1 : 0, pastCount: i === 0 ? 5 : 0,
    qids: Array.from({ length: perTopic }, (_, j) => `${code}/q${i}-${j}`),
  }));
  return {
    code, name: 'שאלון ' + code, base: '/',
    topics: ts,
    titles: Object.fromEntries(ts.flatMap((t) => t.qids.map((q) => [q, 'שאלה ' + q]))),
    sittings: [
      { id: 's1', label: 'מועד 1', qids: ts.flatMap((t) => t.qids.slice(0, 2)) },
      { id: 's2', label: 'מועד 2', qids: ts.flatMap((t) => t.qids.slice(2, 4)) },
    ],
  };
}
function plan(date: string, intensity: Plan['intensity'] = 'regular', extra: Plan['exams'] = []): Plan {
  return { v: 1, main: '97006', exams: [{ code: '97006', date, sitting: 'א' }, ...extra], intensity, days: [0, 1, 2, 3, 4, 5], hour: '18:00', board: false, created: noon('2027-01-01'), updated: 0 };
}
const state = (t: ExamData['topics'][number], status: Status): TopicState => ({ topic: t, done: 0, acc: null, quiz: null, last: 0, status });

test('phase לפי ימים לבחינה', () => {
  assert.equal(phase(40), 'build');
  assert.equal(phase(28), 'strengthen');
  assert.equal(phase(15), 'strengthen');
  assert.equal(phase(14), 'final');
  assert.equal(phase(null), 'done');
  assert.equal(daysLeft(plan('2027-01-20'), TODAY), 10);
  assert.equal(daysLeft(plan('2027-01-01'), TODAY), null);
});

test('topicTarget: נושא חוזר מקבל עד פי 1.5, ולא יותר משאלות שיש', () => {
  const d = exam('97006', 2, 20);
  assert.equal(topicTarget(d.topics[0]), 12);
  assert.equal(topicTarget(d.topics[1]), 8);
  assert.equal(topicTarget({ ...d.topics[1], qids: ['a', 'b', 'c'] }), 3);
});

test('weeklyGoal: רחוק מהבחינה לפי מה שנשאר, העוצמה מזיזה רמה; קרוב – לפי העוצמה', () => {
  const d = exam('97006', 10);
  const far = plan(addDays(TODAY, 70));
  assert.deepEqual(weeklyGoal(far, d.topics, {}, TODAY), { daily: 10, weekly: 60 });
  assert.deepEqual(weeklyGoal({ ...far, intensity: 'intense' }, d.topics, {}, TODAY), { daily: 15, weekly: 90 });
  assert.deepEqual(weeklyGoal({ ...far, intensity: 'light' }, d.topics, {}, TODAY), { daily: 10, weekly: 60 });
  // הרבה חומר ומעט זמן: יעד גבוה
  const big = exam('97006', 60);
  assert.equal(weeklyGoal(plan(addDays(TODAY, 30)), big.topics, {}, TODAY).daily, 20);
  // 10 ימים לפני הבחינה: לפי העוצמה בלבד
  assert.deepEqual(weeklyGoal(plan(addDays(TODAY, 10), 'light'), big.topics, {}, TODAY), { daily: 10, weekly: 60 });
});

test('todayTasks: גודל היעד, בלי כפילויות, קודם הנושא החלש, ואז חזרות', () => {
  const d = exam('97006', 6);
  const p = plan(addDays(TODAY, 70)); // יעד 10
  const hist: Hist = {};
  const marks: Marks = {};
  // שאלה מנושא 3 שנכשלה לפני שבוע: הגיע זמן חזרה
  for (const id of ['97006/q3-0', '97006/q3-1']) { hist[id] = [noon('2027-01-03'), 'bad']; marks[id] = 'bad'; }
  // נושא 0 חוזר הרבה בבחינות, אבל כבר שולט בו; נושא 2 חלש
  const states = { '97006': d.topics.map((t, i) => state(t, i === 2 ? 'weak' : i === 0 ? 'strong' : 'none')) };
  const tasks = todayTasks({ plan: p, data: [d], states, marks, hist, today: TODAY });
  assert.equal(tasks.length, 10);
  const ids = tasks.map((t) => (t.kind === 'q' ? t.id : ''));
  assert.equal(new Set(ids).size, ids.length);
  const weak = tasks.filter((t) => t.kind === 'q' && t.bucket === 'weak');
  assert.equal(weak.length, 6);
  assert.ok(weak.every((t) => t.kind === 'q' && t.id.startsWith('97006/q2-')));
  assert.ok(ids.includes('97006/q3-0') && ids.includes('97006/q3-1'));
  assert.ok(tasks.every((t) => !t.done));
});

test('todayTasks: מה שסומן היום נשאר עם ✓', () => {
  const d = exam('97006', 6);
  const hist: Hist = { '97006/q4-4': [noon(TODAY), 'good'] };
  const marks: Marks = { '97006/q4-4': 'good' };
  const states = { '97006': d.topics.map((t) => state(t, 'none')) };
  const tasks = todayTasks({ plan: plan(addDays(TODAY, 70)), data: [d], states, marks, hist, today: TODAY });
  assert.equal(tasks.length, 10);
  assert.ok(tasks[0].done && tasks[0].kind === 'q' && tasks[0].id === '97006/q4-4');
});

test('todayTasks: לפני הבחינה – מבחן מלא אחד בשבוע', () => {
  const d = exam('97006', 4);
  const states = { '97006': d.topics.map((t) => state(t, 'progress')) };
  const tasks = todayTasks({ plan: plan(addDays(TODAY, 10)), data: [d], states, marks: {}, hist: {}, today: TODAY });
  assert.equal(tasks.length, 1);
  assert.equal(tasks[0].kind, 'exam');
  // מבחן מלא שנעשה לפני 3 ימים: היום משימה רגילה
  const marks: Marks = {}, hist: Hist = {};
  for (const id of d.sittings[0].qids) { marks[id] = 'good'; hist[id] = [noon(addDays(TODAY, -3)), 'good']; }
  const t2 = todayTasks({ plan: plan(addDays(TODAY, 10)), data: [d], states, marks, hist, today: TODAY });
  assert.ok(t2.length > 1 && t2.every((t) => t.kind === 'q'));
});

test('todayTasks: כמה שאלונים – עדיפות לבחינה הקרובה', () => {
  const a = exam('97006', 4), b = exam('97007', 4);
  const p = plan(addDays(TODAY, 80), 'regular', [{ code: '97007', date: addDays(TODAY, 40), sitting: 'א' }]);
  const states = { '97006': a.topics.map((t) => state(t, 'weak')), '97007': b.topics.map((t) => state(t, 'weak')) };
  const tasks = todayTasks({ plan: p, data: [a, b], states, marks: {}, hist: {}, today: TODAY });
  assert.ok(tasks.filter((t) => t.kind === 'q' && t.bucket === 'weak').every((t) => t.kind === 'q' && t.id.startsWith('97007/')));
});

test('streak: ימים רצופים, יום חסר אחד בשבוע לא שובר', () => {
  const days: Record<string, number> = {};
  const set = (...ks: string[]) => ks.forEach((k) => (days[k] = 3));
  // ראשון 10.1 היום; שבת 9.1 חסר (יום חופש); ה-ג 5–8.1 תרגול; שני 4.1 חסר (שני חסר באותו שבוע) → נעצר
  set('2027-01-10', '2027-01-08', '2027-01-07', '2027-01-06', '2027-01-05');
  assert.equal(streak(days, TODAY), 5);
  // היום עוד לא תרגל: לא שובר
  delete days['2027-01-10'];
  assert.equal(streak(days, TODAY), 4);
  assert.equal(streak({}, TODAY), 0);
  // שני ימים חסרים באותו שבוע: נעצר בשני
  assert.equal(streak({ '2027-01-08': 1, '2027-01-05': 1 }, '2027-01-08'), 1);
});

test('readiness: 0 בלי כלום, 100 כשכל היעדים הושגו בהצלחה', () => {
  const d = exam('97006', 3);
  assert.equal(readiness(d.topics, {}), 0);
  const all: Marks = Object.fromEntries(d.topics.flatMap((t) => t.qids.map((q) => [q, 'good' as const])));
  assert.equal(readiness(d.topics, all), 100);
  const half: Marks = Object.fromEntries(d.topics.flatMap((t) => t.qids.map((q) => [q, 'partial' as const])));
  assert.equal(readiness(d.topics, half), 50);
});

test('weekProgress ו-weeksCompleted', () => {
  const days = { '2027-01-10': 5, '2027-01-09': 40, '2027-01-03': 30, '2027-01-04': 40 };
  assert.equal(weekProgress(days, TODAY), 5); // השבוע התחיל היום (ראשון)
  assert.equal(weekProgress(days, '2027-01-09'), 110);
  assert.equal(weeksCompleted(days, '2027-01-01', TODAY, 60), 1); // 27.12–2.1: 0; 3.1–9.1: 110; השבוע הנוכחי לא נספר
});
