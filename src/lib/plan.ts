// מנוע התוכנית האישית: יעד שבועי, משימה יומית, מוכנות, רצף ואבני דרך.
// כל הפונקציות כאן טהורות: מקבלות נתונים ותאריך ("היום" כ-YYYY-MM-DD בשעון ישראל) ולא נוגעות ב-localStorage,
// כדי שאפשר יהיה לבדוק אותן (tests/plan.test.ts) ולזייף תאריך. השמירה והטעינה בדפדפן: src/lib/planstore.ts.
import { PLAN, DAILY, MASTERY, REVIEW } from '../data/learning.ts';
import { dayKey, recommend, type Mark, type TopicInfo, type TopicState } from './progress.ts';

export type Intensity = keyof typeof PLAN.intensity;
export type Sitting = 'א' | 'ב' | 'אחר';
export type PlanExam = { code: string; date: string; sitting: Sitting };
export type Plan = {
  v: 1;
  main: string; // השאלון שהבחינה שלו הכי קרובה
  exams: PlanExam[];
  intensity: Intensity;
  days: number[]; // ימי תרגול: 0 = ראשון … 6 = שבת
  hour: string; // "מתי תתרגל?" HH:MM
  board: boolean; // הסכמה לטבלת כיתה (רק כש-PLAN.board)
  created: number;
  updated: number;
};

// נתוני שאלון לתוכנית (/plandata/<שאלון>.json)
export type ExamTopic = TopicInfo & { pastCount: number };
export type ExamData = {
  code: string;
  name: string;
  base: string;
  topics: ExamTopic[];
  titles: Record<string, string>;
  sittings: { id: string; label: string; qids: string[] }[];
};

export type Marks = Record<string, Mark | undefined>;
export type Hist = Record<string, [number, Mark]>;
export type Days = Record<string, number>;

// ---- תאריכים (מחרוזות YYYY-MM-DD) ----
const DAY = 864e5;
const utc = (k: string) => Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10));
export const diffDays = (from: string, to: string) => Math.round((utc(to) - utc(from)) / DAY);
export const addDays = (k: string, n: number) => new Date(utc(k) + n * DAY).toISOString().slice(0, 10);
export const weekday = (k: string) => new Date(utc(k)).getUTCDay(); // 0 = ראשון
export const weekStart = (k: string) => addDays(k, -weekday(k));

// ---- בחינות ושלבים ----
/** הבחינות שעוד לא עברו, מהקרובה לרחוקה */
export function upcoming(plan: Plan, today: string): PlanExam[] {
  return plan.exams.filter((e) => e.date && e.date >= today).sort((a, b) => a.date.localeCompare(b.date));
}
export function mainExam(plan: Plan, today: string): PlanExam | null {
  return upcoming(plan, today)[0] ?? null;
}
/** ימים עד הבחינה הקרובה; null אם כל הבחינות עברו */
export function daysLeft(plan: Plan, today: string): number | null {
  const e = mainExam(plan, today);
  return e ? diffDays(today, e.date) : null;
}
export type Phase = 'build' | 'strengthen' | 'final' | 'done';
export function phase(left: number | null): Phase {
  if (left === null) return 'done';
  if (left > PLAN.phases.build) return 'build';
  if (left > PLAN.phases.final) return 'strengthen';
  return 'final';
}
export const PHASE_TEXT: Record<Phase, string> = {
  build: 'שלב הבנייה: עוברים נושא אחרי נושא, מהחלשים והחשובים, וחוזרים על טעויות.',
  strengthen: 'שלב החיזוק: פחות חומר חדש, יותר חזרה על נושאים חלשים ושאלות מעורבות.',
  final: 'לפני הבחינה: מבחן מלא אחד בשבוע, וחזרה ממוקדת על הטעויות.',
  done: 'הבחינה עברה. אפשר לבחור את הבחינה הבאה ב"שינוי בחינה או קצב".',
};

