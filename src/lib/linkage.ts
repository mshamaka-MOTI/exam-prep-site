// סוגי מתלים במבט מאחור: תנועת המנגנון כשהגלגל עולה על מהמורה, שינוי הקמבר, שינוי רוחב העקבה והמסה הלא מוקפצת.
// מודל לימודי במישור אחד (מטרים). x = החוצה מאמצע הרכב, y = למעלה מהכביש. המרכב לא זז: מסתכלים על הגלגל ביחס למרכב.
export type Type = 'macpherson' | 'wishbone' | 'multilink' | 'trailing' | 'twist' | 'rigid';
export type Spring = 'coil' | 'leaf' | 'torsion' | 'air' | 'rubber' | 'hydro';
export type P = [number, number];
export const TYPES: Type[] = ['macpherson', 'wishbone', 'multilink', 'trailing', 'twist', 'rigid'];
export const SPRINGS: Spring[] = ['coil', 'leaf', 'torsion', 'air', 'rubber', 'hydro'];
export const RW = 0.31; // רדיוס הגלגל
export const HALF = 0.78; // חצי רוחב העקבה
const D = Math.PI / 180;

// אילו קפיצים נפוצים בכל מתלה
export const FITS: Record<Type, Spring[]> = {
  macpherson: ['coil', 'air'],
  wishbone: ['coil', 'torsion', 'air', 'rubber', 'hydro'],
  multilink: ['coil', 'air', 'hydro'],
  trailing: ['coil', 'torsion', 'rubber', 'hydro'],
  twist: ['coil'],
  rigid: ['coil', 'leaf', 'air'],
};
export const independent = (t: Type) => t !== 'rigid' && t !== 'twist';

// נקודות המנגנון במצב סטטי (צד אחד)
export const B: P = [0.28, 0.2]; // ציר הזרוע התחתונה במרכב
export const P0: P = [0.66, 0.17]; // מפרק כדורי תחתון
const C0: P = [HALF, RW]; // מרכז הגלגל
export const ARMS: Record<'wishbone' | 'multilink', { A: P; Q0: P }> = {
  wishbone: { A: [0.4, 0.5], Q0: [0.63, 0.53] }, // זרוע עליונה קצרה: קמבר שלילי בדחיסה
  multilink: { A: [0.33, 0.52], Q0: [0.63, 0.53] },
};
export const T: P = [0.57, 0.88]; // נקודת העיגון העליונה של התומכן (מקפרסון)

const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1]];
const add = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]];
const len = (a: P) => Math.hypot(a[0], a[1]);
const rot = (v: P, t: number): P => [v[0] * Math.cos(t) - v[1] * Math.sin(t), v[0] * Math.sin(t) + v[1] * Math.cos(t)];
const ang = (v: P) => Math.atan2(v[1], v[0]);
// חיתוך שני מעגלים: הפתרון הקרוב לנקודה near
function meet(c1: P, r1: number, c2: P, r2: number, near: P): P {
  const d = sub(c2, c1), L = len(d);
  const a = (r1 * r1 - r2 * r2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
  const m = add(c1, [(d[0] * a) / L, (d[1] * a) / L]);
  const s1: P = [m[0] - (d[1] * h) / L, m[1] + (d[0] * h) / L], s2: P = [m[0] + (d[1] * h) / L, m[1] - (d[0] * h) / L];
  return len(sub(s1, near)) < len(sub(s2, near)) ? s1 : s2;
}

export type Pose = {
  P: P; Q?: P; C: P; contact: P; // מפרק תחתון, מפרק עליון (או ראש התומכן), מרכז גלגל, שטח מגע
  tilt: number; // הטיית הגלגל ברדיאנים (חיובי = הראש פנימה)
  camber: number; // מעלות, ביחס לאנך. שלילי = הראש פנימה
  track: number; // שינוי רוחב העקבה בצד הזה (מ"מ, חיובי = החוצה)
  arm: number; // זווית הזרוע התחתונה (לציור הקפיץ ומוט הפיתול)
};

// מנגנון עם זרוע תחתונה: מוצאים את זווית הזרוע שבה מרכז הגלגל בגובה הנדרש
function arm(type: 'macpherson' | 'wishbone' | 'multilink', z: number): Pose {
  const ll = len(sub(P0, B)), th0 = ang(sub(P0, B));
  const up = type === 'macpherson' ? null : ARMS[type];
  const lu = up ? len(sub(up.Q0, up.A)) : 0, h = up ? len(sub(up.Q0, P0)) : 0;
  const psi0 = up ? ang(sub(up.Q0, P0)) : ang(sub(T, P0));
  const pose = (th: number) => {
    const P = add(B, [ll * Math.cos(th), ll * Math.sin(th)]);
    const Q = up ? meet(up.A, lu, P, h, up.Q0) : T;
    const tilt = ang(sub(Q, P)) - psi0; // חיובי = נגד כיוון השעון = הראש זז פנימה
    const C = add(P, rot(sub(C0, P0), tilt));
    const contact = add(C, rot([0, -RW], tilt));
    return { P, Q, C, contact, tilt, camber: -tilt / D, track: (contact[0] - HALF) * 1000, arm: th };
  };
  let lo = th0 - 0.7, hi = th0 + 0.7;
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (pose(mid).C[1] < RW + z) lo = mid; else hi = mid; }
  return pose((lo + hi) / 2);
}

