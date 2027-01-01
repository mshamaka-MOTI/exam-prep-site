// מודל לימודי של תזמון שסתומים משתנה: VVT (הזזת פאזה), VVL (הרמה מדורגת או רציפה) ושסתומים בלי גל זיזים.
// זוויות במעלות גל ארכובה. 0 = נמ"ע בתחילת היניקה, 180 = נמ"ת, 360 = נמ"ע בהצתה, 540 = נמ"ת, 720 = נמ"ע.
// הערכים והמדדים לדוגמה בלבד: הם מראים מגמות, לא נתוני מנוע מסוים.

export type Mode = 'vvt' | 'vvl' | 'free';
export type Step = 'low' | 'high' | 'cont';
export type Valve = { open: number; dur: number; lift: number; ramp: number }; // ramp > 0: פתיחה מהירה (בלי זיז)
export type Setting = {
  si: number; // יניקה: הקדמה (+) או איחור (−) של גל הזיזים, במעלות גל ארכובה
  se: number; // פליטה: איחור (+) או הקדמה (−)
  step: Step; // VVL: זיז נמוך, זיז גבוה, או רציף
  lift: number; // VVL רציף: הרמת היניקה (mm)
  io: number; ic: number; ec: number; fl: number; // בלי גל זיזים: IO לפני נמ"ע, IC אחרי נמ"ת, EC אחרי נמ"ע, הרמה
  off: boolean; // השבתת צילינדר (שסתומים סגורים)
};

export const LIFT_MAX = 9.5;
export const RANGE = { si: [-15, 35], se: [-10, 30], lift: [0.5, 9.5], io: [-20, 60], ic: [0, 90], ec: [-20, 40], fl: [1, 10] } as const;
const IN_PEAK = 104; // שיא ההרמה של היניקה במצב בסיס: 104° אחרי נמ"ע
export const BASE: Setting = { si: 0, se: 0, step: 'high', lift: 9.5, io: 12, ic: 40, ec: 8, fl: 9.5, off: false };

const contDur = (l: number) => 100 + 132 * Math.sqrt(Math.max(0, l) / LIFT_MAX); // ב־VVL רציף גם משך הפתיחה מתקצר

export function valves(mode: Mode, s: Setting): { in: Valve; ex: Valve } {
  const ex: Valve = { open: 495 - (mode === 'free' ? 0 : -s.se), dur: 233, lift: 9, ramp: 0 };
  if (mode === 'free') {
    ex.open = 495; ex.dur = 225 + s.ec; ex.ramp = 30; ex.lift = 9;
    const iv: Valve = { open: -s.io, dur: s.io + 180 + s.ic, lift: s.fl, ramp: 30 };
    if (s.off) { iv.lift = 0; ex.lift = 0; }
    return { in: iv, ex };
  }
  if (mode === 'vvt') return { in: { open: -12 - s.si, dur: 232, lift: LIFT_MAX, ramp: 0 }, ex };
  // VVL: שני זיזים על אותו שיא, או הרמה רציפה; מסובב הפאזה של היניקה פועל גם כאן
  const peak = IN_PEAK - s.si;
  const lift = s.step === 'low' ? 4 : s.step === 'high' ? LIFT_MAX : s.lift;
  const dur = s.step === 'low' ? 196 : s.step === 'high' ? 232 : contDur(s.lift);
  return { in: { open: peak - dur / 2, dur, lift, ramp: 0 }, ex };
}

const smooth = (t: number) => t * t * (3 - 2 * t);
export function liftAt(v: Valve, th: number) {
  if (v.lift <= 0) return 0;
  const x = (((th - v.open) % 720) + 720) % 720;
  if (x >= v.dur) return 0;
  if (!v.ramp) return v.lift * Math.sin((Math.PI * x) / v.dur) ** 2;
  const r = Math.min(v.ramp, v.dur / 2);
  return v.lift * (x < r ? smooth(x / r) : x > v.dur - r ? smooth((v.dur - x) / r) : 1);
}

// IO לפני נמ"ע, IC אחרי נמ"ת, EO לפני נמ"ת, EC אחרי נמ"ע
export function events(p: { in: Valve; ex: Valve }) {
  const o = ((p.in.open + 360) % 720) - 360;
  return {
    io: Math.round(-o), ic: Math.round(o + p.in.dur - 180),
    eo: Math.round(540 - p.ex.open), ec: Math.round(p.ex.open + p.ex.dur - 720),
    durIn: Math.round(p.in.dur), durEx: Math.round(p.ex.dur), lift: p.in.lift,
  };
}

// חפיפה לפי הנוסחה שנלמדת בכיתה: IO + EC (אפס כשאחד השסתומים סגור)
export function overlap(p: { in: Valve; ex: Valve }) {
  if (p.in.lift <= 0 || p.ex.lift <= 0) return 0;
  const e = events(p);
  return Math.max(0, e.io + e.ec);
}

