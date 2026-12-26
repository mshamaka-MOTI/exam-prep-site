// מודל למעבדת "פארטו, מלאי ABC, זמן תקן והצעת מחיר" (שיעור 737003/service-center). בלי DOM.
// ערך = כמות × מחיר יחידה. ממיינים מהיקר לזול, מחשבים אחוז מהערך ואחוז מצטבר, ומחלקים ל־A/B/C.
// השיעור לא קובע גבולות לקבוצות: משתמשים בחלוקה המקובלת 80/15/5 (מצטבר עד 80% → A, עד 95% → B, השאר C).

export type Part = { name: string; qty: number; price: number };
export type Cls = 'A' | 'B' | 'C';
export type Row = Part & { value: number; share: number; cum: number; qtyShare: number; cls: Cls; rank: number };
export type Limits = { a: number; b: number };

export const LIMITS: Limits = { a: 80, b: 95 };
const EPS = 1e-9;

// הדוגמה מהשיעור: 5 מחשבי רכב ב־30,000 ש"ח, 40 רפידות ב־10,000 ש"ח ו־100 מסננים ב־3,000 ש"ח
export const LESSON_PARTS: Part[] = [
  { name: 'מחשב רכב', qty: 5, price: 6000 },
  { name: 'רפידות בלם', qty: 40, price: 250 },
  { name: 'מסנן', qty: 100, price: 30 },
];

// מחסן לדוגמה: כמויות בשנה ומחירים להמחשה בלבד (סך הכול 100,000 ש"ח)
export const DEMO_PARTS: Part[] = [
  { name: 'מסנן שמן', qty: 200, price: 10 },
  { name: 'מחשב מנוע', qty: 6, price: 7500 },
  { name: 'רפידות בלם', qty: 40, price: 200 },
  { name: 'מגב', qty: 50, price: 20 },
  { name: 'ערכת מצמד', qty: 20, price: 1100 },
  { name: 'מצבר', qty: 10, price: 500 },
  { name: 'נורה', qty: 100, price: 5 },
  { name: 'משאבת מים', qty: 15, price: 800 },
  { name: 'רצועת תזמון', qty: 20, price: 150 },
  { name: 'מסנן אוויר', qty: 100, price: 15 },
];

export const value = (p: Part) => Math.max(0, p.qty) * Math.max(0, p.price);

export const classOf = (cum: number, first: boolean, lim: Limits = LIMITS): Cls =>
  first || cum <= lim.a + EPS ? 'A' : cum <= lim.b + EPS ? 'B' : 'C';

export function analyze(parts: Part[], lim: Limits = LIMITS) {
  const list = parts.filter((p) => p.name.trim() !== '' || value(p) > 0);
  const total = list.reduce((s, p) => s + value(p), 0);
  const units = list.reduce((s, p) => s + Math.max(0, p.qty), 0);
  const sorted = [...list].sort((x, y) => value(y) - value(x));
  let run = 0;
  const rows: Row[] = sorted.map((p, i) => {
    const v = value(p);
    run += v;
    const share = total ? (v / total) * 100 : 0;
    const cum = total ? (run / total) * 100 : 0;
    return { ...p, value: v, share, cum, qtyShare: units ? (Math.max(0, p.qty) / units) * 100 : 0, cls: classOf(cum, i === 0, lim), rank: i };
  });
  return { rows, total, units };
}

// לכל קבוצה: כמה פריטים, איזה אחוז מהיחידות ואיזה אחוז מהערך
export function summary(rows: Row[]) {
  const out: Record<Cls, { n: number; qtyShare: number; valueShare: number }> = {
    A: { n: 0, qtyShare: 0, valueShare: 0 }, B: { n: 0, qtyShare: 0, valueShare: 0 }, C: { n: 0, qtyShare: 0, valueShare: 0 },
  };
  for (const r of rows) { const o = out[r.cls]; o.n++; o.qtyShare += r.qtyShare; o.valueShare += r.share; }
  return out;
}

// זמן תקן והצעת מחיר. מחיר העבודה מחושב לפי זמן התקן (לא לפי הזמן בפועל):
// לפי סעיף 139, שעות העבודה שקבע היצרן הן הזמן המרבי שמותר לחייב עליו.
export const laborPrice = (stdHours: number, rate: number) => stdHours * rate;
export const quoteTotal = (stdHours: number, rate: number, parts: number) => laborPrice(stdHours, rate) + parts;
export const chargedHours = (stdHours: number, _actualHours: number) => stdHours;

// מדדי ביצוע (באחוזים)
export const utilization = (worked: number, attendance: number) => (attendance ? (worked / attendance) * 100 : 0);
export const efficiency = (stdDone: number, worked: number) => (worked ? (stdDone / worked) * 100 : 0);
export const productivity = (stdDone: number, attendance: number) => (attendance ? (stdDone / attendance) * 100 : 0);

// נקודת הזמנה מחדש = צריכה יומית × זמן אספקה + מלאי ביטחון
export const reorderPoint = (daily: number, leadDays: number, safety: number) => daily * leadDays + safety;