// ---- נושאים ----
const pts = (m: Mark | undefined) => (m === 'good' ? 1 : m === 'partial' ? MASTERY.partialWeight : 0);
/** שאלות מוצלחות בנושא ("חלקית" = חצי) */
export function successes(t: TopicInfo, marks: Marks): number {
  return t.qids.reduce((s, id) => s + pts(marks[id]), 0);
}
export function doneCount(t: TopicInfo, marks: Marks): number {
  return t.qids.filter((id) => marks[id]).length;
}
/** יעד שאלות מוצלחות לנושא: נושא שחוזר בבחינות מקבל יותר, ולא יותר משאלות שיש בו */
export function topicTarget(t: TopicInfo): number {
  return Math.min(t.qids.length, Math.round(PLAN.topicTarget * (1 + (PLAN.weightBoost - 1) * t.weight)));
}
/** רמת שליטה לפי MASTERY: 0 לא התחיל, 1 מכיר, 2 בקיא, 3 שולט */
export function masteryLevel(t: TopicInfo, marks: Marks): 0 | 1 | 2 | 3 {
  const done = doneCount(t, marks);
  if (!done) return 0;
  const acc = successes(t, marks) / done;
  if (acc >= MASTERY.master && done >= MASTERY.minForMaster) return 3;
  if (acc >= MASTERY.proficient) return 2;
  return 1;
}

// ---- יעד שבועי ----
const LEVELS = Object.keys(PLAN.intensity) as Intensity[];
export function weeklyGoal(plan: Plan, topics: TopicInfo[], marks: Marks, today: string): { daily: number; weekly: number } {
  const left = daysLeft(plan, today);
  const goals = DAILY.goals;
  let daily: number;
  if (left === null || left <= PLAN.phases.final) {
    daily = PLAN.intensity[plan.intensity];
  } else {
    const remaining = topics.reduce((s, t) => s + Math.max(0, topicTarget(t) - successes(t, marks)), 0);
    const weeks = Math.max(1, (left - PLAN.phases.final) / 7);
    const perDay = remaining / weeks / PLAN.practiceDays;
    // הרמה הקרובה (10/15/20), והעוצמה מזיזה רמה אחת למעלה או למטה
    let idx = goals.reduce((best, g, i) => (Math.abs(g - perDay) < Math.abs(goals[best] - perDay) ? i : best), 0);
    idx += LEVELS.indexOf(plan.intensity) - LEVELS.indexOf('regular');
    daily = goals[Math.max(0, Math.min(goals.length - 1, idx))];
  }
  return { daily, weekly: daily * PLAN.practiceDays };
}

// ---- המשימה של היום ----
export type Task =
  | { kind: 'q'; id: string; title: string; url: string; topic: string; bucket: 'today' | 'weak' | 'review' | 'mixed' | 'more'; done: boolean }
  | { kind: 'exam'; code: string; sitting: string; label: string; url: string; done: boolean };

export const qUrl = (base: string, topic: string, id: string) => `${base}topic/${topic}/#q-${id.replace(/\//g, '-')}`;

/** מתי שאלה צריכה לחזור לחזרה (YYYY-MM-DD) לפי הסימון האחרון */
export function dueDay(t: number, m: Mark): string {
  const days = m === 'bad' ? REVIEW.failDays : m === 'partial' ? REVIEW.shakyDays : PLAN.reviewGoodDays;
  return addDays(dayKey(t), days);
}
export function sittingDone(qids: string[], marks: Marks): boolean {
  return qids.length > 0 && qids.filter((id) => marks[id]).length / qids.length >= PLAN.fullExamDone;
}
/** המבחנים המלאים שנעשו, עם יום הסימון האחרון בכל אחד */
export function fullExamsDone(data: ExamData[], marks: Marks, hist: Hist): { code: string; id: string; day: string }[] {
  const out: { code: string; id: string; day: string }[] = [];
  for (const d of data)
    for (const s of d.sittings)
      if (sittingDone(s.qids, marks)) {
        const last = Math.max(0, ...s.qids.map((id) => hist[id]?.[0] ?? 0));
        out.push({ code: d.code, id: s.id, day: last ? dayKey(last) : '' });
      }
  return out;
}

// סדר קבוע לאותו יום, משתנה מיום ליום (בלי Math.random, כדי שהרשימה לא תקפוץ ברענון)
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

