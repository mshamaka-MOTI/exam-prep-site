// מיזוג העבודה ששמורה בחשבון (גיליון המרצה, דרך השרת) לתוך הדפדפן, כדי שסטודנט שנכנס עם המייל יראה מה עשה בכל מכשיר.
// לא מוחקים כלום: בכל שאלה מנצח הסימון המאוחר יותר, וניסיונות בחינה מתאחדים. הבקשה לשרת עצמה: src/lib/sync.ts.
import { SYNC } from '../data/learning.ts';
import { cleanTries, readDays, readHist, quizHist, type Mark } from './progress.ts';

export type HistoryReply = {
  marks?: Record<string, [number, string, string?]>; // שאלה ← [זמן, סימון, 'q' אם נענתה רק בבחינת התמצאות]
  quizzes?: Record<string, [number, number][]>; // נושא ← [זמן, ציון]
  lessons?: Record<string, [number, number]>; // נושא ← [השלב הרחוק, מתוך]
  labs?: Record<string, string>; // 'lab/<מעבדה>/<משימה>' ← good / bad
  days?: Record<string, number>; // כמה סימונים בכל יום
};

// המזהים מגיעים מהגיליון ונכתבים כמפתחות בדפדפן: תמיד יש בהם "/", ולכן הם לא יכולים לדרוס מפתח כמו rp:student
const QID = /^[\w-]+(\/[\w.-]+)+$/;
const isMark = (r: unknown): r is Mark => r === 'good' || r === 'partial' || r === 'bad';
const num = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

/** מחזיר כמה פריטים השתנו בדפדפן */
export function mergeHistory(h: HistoryReply, now = Date.now()): number {
  let changed = 0;
  const set = (k: string, v: string) => { if (localStorage.getItem(k) !== v) { localStorage.setItem(k, v); changed++; } };

  const hist = readHist();
  let histChanged = false;
  for (const [id, row] of Object.entries(h.marks ?? {})) {
    if (!QID.test(id) || !Array.isArray(row) || !num(row[0]) || !isMark(row[1])) continue;
    const t = Math.min(row[0], now), via = row[2] === 'q';
    const mine = hist[id], local = localStorage.getItem('rp:' + id);
    if (local && mine && mine[0] >= t) {
      // אותה תשובה, שנשמרה כאן לפני שהאתר סימן מה בא מבחינה
      if (via && !mine[2] && mine[1] === row[1] && mine[0] - t < 5 * 60e3) { hist[id] = [mine[0], mine[1], 'q']; histChanged = true; }
      continue;
    }
    hist[id] = via && (!mine || mine[2] === 'q') ? [t, row[1], 'q'] : [t, row[1]];
    histChanged = true;
    localStorage.setItem('rp:' + id, row[1]);
    changed++;
  }
  if (histChanged) localStorage.setItem('rp:hist', JSON.stringify(hist));

  for (const [topic, list] of Object.entries(h.quizzes ?? {})) {
    if (!QID.test(topic) || !Array.isArray(list)) continue;
    const server = list.filter((x) => Array.isArray(x) && num(x[0]) && num(x[1])).map(([t, score]) => ({ t: Math.min(t, now), score: Math.max(0, Math.min(100, score)) }));
    if (server.length) set('rp:quiz:' + topic, JSON.stringify(cleanTries([...quizHist(topic), ...server], SYNC.sameQuizMs)));
  }

  for (const [topic, l] of Object.entries(h.lessons ?? {})) {
    if (!QID.test(topic) || !Array.isArray(l) || !num(l[0]) || !num(l[1]) || l[1] < 1) continue;
    const step = Math.min(l[0], l[1]);
    const mine = readLesson(topic);
    if (!mine || step / l[1] > mine[0] / mine[1]) set('rp:lesson:' + topic, JSON.stringify([step, l[1]]));
  }

  for (const [id, r] of Object.entries(h.labs ?? {})) {
    const m = /^lab\/([\w-]+)\/([\w.-]+)$/.exec(id);
    if (!m || (r !== 'good' && r !== 'bad')) continue;
    const k = `rp:lab:${m[1]}:${m[2]}`;
    if (localStorage.getItem(k) !== 'good') set(k, r);
  }

  const days = readDays();
  let daysChanged = false;
  for (const [d, n] of Object.entries(h.days ?? {})) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !num(n) || n <= (days[d] ?? 0)) continue;
    days[d] = n;
    daysChanged = true;
  }
  if (daysChanged) set('rp:days', JSON.stringify(days));
  return changed;
}

// ---- עד איפה הגיעו בשיעור: rp:lesson:<נושא> = [שלב, מתוך]. מספר השלבים תלוי בגודל המסך, ולכן משווים יחס ----
export function readLesson(topic: string): [number, number] | null {
  try {
    const v = JSON.parse(localStorage.getItem('rp:lesson:' + topic) || 'null');
    return Array.isArray(v) && num(v[0]) && num(v[1]) && v[1] > 0 ? [v[0], v[1]] : null;
  } catch { return null; }
}
export function saveLesson(topic: string, step: number, of: number) {
  const mine = readLesson(topic);
  if (of > 0 && (!mine || step / of > mine[0] / mine[1])) localStorage.setItem('rp:lesson:' + topic, JSON.stringify([step, of]));
}
