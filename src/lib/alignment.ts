// זוויות כיוון גלגלים בסרן הקדמי: חישוב ההשפעות, הדו"ח והרכבים לתרגול. כל הזוויות בדקות (60 = מעלה אחת).
// סימנים: קמבר חיובי = למעלה החוצה; קסטר חיובי = ציר ההיגוי נוטה למעלה לאחור; סטייה חיובית = התכנסות.
export type Side = 'l' | 'r';
export type Wheel = { camber: number; caster: number; toe: number; inc: number }; // inc = זווית מאוחדת: KPI + קמבר
export type Car = Record<Side, Wheel>;
export type Key = 'camber' | 'caster' | 'toe';

// נתוני יצרן של רכב לדוגמה (תחום מותר לכל גלגל), והפרש מותר בין הצדדים
export const SPEC: Record<Key, [number, number]> = { camber: [-60, 0], caster: [420, 480], toe: [0, 10] };
export const MAX_DIFF = 30;
export const STEP: Record<Key, number> = { camber: 15, caster: 30, toe: 5 };
export const good = (): Car => ({ l: { camber: -30, caster: 450, toe: 5, inc: 720 }, r: { camber: -30, caster: 450, toe: 5, inc: 720 } });
export const kpi = (w: Wheel) => w.inc - w.camber;

export function dm(m: number, sign = true): string {
  const a = Math.abs(Math.round(m));
  return `${m < 0 && a ? '−' : sign && a ? '+' : ''}${Math.floor(a / 60)}°${String(a % 60).padStart(2, '0')}′`;
}

const c01 = (x: number) => Math.max(0, Math.min(1, x));
// בלאי בכל גלגל (0 עד 1): צד פנימי, צד חיצוני ו"נוצות". בנסיעה ישרה הגלגלים חולקים את הסטייה הכוללת
export function wear(car: Car, s: Side) {
  const cam = car[s].camber, toe = (car.l.toe + car.r.toe) / 2;
  const f = c01((Math.abs(toe) - 12) / 30);
  return { out: c01(Math.max((cam - 15) / 90, toe > 0 ? f * 0.8 : 0)), in: c01(Math.max((-cam - 75) / 90, toe < 0 ? f * 0.8 : 0)), feather: f };
}
// משיכה לצד: חיובי = ימינה. לכיוון הקמבר החיובי יותר, ולכיוון הקסטר החיובי פחות. מעל חצי מעלה מרגישים
export function pull(car: Car): number {
  const x = (car.r.camber - car.l.camber + (car.l.caster - car.r.caster) * 0.6) / 60;
  return Math.abs(x) <= 0.55 ? 0 : x;
}
// הגה עקום בנסיעה ישרה: בנסיעה הגלגלים מתיישרים סביב הסטייה הממוצעת, וההגה מסתובב לפי יחס ההיגוי. חיובי = עם כיוון השעון
export const offCenter = (car: Car) => ((car.r.toe - car.l.toe) / 2 / 60) * 16;
// חזרת ההגה: קצב ההחזרה (לשנייה), בעיקר מהקסטר ומעט מה־KPI. FRICTION = חיכוך (מעלות לשנייה)
export const returnRate = (car: Car) => Math.max(0.12, (0.25 * (car.l.caster + car.r.caster)) / 120 + (0.02 * (kpi(car.l) + kpi(car.r))) / 120);
export const FRICTION = 12;
export const residual = (car: Car) => { const x = FRICTION / returnRate(car); return x < 6.5 ? 0 : Math.min(90, x); };

export const bad = (car: Car, k: Key, s: Side) => car[s][k] < SPEC[k][0] || car[s][k] > SPEC[k][1];
export const diffBad = (car: Car, k: Key) => k !== 'toe' && Math.abs(car.l[k] - car.r[k]) > MAX_DIFF;
// סימון אדום בדו"ח: הערך שחורג. אם שניהם בתחום ורק ההפרש גדול מדי, שני הצדדים מסומנים
export const flag = (car: Car, k: Key, s: Side) => bad(car, k, s) || (diffBad(car, k) && !bad(car, k, 'l') && !bad(car, k, 'r'));
export const aligned = (car: Car) => (['camber', 'caster', 'toe'] as Key[]).every((k) => !bad(car, k, 'l') && !bad(car, k, 'r') && !diffBad(car, k));

type Fault = { id: string; say: string; set: (c: Car) => void; why: string };
export const FAULTS: Fault[] = [
  { id: 'camber-r', say: 'הרכב נמשך ימינה, והצמיג הימני שחוק בצד החיצוני.', set: (c) => { c.r.camber = 75; }, why: 'הקמבר (שפיעת האופן) בימין היה חיובי מדי. הרכב נמשך לצד שבו הקמבר <b>חיובי יותר</b>, והצמיג נשען על הצד החיצוני.' },
  { id: 'camber-l', say: 'הצמיג השמאלי שחוק בצד הפנימי, והרכב נמשך ימינה.', set: (c) => { c.l.camber = -135; }, why: 'הקמבר (שפיעת האופן) בשמאל היה שלילי מדי. הצמיג נשען על הצד הפנימי, והרכב נמשך לצד השני, שבו הקמבר חיובי יותר.' },
  { id: 'toe-in', say: 'שני הצמיגים הקדמיים נשחקים מהר, בצורת "נוצות".', set: (c) => { c.l.toe = 35; c.r.toe = 35; }, why: 'התכנסות האופנים (Toe-in) הייתה גדולה מדי. הצמיגים נגררו הצידה כל הזמן, ולכן נשחקו מהר בצורת נוצות.' },
  { id: 'caster-both', say: 'אחרי פנייה ההגה לא חוזר למרכז, והרכב "משוטט" במהירות.', set: (c) => { c.l.caster = 210; c.r.caster = 210; }, why: 'הקסטר (קדם האופן) היה קטן מדי בשני הצדדים. בלי מספיק קסטר אין כוח שמחזיר את ההגה למרכז.' },
  { id: 'caster-l', say: 'הרכב נמשך שמאלה, אבל הצמיגים נשחקים באופן אחיד.', set: (c) => { c.l.caster = 330; }, why: 'הקסטר (קדם האופן) בשמאל היה נמוך. הרכב נמשך לצד שבו הקסטר <b>חיובי פחות</b>. קסטר כמעט לא משפיע על בלאי, ולכן הצמיגים נשארו תקינים.' },
  { id: 'toe-split', say: 'ההגה עקום בנסיעה ישרה, אבל הרכב לא נמשך לצד.', set: (c) => { c.l.toe = 35; c.r.toe = -25; }, why: 'הסטייה הכוללת (Toe, התכנסות אופנים) הייתה תקינה, אבל לא התחלקה שווה בין הגלגלים. לכן נוסעים ישר עם הגה עקום.' },
];
export const faulty = (f: Fault): Car => { const c = good(); f.set(c); return c; };
