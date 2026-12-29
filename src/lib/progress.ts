// התקדמות הסטודנט, שמורה בדפדפן (localStorage).
// rp:<מזהה שאלה>   = הסימון האחרון: good / partial / bad (כמו קודם)
// rp:hist         = מתי סומנה כל שאלה: { [id]: [זמן, סימון] } (חדש; משמש ל"לחזרה" ולפעילות השבועית)
// rp:quiz:<נושא>  = ציוני בחינות ההתמצאות בנושא
// rp:days         = כמה סימונים בכל יום (שעון ישראל), לרצף וליעד השבועי של התוכנית
import { PLAN } from '../data/learning.ts';
export type Mark = 'good' | 'partial' | 'bad';
const HIST = 'rp:hist';

export type Hist = Record<string, [number, Mark, 'q'?]>; // 'q': השאלה נענתה רק בבחינת התמצאות, ולא בתרגול

export function readHist(): Hist {
  try { return JSON.parse(localStorage.getItem(HIST) || '{}'); } catch { return {}; }
}

/** שומר סימון של שאלה, עם הזמן. via 'q': מבחינת התמצאות (שאלה שכבר תורגלה נשארת "תורגלה") */
export function mark(id: string, r: Mark, t = Date.now(), via?: 'q') {
  const h = readHist();
  const seen = localStorage.getItem('rp:' + id);
  localStorage.setItem('rp:' + id, r);
  h[id] = via === 'q' && (!seen || h[id]?.[2] === 'q') ? [t, r, 'q'] : [t, r];
  localStorage.setItem(HIST, JSON.stringify(h));
  bumpDay(t);
  if (typeof document !== 'undefined') document.dispatchEvent(new CustomEvent('rp:marked', { detail: { id } }));
}

// rp:days = כמה סימונים היו בכל יום, לפי שעון ישראל: { 'YYYY-MM-DD': מספר }.
// rp:hist שומר רק את הסימון האחרון לשאלה, ולכן הרצף והיעד השבועי נספרים מכאן.
const DAYS = 'rp:days';
const dayFmt = new Intl.DateTimeFormat('en-CA', { timeZone: PLAN.tz, year: 'numeric', month: '2-digit', day: '2-digit' });
export const dayKey = (t: number) => dayFmt.format(t);
export function readDays(): Record<string, number> {
  try { return JSON.parse(localStorage.getItem(DAYS) || '{}'); } catch { return {}; }
}
function bumpDay(t: number) {
  const d = readDays();
  const k = dayKey(t);
  d[k] = (d[k] ?? 0) + 1;
  localStorage.setItem(DAYS, JSON.stringify(d));
}

/** סימונים מלפני שהיה זמן: מקבלים את הזמן של עכשיו, פעם אחת */
export function stampOld(ids: string[]) {
  const h = readHist();
  let changed = false;
  const now = Date.now();
  for (const id of ids) {
    const m = localStorage.getItem('rp:' + id) as Mark | null;
    if (m && !h[id]) { h[id] = [now, m]; changed = true; }
  }
  if (changed) localStorage.setItem(HIST, JSON.stringify(h));
}

// ---- השיעור האחרון שנפתח, לכפתור "המשך מהמקום שעצרת" בדף הבית ----
const LAST = 'rp:last';
export function setLast(id: string, t = Date.now()) {
  try { localStorage.setItem(LAST, JSON.stringify({ id, t })); } catch { /* מצב פרטי */ }
}
export function readLast(): { id: string; t: number } | null {
  try {
    const v = JSON.parse(localStorage.getItem(LAST) || 'null');
    return v && typeof v.id === 'string' && typeof v.t === 'number' ? v : null;
  } catch { return null; }
}

export type Attempt = { t: number; score: number };
export function quizHist(topic: string): Attempt[] {
  try { return JSON.parse(localStorage.getItem('rp:quiz:' + topic) || '[]'); } catch { return []; }
}