export type TaskInput = {
  plan: Plan;
  data: ExamData[]; // נתוני השאלונים שבתוכנית
  states: Record<string, TopicState[]>; // מצב הנושאים לכל שאלון (topicState)
  marks: Marks;
  hist: Hist;
  today: string;
};

export function todayTasks(inp: TaskInput): Task[] {
  const { plan, data, states, marks, hist, today } = inp;
  if (!data.length) return [];
  const order = upcoming(plan, today).map((e) => e.code);
  const sorted = [...data].sort((a, b) => (order.indexOf(a.code) + 99) % 99 - (order.indexOf(b.code) + 99) % 99);
  const primary = sorted[0];
  const allTopics = sorted.flatMap((d) => d.topics.map((t) => ({ d, t })));
  const { daily: size } = weeklyGoal(plan, allTopics.map((x) => x.t), marks, today);
  const topicOf = new Map<string, { d: ExamData; t: ExamTopic }>();
  for (const x of allTopics) for (const id of x.t.qids) if (!topicOf.has(id)) topicOf.set(id, x);
  const qTask = (id: string, bucket: Extract<Task, { kind: 'q' }>['bucket']): Task => {
    const { d, t } = topicOf.get(id)!;
    return { kind: 'q', id, title: d.titles[id] ?? id, url: qUrl(d.base, t.id, id), topic: t.title, bucket, done: hist[id] ? dayKey(hist[id][0]) === today : false };
  };
  const markedToday = (id: string) => !!hist[id] && dayKey(hist[id][0]) === today;

  // לפני הבחינה: פעם בשבוע המשימה היא מבחן מלא אחד שעוד לא נעשה
  const left = daysLeft(plan, today);
  if (phase(left) === 'final') {
    const done = fullExamsDone([primary], marks, hist);
    const lastDay = done.map((x) => x.day).filter(Boolean).sort().pop();
    const due = !lastDay || diffDays(lastDay, today) >= PLAN.fullExamEveryDays;
    const next = primary.sittings.find((s) => !done.some((x) => x.id === s.id));
    if (due && next) return [{ kind: 'exam', code: primary.code, sitting: next.id, label: next.label, url: `${primary.base}exam/${primary.code}/${next.id}/`, done: false }];
  }

  // מה שכבר סומן היום נשאר ברשימה עם ✓
  const tasks: Task[] = [];
  const used = new Set<string>();
  const take = (ids: string[], n: number, bucket: Extract<Task, { kind: 'q' }>['bucket']) => {
    let k = 0;
    for (const id of ids) {
      if (k >= n || tasks.length >= size) break;
      if (used.has(id) || !topicOf.has(id)) continue;
      used.add(id);
      tasks.push(qTask(id, bucket));
      k++;
    }
    return n - k; // כמה חסרו
  };
  take([...topicOf.keys()].filter(markedToday), size, 'today');
  const need = size - tasks.length;
  if (need <= 0) return tasks;

  const notGood = (id: string) => marks[id] !== 'good' && !markedToday(id);
  const rank = (id: string) => (marks[id] ? (marks[id] === 'bad' ? 1 : 2) : 0); // קודם שאלות חדשות, אחר כך טעויות
  const topicQs = (t: TopicInfo) => t.qids.filter(notGood).sort((a, b) => rank(a) - rank(b));

  const rec = recommend(states[primary.code] ?? [], 99);
  const weak = rec[0] ? topicQs(rec[0].topic) : [];
  const review = [...topicOf.keys()]
    .filter((id) => hist[id] && !markedToday(id) && dueDay(hist[id][0], hist[id][1]) <= today)
    .sort((a, b) => dueDay(hist[a][0], hist[a][1]).localeCompare(dueDay(hist[b][0], hist[b][1])));
  const strongIds = new Set(sorted.flatMap((d) => (states[d.code] ?? []).filter((s) => s.status === 'strong').map((s) => s.topic.id)));
  const mixed = allTopics
    .filter((x) => strongIds.has(x.t.id))
    .flatMap((x) => x.t.qids.filter((id) => !markedToday(id)))
    .sort((a, b) => hash(a + today) - hash(b + today));

  const qWeak = Math.round(need * PLAN.mix.weak);
  const qReview = Math.round(need * PLAN.mix.review);
  let short = take(weak, qWeak, 'weak');
  short = take(review, qReview + short, 'review');
  take(mixed, need - qWeak - qReview + short, 'mixed');
  // עדיין חסר: הנושאים המומלצים הבאים, ואז כל שאלה שעוד לא הצליחה (קודם מהבחינה הקרובה)
  for (const s of rec.slice(1)) take(topicQs(s.topic), size, 'more');
  take(allTopics.flatMap((x) => topicQs(x.t)), size, 'more');
  return tasks;
}

