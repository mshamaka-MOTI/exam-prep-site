// מנוע התוכנית השנתית של המורה (/teacher/yearplan/): מערכת שעות שבועית + כיתות ונושאים → לוח שבועי לכל כיתה.
// הכול כאן טהור (בלי DOM ובלי localStorage), כדי שאפשר יהיה לבדוק (tests/yearplan.test.ts). שמירה וטעינה: yearplan-store.ts.
//
// איך זה עובד, לכל כיתה:
// 1. סופרים את השעות שלה בכל שבוע לפי מערכת השעות, ומורידים חגים וחופשות (לוח משרד החינוך) וימים שהמורה חסם.
// 2. רק ימים מתאריך ההתחלה ועד יום לפני הבחינה. השבועות האחרונים לפני הבחינה (reviewWeeks שבועות שיש בהם שעות) הם חזרה.
// 3. שאר השעות מתחלקות בין הנושאים שנבחרו לפי משקל: 1 + משקל בבחינות העבר (0–1) + משקל במיקוד תשפ"ז (0–1). לכל נושא לפחות שעה.
// 4. הנושאים נכנסים לפי הסדר של תוכנית הלימודים (order), שבוע אחרי שבוע.
import type { SchoolYear } from '../data/schoolyear.ts';

// ---- סוגים ----
export type YLab = { id: string; title: string };
export type YTopic = {
  id: string; // exam/slug
  title: string;
  order: number;
  past: number; // כמה שאלות מבחינות עבר בנושא
  weight: number; // past מנורמל לשאלון: 0–1
  focus: number; // כמה שאלות במיקוד תשפ"ז מפנות לנושא
  labs: YLab[];
};
export type YExam = { code: string; name: string; body: 'moe' | 'mahat'; topics: YTopic[]; dates: { date: string; label?: string }[] };

export type YClass = {
  id: string;
  name: string; // למשל "יג 1"
  exam: string; // סמל שאלון
  topics: string[]; // הנושאים שנבחרו (מזהים). הסדר בתוכנית תמיד לפי order
  examDate: string; // '' = בלי בחינה: התוכנית עד סוף השנה
  reviewWeeks: number; // שבועות חזרה לפני הבחינה
};
export type YBlock = { from: string; to: string; label: string };
export type YPlan = {
  v: 1;
  year: string; // מזהה שנת הלימודים (SchoolYear.id)
  start: string; // מאיזה יום מתכננים (YYYY-MM-DD)
  days: 5 | 6; // ימי לימוד בשבוע: 5 = א–ה, 6 = א–ו
  periods: number; // כמה שעות ביום במערכת
  grid: Record<string, string>; // "יום-שעה" (0-1 = ראשון, שעה 1) ← מזהה כיתה
  classes: YClass[];
  blocked: YBlock[]; // ימים שהמורה חוסם: טיול, מבחני מגן, לוח מכללת מה"ט…
  updated: number;
};

export type WeekItem = { topic: string; title: string; hours: number; from: number; to: number; total: number };
export type WeekKind = 'teach' | 'review' | 'exam' | 'after' | 'off' | 'before';
export type Week = {
  start: string; // יום ראשון
  hours: number; // שעות שנשארו לכיתה בשבוע (אחרי חגים)
  lost: number; // שעות שירדו בגלל חג או יום חסום
  events: string[]; // שמות החגים/החסימות בשבוע
  notes: string[]; // ימים מיוחדים (לא מורידים שעות)
  kind: WeekKind;
  items: WeekItem[];
  exam?: string; // תאריך הבחינה, אם היא בשבוע הזה
};
export type TopicRow = { id: string; title: string; hours: number; weight: number; focus: number; past: number; first: string; last: string };
export type ClassPlan = {
  cls: YClass;
  weekly: number; // שעות שבועיות לפי המערכת
  weeks: Week[];
  topics: TopicRow[];
  totals: { gross: number; lost: number; available: number; teach: number; review: number };
  warnings: string[];
};