/** ניסיונות לפי הזמן, בלי הגשה שנרשמה פעמיים (אותו ציון בתוך gap) */
export function cleanTries(list: Attempt[], gap: number): Attempt[] {
  const out: Attempt[] = [];
  for (const a of [...list].sort((x, y) => x.t - y.t)) if (!out.some((b) => b.score === a.score && a.t - b.t < gap)) out.push({ t: a.t, score: a.score });
  return out.slice(-30);
}

// ---- מצב נושא ----
export type Status = 'none' | 'progress' | 'weak' | 'strong' | 'review';
export const STATUS_LABEL: Record<Status, string> = {
  none: 'לא התחלת',
  progress: 'בתהליך',
  weak: 'לחיזוק',
  strong: 'שולט',
  review: 'לחזרה',
};
const REVIEW_DAYS = 21;

export type TopicInfo = { id: string; title: string; qids: string[]; weight: number };
export type TopicState = {
  topic: TopicInfo;
  done: number; // שאלות שסומנו
  acc: number | null; // אחוז הצלחה (חלקית = חצי)
  quiz: number | null; // ציון אחרון בבחינת התמצאות
  last: number; // זמן הפעילות האחרונה
  status: Status;
};

export function topicState(topic: TopicInfo, hist = readHist()): TopicState {
  let done = 0, pts = 0, last = 0;
  for (const id of topic.qids) {
    const m = localStorage.getItem('rp:' + id) as Mark | null;
    if (!m) continue;
    done++;
    pts += m === 'good' ? 1 : m === 'partial' ? 0.5 : 0;
    const h = hist[id];
    if (h && h[0] > last) last = h[0];
  }
  const qh = quizHist(topic.id);
  const quiz = qh.length ? qh[qh.length - 1].score : null;
  if (qh.length && qh[qh.length - 1].t > last) last = qh[qh.length - 1].t;
  const acc = done ? pts / done : null;

  let status: Status = 'progress';
  if (!done && quiz === null) status = 'none';
  else if ((quiz !== null && quiz < 60) || (acc !== null && done >= 3 && acc < 0.6)) status = 'weak';
  else if ((quiz !== null && quiz >= 80) || (acc !== null && done >= 5 && acc >= 0.8)) status = 'strong';
  if (status === 'strong' && last && Date.now() - last > REVIEW_DAYS * 864e5) status = 'review';
  return { topic, done, acc, quiz, last, status };
}

// ---- מה ללמוד עכשיו ----
// עדיפות = כמה הנושא צריך עבודה × כמה הוא חוזר בבחינות
const NEED: Record<Status, number> = { weak: 3, review: 2, none: 1.6, progress: 1.2, strong: 0 };
export const REASON: Record<Status, string> = {
  weak: 'יש כאן טעויות חוזרות. כדאי לקרוא שוב את הסיכום ולתרגל.',
  review: 'שלטת בנושא, אבל עברו יותר משלושה שבועות. חזרה קצרה תשמור אותו בזיכרון.',
  none: 'עוד לא התחלת את הנושא.',
  progress: 'התחלת, כדאי להשלים ולבדוק את עצמך בבחינת התמצאות.',
  strong: '',
};
export function recommend(states: TopicState[], n = 3): TopicState[] {
  return states
    .filter((s) => NEED[s.status] > 0)
    .map((s) => ({ s, p: NEED[s.status] * (1 + s.topic.weight) }))
    .sort((a, b) => b.p - a.p || a.s.topic.qids.length - b.s.topic.qids.length)
    .slice(0, n)
    .map((x) => x.s);
}

/** מספר השאלות שסומנו בכל אחד מהשבועות האחרונים (מהישן לחדש) */
export function weekly(ids: Set<string>, weeks = 8, hist = readHist()): number[] {
  const out = new Array(weeks).fill(0);
  const now = Date.now();
  for (const [id, [t]] of Object.entries(hist)) {
    if (!ids.has(id)) continue;
    const w = Math.floor((now - t) / (7 * 864e5));
    if (w < weeks) out[weeks - 1 - w]++;
  }
  return out;
}