// מנוחה פשוטה של גלגל שזז רק למעלה ולמטה, עם הטיה נתונה
function plain(z: number, tilt: number): Pose {
  const C: P = [HALF, RW + z];
  const contact = add(C, rot([0, -RW], tilt));
  return { P: C, C, contact, tilt, camber: -tilt / D, track: 0, arm: 0 }; // הסרן שומר על המרחק בין הגלגלים
}

// התנוחה של שני הגלגלים: zl, zr = כמה כל גלגל עלה (מטרים) ביחס למרכב
export function poses(type: Type, zl: number, zr: number): { l: Pose; r: Pose; axle: number } {
  if (type === 'macpherson' || type === 'wishbone' || type === 'multilink') return { l: arm(type, zl), r: arm(type, zr), axle: 0 };
  // סרן קשיח: הסרן נוטה, ושני הגלגלים נוטים איתו. קורת פיתול: הקורה מתפתלת, ולכן רק חלק מההטיה עובר לגלגלים
  const phi = Math.atan2(zl - zr, 2 * HALF); // חיובי = הצד השמאלי גבוה
  const k = type === 'rigid' ? 1 : type === 'twist' ? 0.45 : 0;
  // בצד שמאל "פנימה" הוא לכיוון ימין. כשהשמאל גבוה, ראש הגלגל השמאלי זז ימינה (פנימה) וראש הימני זז ימינה (החוצה)
  return { l: plain(zl, k * phi), r: plain(zr, -k * phi), axle: phi };
}

// מסה לא מוקפצת לגלגל (ק"ג, בערך): גלגל, בלם, תושבת, ומחצית מהזרועות, מהקפיץ ומהבולם
export const UNSPRUNG: Record<Type, number> = { macpherson: 36, wishbone: 40, multilink: 40, trailing: 35, twist: 38, rigid: 65 };
// עקומת הקפיץ: כוח לפי מהלך. k1 = קשיחות התחלתית, prog = כמה הוא מתקשה בסוף המהלך
export const CURVE: Record<Spring, { k1: number; prog: number }> = {
  coil: { k1: 1, prog: 0 }, leaf: { k1: 1.1, prog: 0.15 }, torsion: { k1: 1, prog: 0 },
  air: { k1: 0.8, prog: 1.2 }, rubber: { k1: 0.9, prog: 1.6 }, hydro: { k1: 0.7, prog: 1.5 },
};
// כוח יחסי (1 = עומס סטטי) במהלך x (-1 עד 1, חיובי = דחיסה)
export const springForce = (s: Spring, x: number) => {
  const c = CURVE[s];
  return Math.max(0, 1 + c.k1 * 0.8 * x + c.prog * 0.8 * x * Math.abs(x) * (x > 0 ? 1 : 0.4));
};
// מהמורה בצד אחד או פס האטה בשני הצדדים. t = 0 עד 1 במחזור
export function bump(t: number, both: boolean, h = 0.07): { zl: number; zr: number } {
  const w = (c: number) => { const x = (t - c) / 0.12; return Math.abs(x) < 1 ? h * 0.5 * (1 + Math.cos(Math.PI * x)) : 0; };
  // אחרי המהמורה הגלגל צונח מעט לבור קטן, כדי לראות גם מתיחה (ריבאונד)
  const dip = (c: number) => { const x = (t - c) / 0.09; return Math.abs(x) < 1 ? -h * 0.45 * 0.5 * (1 + Math.cos(Math.PI * x)) : 0; };
  const zl = w(0.3) + dip(0.62);
  return { zl, zr: both ? zl : 0 };
}
// מוט מייצב: כמה הוא מתפתל (מעלות) כשהגלגלים זזים בצורה שונה
export const barTwist = (zl: number, zr: number) => (Math.atan2(zl - zr, 0.45) / D);
