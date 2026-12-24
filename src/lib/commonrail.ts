// מודל פשוט של מסילה משותפת (Common Rail) בדיזל, למעבדה CommonRailLab.
// הכול לדוגמה בלבד: הלחצים, הכמויות והזמנים קרובים לסדרי הגודל במנוע 4 צילינדרים, אבל אינם נתוני יצרן.
// יחידות: לחץ ב־bar, כמות ב־mm³ להזרקה, ספיקה ב־mm³ לשנייה, זווית במעלות ארכובה (°CA) יחסית לנמ"ע (0).

export type Fault = 'none' | 'filter' | 'pcv' | 'inj' | 'air';
export type InjType = 'sol' | 'piezo';
export type Inputs = { load: number; rpm: number; fault: Fault; bad: number; type: InjType; regen?: boolean };

export const CYL = 4;
export const START_MIN = 150; // מתחת ללחץ הזה המחשב לא מזריק בהתנעה
export const PMAX = 2000;
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));

/** לחץ רצוי במסילה: עולה עם העומס ומעט עם הסל"ד. סרק ≈ 300, עומס מלא ≈ 2000 bar */
export const desired = (load: number, rpm: number) => {
  if (rpm < 500) return 300; // התנעה
  const f = 0.72 * Math.pow(clamp(load), 0.9) + 0.28 * clamp((rpm - 800) / 3700);
  return Math.round(260 + (PMAX - 260) * f);
};

/** כמות ההזרקה הראשית (mm³ להזרקה) */
export const mainQty = (load: number, rpm: number) => (rpm < 500 ? 0 : 3 + 47 * clamp(load));

/** ספיקה מרבית שהמערכת יכולה לספק למשאבת הלחץ הגבוה (mm³/s): המשאבה מונעת מהמנוע, ולכן תלויה בסל"ד */
export const supply = (rpm: number, fault: Fault) => {
  let cap = 3.2 * rpm;
  if (fault === 'filter') cap = Math.min(cap, 4200); // מסנן סתום: הצד הנמוך לא מספיק בעומס
  if (fault === 'air') cap *= 0.2; // אוויר נדחס במקום סולר
  return cap;
};

/** מקדם דליפה לכל מזרק (mm³/s לכל bar): זה החזר הסולר (leak-off) */
export const leakCoef = (i: number, inp: Pick<Inputs, 'fault' | 'bad'>) => (inp.fault === 'inj' && i === inp.bad ? 4.2 : 0.25);
const pcvCoef = (fault: Fault) => (fault === 'pcv' ? 4 : 0);

/** צריכת סולר של ההזרקות (mm³/s) */
export const injFlow = (load: number, rpm: number) => (mainQty(load, rpm) + 3) * CYL * (rpm / 120);

/** הלחץ הגבוה ביותר שהמערכת יכולה להחזיק עכשיו (איזון בין ספיקה לצריכה ודליפות) */
export const reachable = (inp: Inputs) => {
  let coef = pcvCoef(inp.fault);
  for (let i = 0; i < CYL; i++) coef += leakCoef(i, inp);
  const flow = inp.rpm < 500 ? 0 : injFlow(inp.load, inp.rpm);
  return Math.max(0, (supply(inp.rpm, inp.fault) - 0.6 * flow) / coef);
};

/** מצב יציב: הלחץ בפועל, ופתיחת שסתום המינון (MU) באחוזים */
export const steady = (inp: Inputs) => {
  const D = desired(inp.load, inp.rpm), R = reachable(inp);
  // מנוע מונע: לא יורד מתחת לכ־250 bar (המחשב מגביל כמות ונכנס למצב חירום)
  const P = inp.rpm < 500 ? Math.min(D, R) : Math.max(Math.min(D, R), Math.min(D, 250));
  const mu = R <= D ? 100 : clamp(D / R) * 100;
  return { D, P, mu };
};

/** מתח חיישן לחץ המסילה (RPS): בערך 0.5 V בלי לחץ ו־4.5 V בלחץ מרבי */
export const rpsVolt = (p: number) => 0.5 + (4 * clamp(p, 0, 2200)) / 2200;