// ---- תאריכים ----
const DAY = 864e5;
const utc = (k: string) => Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10));
export const addDays = (k: string, n: number) => new Date(utc(k) + n * DAY).toISOString().slice(0, 10);
export const weekday = (k: string) => new Date(utc(k)).getUTCDay();
export const weekStart = (k: string) => addDays(k, -weekday(k));
export const heDate = (k: string) => `${+k.slice(8, 10)}/${+k.slice(5, 7)}`;
export const DAY_NAMES = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי'];

// ---- מערכת השעות ----
export const cellKey = (day: number, period: number) => `${day}-${period}`;
/** שעות הכיתה בכל יום בשבוע (0 = ראשון) */
export function hoursByDay(plan: YPlan, classId: string): number[] {
  const out = [0, 0, 0, 0, 0, 0, 0];
  for (const [k, v] of Object.entries(plan.grid)) {
    if (v !== classId) continue;
    const [d, p] = k.split('-').map(Number);
    if (d < plan.days && p >= 1 && p <= plan.periods) out[d]++;
  }
  return out;
}

/** למה אין לימודים ביום הזה (שם החג/החסימה), או null אם יש */
export function closedReason(date: string, year: SchoolYear, blocked: YBlock[]): string | null {
  for (const c of year.closures) if (date >= c.from && date <= c.to) return c.label;
  for (const b of blocked) if (b.from && date >= b.from && date <= (b.to || b.from)) return b.label || 'יום חסום';
  return null;
}

// ---- משקל הנושאים ----
export function topicWeight(t: YTopic, maxFocus: number): number {
  return 1 + t.weight + (maxFocus > 0 ? t.focus / maxFocus : 0);
}
/** חלוקת total שעות לפי משקלים, במספרים שלמים, לפחות 1 לכל נושא (אם יש מספיק שעות). שיטת השארית הגדולה */
export function allocate(weights: number[], total: number): number[] {
  const n = weights.length;
  if (!n || total <= 0) return weights.map(() => 0);
  const min = total >= n ? 1 : 0;
  const rest = total - min * n;
  const sum = weights.reduce((s, w) => s + w, 0) || 1;
  const raw = weights.map((w) => (w / sum) * rest);
  const out = raw.map((r) => min + Math.floor(r));
  let left = total - out.reduce((s, x) => s + x, 0);
  const order = raw.map((r, i) => ({ i, f: r - Math.floor(r) })).sort((a, b) => b.f - a.f || a.i - b.i);
  for (let k = 0; left > 0; k = (k + 1) % n, left--) out[order[k].i]++;
  return out;
}

