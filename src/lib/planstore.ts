// התוכנית האישית בדפדפן: שמירה (rp:plan), מועדי בחינות (rp:dates), אבני דרך שהוצגו (rp:badges),
// טעינת נתוני השאלון (/plandata/<שאלון>.json) וחישוב כל מה שכרטיס התוכנית מציג. החישובים עצמם ב-plan.ts.
import { send } from './track';
import { url } from './url';
import { feedback } from '../data/site';
import { EXAM_DATES } from '../data/exams';
import { PLAN } from '../data/learning';
import { dayKey, readDays, readHist, stampOld, topicState, type Mark } from './progress';
import {
  daysLeft, fullExamsDone, mainExam, milestones, phase, readiness, streak, todayTasks, weekProgress, weeklyGoal, weeksCompleted,
  type Badge, type ExamData, type Marks, type Plan, type Task,
} from './plan';

const PLAN_KEY = 'rp:plan';
const DATES_KEY = 'rp:dates';
const BADGES_KEY = 'rp:badges';
const LOCAL = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);

const readJson = <T>(k: string, fb: T): T => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? fb; } catch { return fb; } };

/** "היום" בשעון ישראל. בהרצה מקומית אפשר לזייף: ?today=2027-02-07 (נשמר ללשונית עד ?today=) */
export function today(): string {
  if (LOCAL) {
    const q = new URLSearchParams(location.search).get('today');
    if (q !== null) { if (/^\d{4}-\d{2}-\d{2}$/.test(q)) sessionStorage.setItem('rp:fake-today', q); else sessionStorage.removeItem('rp:fake-today'); }
    const f = sessionStorage.getItem('rp:fake-today');
    if (f) return f;
  }
  return dayKey(Date.now());
}

// ---- התוכנית ----
export function getPlan(): Plan | null {
  const p = readJson<Plan | null>(PLAN_KEY, null);
  return p && p.v === 1 && Array.isArray(p.exams) && p.exams.length ? p : null;
}
const SITTING_TEXT = { א: 'מועד א', ב: 'מועד ב', אחר: 'תאריך אחר' } as const;
const INTENSITY_TEXT = { light: 'קל', regular: 'רגיל', intense: 'מאומץ' } as const;
export const DAY_NAMES = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];

/** שומר תוכנית ושולח אותה לגיליון (לשונית "תוכניות"). weekly = היעד השבועי שחושב לה */
export function setPlan(p: Plan, weekly: number) {
  p.updated = Date.now();
  p.main = mainExam(p, today())?.code ?? p.exams[0].code;
  localStorage.setItem(PLAN_KEY, JSON.stringify(p));
  send('plan', {
    exam: p.exams.map((e) => e.code).join(' | '),
    sitting: p.exams.map((e) => SITTING_TEXT[e.sitting]).join(' | '),
    examDate: p.exams.map((e) => e.date).join(' | '),
    intensity: INTENSITY_TEXT[p.intensity],
    weekly: String(weekly),
    schedule: p.days.map((d) => DAY_NAMES[d]).join(',') + ' ' + p.hour,
    board: p.board ? 'כן' : 'לא',
    data: JSON.stringify(p),
  });
}
/** תוכנית שהשרת החזיר בכניסה: נשמרת אם אין מקומית, או אם היא חדשה יותר. לא נשלחת שוב */
export function adoptPlan(p: unknown) {
  const s = p as Plan | null;
  if (!s || s.v !== 1 || !Array.isArray(s.exams) || !s.exams.length) return;
  const mine = getPlan();
  if (!mine || (s.updated ?? 0) > (mine.updated ?? 0)) localStorage.setItem(PLAN_KEY, JSON.stringify(s));
}