export type Shot = { kind: 'pilot' | 'main' | 'post'; soi: number; dur: number; q: number; cmd: number; cmdDur: number };

/**
 * ההזרקות של צילינדר אחד במחזור: מקדימה (pilot), ראשית (main) ומאוחרת (post).
 * הזווית מתקדמת עם הסל"ד (פחות זמן לכל מעלה) והמשך גדל עם הכמות וקטן עם הלחץ.
 */
export const shots = (inp: Inputs, p: number): Shot[] => {
  const { load, rpm, type } = inp;
  if (rpm < 500 && p < START_MIN) return [];
  const r = Math.max(rpm, 200);
  const degPerMs = (r * 6) / 1000;
  const k = 0.7; // q = k · t · √P
  const t = (q: number) => q / (k * Math.sqrt(Math.max(p, 50)));
  const delay = (type === 'piezo' ? 0.1 : 0.3) * degPerMs; // הפרש בין הפיקוד לפתיחת המחט
  const dwell = (type === 'piezo' ? 0.5 : 0.8) * degPerMs; // מרווח מינימלי בין הזרקות
  const q = rpm < 500 ? 30 : mainQty(load, rpm);
  const soi = rpm < 500 ? 0 : -(1 + 11 * clamp((rpm - 800) / 3700)) + 2 * clamp(load);
  const out: Shot[] = [];
  const add = (kind: Shot['kind'], s: number, qq: number) => {
    qq = Math.min(qq, k * Math.sqrt(Math.max(p, 50)) * 1.9); // לחץ נמוך: המחשב מגביל את משך ההזרקה
    const dur = t(qq) * degPerMs;
    out.push({ kind, soi: s, dur, q: qq, cmd: s - delay, cmdDur: dur * 0.85 });
    return s + dur;
  };
  // מקדימה: בסל"ד ועומס בינוניים ומטה. בפייזו אפשר שתיים
  const pilots = rpm < 3400 && load < 0.85 ? (type === 'piezo' && load < 0.5 ? 2 : 1) : 0;
  const pq = 1.5;
  let s = soi;
  for (let i = pilots; i > 0; i--) s -= t(pq) * degPerMs + dwell;
  for (let i = 0; i < pilots; i++) s = add('pilot', s, pq) + dwell;
  const end = add('main', soi, q);
  if (inp.regen) add('post', Math.max(end + dwell, 70), 6);
  else if (load > 0.15 && load < 0.8 && rpm >= 500) add('post', end + dwell, 2);
  return out;
};

/** גובה השיא של הזרקה: בהזרקה קטנה המחט לא מספיקה להתרומם עד הסוף */
export const peak = (s: Shot, h: number) => h * Math.min(1, 0.3 + s.q / 12);

/** קצב ההזרקה (יחסי) בזווית x, לציור הגרף: טרפז עם שיפועי פתיחה וסגירה */
export const rateAt = (list: Shot[], p: number, x: number, type: InjType) => {
  const h = Math.sqrt(Math.max(p, 0) / PMAX);
  const ramp = type === 'piezo' ? 0.8 : 1.6;
  let v = 0;
  for (const s of list) {
    const a = s.soi, b = s.soi + s.dur;
    if (x < a || x > b) continue;
    const rr = Math.min(ramp, s.dur / 2);
    v = Math.max(v, peak(s, h) * Math.min(1, (x - a) / rr, (b - x) / rr));
  }
  return v;
};

/** בדיקת החזר (leak-off): כמה מ"ל מצטברים בכל מבחנה בזמן נתון בלחץ נתון */
export const leakOff = (inp: Pick<Inputs, 'fault' | 'bad'>, p: number, seconds: number) =>
  Array.from({ length: CYL }, (_, i) => (leakCoef(i, inp) * p * seconds) / 1000);

/** נתיב SVG של גרף קצב ההזרקה (משמש גם לציור הסטטי בלי JS) */
export const ratePath = (list: Shot[], p: number, type: InjType, X: (deg: number) => number, Y: (v: number) => number, from = -40, to = 90) => {
  let d = '';
  for (let x = from; x <= to; x += 0.25) d += `${d ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(rateAt(list, p, x, type)).toFixed(1)}`;
  return d;
};