// ---- התוכנית לכיתה ----
export function planClass(plan: YPlan, cls: YClass, exam: YExam | undefined, year: SchoolYear): ClassPlan {
  const warnings: string[] = [];
  const perDay = hoursByDay(plan, cls.id);
  const weekly = perDay.reduce((s, x) => s + x, 0);
  const start = plan.start > year.start ? plan.start : year.start;
  const examDate = cls.examDate && cls.examDate >= start ? cls.examDate : '';
  if (cls.examDate && !examDate) warnings.push('תאריך הבחינה כבר עבר או לפני תחילת התוכנית: התוכנית נבנתה עד סוף השנה.');
  if (examDate > year.end) warnings.push('הבחינה אחרי סוף שנת הלימודים: השעות נספרו עד סוף השנה בלבד.');
  if (!weekly) warnings.push('אין לכיתה שעות במערכת השעות.');

  // שבועות ושעות
  const weeks: Week[] = [];
  for (let w = weekStart(year.start); w <= year.end; w = addDays(w, 7)) {
    const wk: Week = { start: w, hours: 0, lost: 0, events: [], notes: [], kind: 'teach', items: [] };
    let inside = false; // יש בשבוע יום בתוך טווח התכנון (לפני הבחינה)
    let after = false;
    for (let d = 0; d < 7; d++) {
      const date = addDays(w, d);
      for (const n of year.notes) if (n.date === date) wk.notes.push(`${heDate(date)} ${n.label}`);
      if (examDate && date === examDate) wk.exam = date;
      if (date < start || date < year.start || date > year.end) continue;
      if (examDate && date >= examDate) { after = true; continue; }
      inside = true;
      const h = d < plan.days ? perDay[d] : 0;
      const why = closedReason(date, year, plan.blocked);
      if (why) {
        if (!wk.events.includes(why)) wk.events.push(why);
        wk.lost += h;
      } else wk.hours += h;
    }
    if (w < weekStart(start)) wk.kind = 'before';
    else if (wk.exam) wk.kind = 'exam';
    else if (!inside) wk.kind = after ? 'after' : 'off';
    else if (!wk.hours) wk.kind = 'off';
    weeks.push(wk);
  }

  // שבועות חזרה: N השבועות האחרונים שיש בהם שעות, לפני הבחינה (כולל השבוע של הבחינה)
  const live = weeks.filter((w) => (w.kind === 'teach' || w.kind === 'exam') && w.hours > 0);
  const reviewN = Math.max(0, Math.min(cls.reviewWeeks, live.length));
  const review = new Set(live.slice(live.length - reviewN).map((w) => w.start));
  for (const w of weeks) if (review.has(w.start) && w.kind === 'teach') w.kind = 'review';
  const reviewHours = live.filter((w) => review.has(w.start)).reduce((s, w) => s + w.hours, 0);
  const teachWeeks = live.filter((w) => !review.has(w.start));
  const teachHours = teachWeeks.reduce((s, w) => s + w.hours, 0);
  if (reviewN && reviewN === live.length && live.length) warnings.push('כל השבועות שנשארו הם שבועות חזרה: אין זמן ללמד נושאים חדשים.');

  // הנושאים
  const all = exam?.topics ?? [];
  const chosen = all.filter((t) => cls.topics.includes(t.id)).sort((a, b) => a.order - b.order);
  if (!exam) warnings.push('השאלון לא נמצא באתר.');
  else if (!chosen.length) warnings.push('לא נבחרו נושאים לכיתה.');
  const maxFocus = Math.max(0, ...all.map((t) => t.focus));
  const hours = allocate(chosen.map((t) => topicWeight(t, maxFocus)), teachHours);
  if (chosen.length && teachHours < chosen.length) warnings.push(`יש ${teachHours} שעות הוראה ל־${chosen.length} נושאים: לא כל נושא מקבל שעה. כדאי להוריד נושאים או שבועות חזרה.`);

  // פיזור לשבועות לפי הסדר
  const rows: TopicRow[] = chosen.map((t, i) => ({ id: t.id, title: t.title, hours: hours[i], weight: t.weight, focus: t.focus, past: t.past, first: '', last: '' }));
  let ti = 0, used = 0; // נושא נוכחי, כמה שעות שלו כבר שובצו
  for (const w of teachWeeks) {
    let free = w.hours;
    while (free > 0 && ti < rows.length) {
      const r = rows[ti];
      if (r.hours - used <= 0) { ti++; used = 0; continue; }
      const take = Math.min(free, r.hours - used);
      w.items.push({ topic: r.id, title: r.title, hours: take, from: used + 1, to: used + take, total: r.hours });
      if (!r.first) r.first = w.start;
      r.last = w.start;
      used += take;
      free -= take;
      if (used >= r.hours) { ti++; used = 0; }
    }
  }

  const gross = weeks.reduce((s, w) => s + w.hours + w.lost, 0);
  const lost = weeks.reduce((s, w) => s + w.lost, 0);
  return {
    cls, weekly, weeks, topics: rows,
    totals: { gross, lost, available: teachHours + reviewHours, teach: teachHours, review: reviewHours },
    warnings,
  };
}

// ---- התנגשויות במערכת ----
/** כיתות שמופיעות במערכת אבל לא קיימות (נמחקו) */
export function orphanCells(plan: YPlan): string[] {
  const ids = new Set(plan.classes.map((c) => c.id));
  return Object.entries(plan.grid).filter(([, v]) => v && !ids.has(v)).map(([k]) => k);
}