// ---- מוכנות, התקדמות, רצף ----
/** מוכנות לבחינה באחוזים: ממוצע משוקלל של acc × min(1, done/יעד) */
export function readiness(topics: TopicInfo[], marks: Marks): number {
  let sum = 0, wsum = 0;
  for (const t of topics) {
    const target = topicTarget(t);
    if (!target) continue;
    const done = doneCount(t, marks);
    const acc = done ? successes(t, marks) / done : 0;
    const w = PLAN.readinessBaseWeight + t.weight;
    sum += w * acc * Math.min(1, done / target);
    wsum += w;
  }
  return wsum ? Math.round((sum / wsum) * 100) : 0;
}

/** שאלות מיום ראשון השבוע ועד היום */
export function weekProgress(days: Days, today: string): number {
  let n = 0;
  for (let k = weekStart(today); k <= today; k = addDays(k, 1)) n += days[k] ?? 0;
  return n;
}

/** ימים רצופים עם תרגול. יום חסר אחד בכל שבוע (א–ש) לא שובר את הרצף; היום שעוד לא נגמר לא נחשב חסר */
export function streak(days: Days, today: string): number {
  let k = (days[today] ?? 0) > 0 ? today : addDays(today, -1);
  let n = 0;
  const missed: Record<string, number> = {};
  for (let i = 0; i < 800; i++, k = addDays(k, -1)) {
    if ((days[k] ?? 0) > 0) { n++; continue; }
    const w = weekStart(k);
    if ((missed[w] ?? 0) < DAILY.freeDaysPerWeek) { missed[w] = (missed[w] ?? 0) + 1; continue; }
    break;
  }
  return n;
}

/** שבועות מלאים (שכבר נגמרו) מאז יצירת התוכנית שבהם עמד ביעד השבועי הנוכחי */
export function weeksCompleted(days: Days, created: string, today: string, weekly: number): number {
  let n = 0;
  for (let w = weekStart(created); w < weekStart(today); w = addDays(w, 7)) {
    let sum = 0;
    for (let i = 0; i < 7; i++) sum += days[addDays(w, i)] ?? 0;
    if (sum >= weekly) n++;
  }
  return n;
}

// ---- אבני דרך ----
/** כיסוי: כמה מהיעד של כל הנושאים כבר הושג, באחוזים */
export function coverage(topics: TopicInfo[], marks: Marks): number {
  let got = 0, want = 0;
  for (const t of topics) {
    const target = topicTarget(t);
    got += Math.min(target, successes(t, marks));
    want += target;
  }
  return want ? Math.round((got / want) * 100) : 0;
}
export type Badge = { id: string; text: string };
export function milestones(topics: TopicInfo[], marks: Marks, fullDone: number): Badge[] {
  const out: Badge[] = [];
  const cov = coverage(topics, marks);
  for (const p of PLAN.milestones) if (cov >= p) out.push({ id: 'cov' + p, text: p === 100 ? 'השגת את היעד בכל הנושאים! 🏆' : `כיסית ${p}% מהיעד בכל הנושאים 🎯` });
  if (fullDone > 0) out.push({ id: 'full1', text: 'סיימת מבחן מלא ראשון 📝' });
  const prof = topics.filter((t) => t.qids.length);
  if (prof.length && prof.every((t) => doneCount(t, marks) >= PLAN.proficientMinDone && successes(t, marks) / doneCount(t, marks) >= MASTERY.proficient))
    out.push({ id: 'proficient', text: 'כל הנושאים ברמת "בקיא" ומעלה 💪' });
  return out;
}