// ---- מועדי בחינות ----
export type ExamDate = { date: string; label?: string };
type DatesCache = { t: number; dates: Record<string, ExamDate[]> };
/** מועדים עתידיים לכל שאלון: מהגיליון (נשמר ל-24 שעות), ואם אין – מה שנשמר קודם, ואז EXAM_DATES */
export async function loadDates(): Promise<Record<string, ExamDate[]>> {
  let cache = readJson<DatesCache | null>(DATES_KEY, null);
  const fresh = cache && Date.now() - cache.t < PLAN.datesRefreshHours * 3600e3;
  if (!fresh && !LOCAL && feedback.endpoint) {
    try {
      const r = await fetch(feedback.endpoint + '?a=dates');
      const j = (await r.json()) as { ok: boolean; dates: Record<string, ExamDate[]> };
      if (j.ok && j.dates) { cache = { t: Date.now(), dates: j.dates }; localStorage.setItem(DATES_KEY, JSON.stringify(cache)); }
    } catch { /* נשארים עם מה שיש */ }
  }
  const t = today();
  const out: Record<string, ExamDate[]> = {};
  for (const code of new Set([...Object.keys(EXAM_DATES), ...Object.keys(cache?.dates ?? {})])) {
    const list = cache?.dates?.[code]?.length ? cache.dates[code] : EXAM_DATES[code] ?? [];
    out[code] = list.filter((d) => d.date >= t).sort((a, b) => a.date.localeCompare(b.date));
  }
  return out;
}

// ---- נתוני שאלון ----
const examCache = new Map<string, Promise<ExamData | null>>();
export function loadExam(code: string): Promise<ExamData | null> {
  if (!examCache.has(code)) examCache.set(code, fetch(url(`/plandata/${code}.json`)).then((r) => (r.ok ? r.json() : null)).catch(() => null));
  return examCache.get(code)!;
}
export async function loadExams(codes: string[]): Promise<ExamData[]> {
  return (await Promise.all(codes.map(loadExam))).filter((d): d is ExamData => !!d);
}
export function readMarks(data: ExamData[]): Marks {
  const m: Marks = {};
  for (const d of data) for (const id of [...d.topics.flatMap((t) => t.qids), ...d.sittings.flatMap((s) => s.qids)]) {
    const v = localStorage.getItem('rp:' + id) as Mark | null;
    if (v) m[id] = v;
  }
  return m;
}

// ---- אבני דרך: מה שכבר הוצג ----
export function newBadges(all: Badge[]): Badge[] {
  const seen = new Set(readJson<string[]>(BADGES_KEY, []));
  return all.filter((b) => !seen.has(b.id));
}
export function markBadges(ids: string[]) {
  const seen = new Set(readJson<string[]>(BADGES_KEY, []));
  ids.forEach((i) => seen.add(i));
  localStorage.setItem(BADGES_KEY, JSON.stringify([...seen]));
}

// ---- כל מה שהכרטיס מציג ----
export type Summary = {
  plan: Plan;
  data: ExamData[];
  today: string;
  left: number | null;
  phase: ReturnType<typeof phase>;
  main: ExamData | null;
  daily: number;
  weekly: number;
  weekDone: number;
  readiness: number;
  streak: number;
  weeksDone: number;
  tasks: Task[];
  badges: Badge[]; // אבני דרך חדשות שעוד לא הוצגו
  marks: Marks;
  states: Record<string, ReturnType<typeof topicState>[]>;
};
export async function summary(plan: Plan): Promise<Summary> {
  const data = await loadExams(plan.exams.map((e) => e.code));
  const t = today();
  stampOld(data.flatMap((d) => d.topics.flatMap((x) => x.qids)));
  const hist = readHist();
  const marks = readMarks(data);
  const days = readDays();
  const topics = data.flatMap((d) => d.topics);
  const states = Object.fromEntries(data.map((d) => [d.code, d.topics.map((x) => topicState(x, hist))]));
  const { daily, weekly } = weeklyGoal(plan, topics, marks, t);
  const left = daysLeft(plan, t);
  const mainCode = mainExam(plan, t)?.code ?? plan.main;
  const main = data.find((d) => d.code === mainCode) ?? data[0] ?? null;
  return {
    plan, data, today: t, left, phase: phase(left),
    main,
    daily, weekly,
    weekDone: weekProgress(days, t),
    readiness: readiness(main ? main.topics : topics, marks), // "מוכן ל-N% מהבחינה" – הבחינה הקרובה
    streak: streak(days, t),
    weeksDone: weeksCompleted(days, dayKey(plan.created), t, weekly),
    tasks: todayTasks({ plan, data, states, marks, hist, today: t }),
    badges: newBadges(milestones(topics, marks, fullExamsDone(data, marks, hist).length)),
    marks,
    states,
  };
}