const cl = (x: number) => Math.max(0, Math.min(100, Math.round(x)));
// מדדים איכותיים (0–100) להמחשת המגמות בלבד
export function effects(mode: Mode, s: Setting) {
  const p = valves(mode, s), e = events(p), o = overlap(p), li = e.lift;
  if (li <= 0) return { idle: 0, torque: 0, power: 0, egr: 0, fuel: 95, o, e, off: true };
  const throttleless = (mode === 'vvl' && s.step === 'cont') || mode === 'free';
  return {
    idle: cl(100 - o * 3.2 - Math.max(0, e.ic - 60) * 0.8),
    torque: cl((100 - Math.abs(e.ic - 25) * 1.8) * Math.min(1, li / 6)),
    power: cl((100 - Math.abs(e.ic - 60) * 1.5) * Math.min(1, li / LIFT_MAX) * Math.max(0, Math.min(1, (e.durIn - 150) / 80))),
    egr: cl(o * 2.6),
    fuel: cl(15 + Math.min(o, 30) * 1.3 + Math.max(0, Math.min(45, e.ic - 45)) * 0.9 + (throttleless ? 40 * Math.max(0, 1 - li / LIFT_MAX) : 0)),
    o, e, off: false,
  };
}

// מה מחשב המנוע מבקש בכל מצב נהיגה (ערכים לדוגמה)
export type Cond = 'idle' | 'cruise' | 'torque' | 'power' | 'cold';
export const CONDS: Record<Cond, { name: string; rpm: number; load: number; oil: boolean; set: Record<Mode, Partial<Setting>> }> = {
  idle: { name: 'סרק', rpm: 750, load: 10, oil: true, set: { vvt: { si: -10, se: -5 }, vvl: { si: -5, step: 'low' }, free: { io: 0, ic: 30, fl: 3, ec: 0, off: false } } },
  cruise: { name: 'שיוט (עומס חלקי)', rpm: 2000, load: 30, oil: true, set: { vvt: { si: 25, se: 20 }, vvl: { si: 10, step: 'cont', lift: 2.5 }, free: { io: 25, ic: 70, fl: 4, ec: 20, off: false } } },
  torque: { name: 'מומנט בסל"ד נמוך', rpm: 2000, load: 100, oil: true, set: { vvt: { si: 15, se: 0 }, vvl: { si: 15, step: 'low' }, free: { io: 10, ic: 25, fl: 9, ec: 5, off: false } } },
  power: { name: 'הספק בסל"ד גבוה', rpm: 6500, load: 100, oil: true, set: { vvt: { si: -15, se: 10 }, vvl: { si: -10, step: 'high' }, free: { io: 10, ic: 60, fl: 10, ec: 20, off: false } } },
  cold: { name: 'התנעה (אין עדיין לחץ שמן)', rpm: 250, load: 0, oil: false, set: { vvt: { si: -15, se: -10 }, vvl: { si: -15, step: 'low' }, free: { io: 0, ic: 40, fl: 4, ec: 0, off: false } } },
};

// מנגנון בוכנה–ארכובה: מרחק הבוכנה מנמ"ע (באותן יחידות כמו r ו־l)
export const pistonDrop = (th: number, r: number, l: number) => {
  const a = (th * Math.PI) / 180;
  return r * (1 - Math.cos(a)) + l - Math.sqrt(l * l - (r * Math.sin(a)) ** 2);
};

// המנוע לדוגמה שבאיור, במ"מ אמיתיים (באיור 1 מ"מ = יחידה אחת, גם בהרמה וגם בבוכנה, ולכן מה שרואים הוא מה שמחושב):
// מהלך, אורך הטלטל, והמקום שיש לשסתום בנמ"ע (תא השריפה, השקע בבוכנה והאטם יחד)
export const ENGINE = { stroke: 86, rod: 143, room: 9 };
export const drop = (th: number) => pistonDrop(th, ENGINE.stroke / 2, ENGINE.rod);
// המרווח הקטן ביותר בין שסתום לבוכנה לאורך המחזור, והזווית שבה הוא קורה. מרווח שלילי = מגע
export function minClearance(p: { in: Valve; ex: Valve }) {
  let mm = Infinity, at = 0;
  for (let t = -180; t <= 180; t++) {
    const c = ENGINE.room + drop(t) - Math.max(liftAt(p.in, t), liftAt(p.ex, t));
    if (c < mm) { mm = c; at = t; }
  }
  return { mm, at };
}

// מחזור העבודה (PWM) של שסתום השמן: 50% מחזיק, יותר מקדים, פחות מאחר. err = רצוי פחות בפועל
export const duty = (err: number) => Math.max(0, Math.min(100, Math.round(50 + 4 * err)));