// ---- תוכנית חדשה ובדיקת תוכנית שנטענה ----
export function emptyPlan(year: SchoolYear, today: string): YPlan {
  return { v: 1, year: year.id, start: today > year.start && today <= year.end ? today : year.start, days: 5, periods: 10, grid: {}, classes: [], blocked: [], updated: 0 };
}
const isDate = (s: unknown) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
/** תוכנית משרת או מקובץ: מחזירה תוכנית תקינה או null */
export function cleanPlan(p: unknown): YPlan | null {
  const s = p as Partial<YPlan> | null;
  if (!s || s.v !== 1 || !isDate(s.start) || !Array.isArray(s.classes) || typeof s.grid !== 'object' || !s.grid) return null;
  const classes = s.classes
    .filter((c) => c && typeof c.id === 'string' && typeof c.exam === 'string')
    .slice(0, 40)
    .map((c) => ({
      id: String(c.id).slice(0, 20),
      name: String(c.name ?? '').slice(0, 40),
      exam: String(c.exam).slice(0, 8),
      topics: Array.isArray(c.topics) ? c.topics.map(String).slice(0, 80) : [],
      examDate: isDate(c.examDate) ? c.examDate! : '',
      reviewWeeks: Math.max(0, Math.min(12, Math.round(Number(c.reviewWeeks) || 0))),
    }));
  const grid: Record<string, string> = {};
  for (const [k, v] of Object.entries(s.grid)) if (/^\d-\d{1,2}$/.test(k) && typeof v === 'string' && v) grid[k] = v.slice(0, 20);
  const blocked = (Array.isArray(s.blocked) ? s.blocked : [])
    .filter((b) => b && isDate(b.from))
    .slice(0, 60)
    .map((b) => ({ from: b.from, to: isDate(b.to) && b.to >= b.from ? b.to : b.from, label: String(b.label ?? '').slice(0, 60) }));
  return {
    v: 1, year: String(s.year ?? ''), start: s.start!, days: s.days === 6 ? 6 : 5,
    periods: Math.max(1, Math.min(14, Math.round(Number(s.periods) || 10))),
    grid, classes, blocked, updated: Number(s.updated) || 0,
  };
}

// ---- ייצוא ----
const csvCell = (v: string | number) => {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const KIND_TEXT: Record<WeekKind, string> = { teach: 'הוראה', review: 'חזרה לבחינה', exam: 'שבוע הבחינה', after: 'אחרי הבחינה', off: 'חופשה', before: 'לפני תחילת התוכנית' };
export const kindText = (k: WeekKind) => KIND_TEXT[k];
/** CSV לאקסל (עם BOM כדי שעברית תיפתח נכון) */
export function toCsv(cps: ClassPlan[]): string {
  const lines = [['כיתה', 'שאלון', 'שבוע (יום ראשון)', 'שעות בשבוע', 'שעות שירדו', 'סוג', 'נושאים ושיעורים', 'חגים וחסימות'].map(csvCell).join(',')];
  for (const cp of cps)
    for (const w of cp.weeks) {
      if (w.kind === 'before') continue;
      const items = w.items.map((i) => `${i.title} (${i.from === i.to ? `שיעור ${i.from}` : `שיעורים ${i.from}–${i.to}`} מתוך ${i.total})`).join('; ');
      lines.push([cp.cls.name, cp.cls.exam, w.start, w.hours, w.lost, kindText(w.kind) + (w.exam ? ` (בחינה ${heDate(w.exam)})` : ''), items, w.events.join('; ')].map(csvCell).join(','));
    }
  lines.push('');
  lines.push(['כיתה', 'נושא', 'שעות', 'שבוע ראשון', 'שבוע אחרון', 'שאלות מבחינות עבר', 'שאלות במיקוד'].map(csvCell).join(','));
  for (const cp of cps) for (const t of cp.topics) lines.push([cp.cls.name, t.title, t.hours, t.first, t.last, t.past, t.focus].map(csvCell).join(','));
  return '﻿' + lines.join('\r\n');
}
