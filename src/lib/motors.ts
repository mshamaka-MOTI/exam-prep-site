// מודל פשוט של שלושה מנועים חשמליים, למעבדת "יסודות המנועים החשמליים" (737919/motor-basics).
// הערכים להמחשה בלבד; הנוסחאות הן הקשרים הבסיסיים מספרי הלימוד.

/** מהירות סינכרונית [סל"ד]: n = 60·f / p, כש־p הוא מספר זוגות הקטבים */
export const syncRpm = (f: number, p: number) => (60 * f) / p;

/** החלקה של מנוע אסינכרוני (0 עד 1): s = (ns − n) / ns */
export const slip = (ns: number, n: number) => (ns - n) / ns;

/** מהירות הרוטור מתוך המהירות הסינכרונית וההחלקה */
export const rpmFromSlip = (ns: number, s: number) => ns * (1 - s);

// ---- מנוע DC עם מברשות ומגנט/סליל עירור קבוע ----
// U = E + I·R,  E = k·ω,  T = k·I
export type Dc = { U: number; R: number; k: number };
export const DC: Dc = { U: 12, R: 0.5, k: 0.05 }; // 12V, נגד עוגן 0.5Ω, קבוע מנוע 0.05 V·s/rad (להמחשה)
const RPM = 60 / (2 * Math.PI);
/** מצב עבודה של מנוע DC תחת מומנט עומס TL [N·m] */
export function dcPoint(TL: number, m: Dc = DC) {
  const I = TL / m.k;
  const w = Math.max(0, (m.U - I * m.R) / m.k);
  return { I: w > 0 ? I : m.U / m.R, rpm: w * RPM, E: m.k * w };
}
export const dcNoLoadRpm = (m: Dc = DC) => (m.U / m.k) * RPM;
export const dcStallTorque = (m: Dc = DC) => (m.k * m.U) / m.R;

// ---- מנוע סינכרוני עם מגנטים קבועים (PMSM) ----
// T = Tmax · sin δ ; δ = זווית העומס בין השדה המסתובב לרוטור. מעל Tmax הרוטור יוצא מסינכרון.
export function pmsmAngle(TL: number, Tmax: number): number | null {
  if (TL > Tmax) return null;
  return (Math.asin(Math.max(0, TL) / Tmax) * 180) / Math.PI;
}

// ---- מנוע אסינכרוני (השראה, כלוב סנאי): נוסחת קלוס ----
// T = 2·Tk / (s/sk + sk/s). באזור היציב s < sk
export const klossT = (s: number, Tk: number, sk: number) => (s <= 0 ? 0 : (2 * Tk) / (s / sk + sk / s));
/** ההחלקה באזור היציב שבה המנוע מפתח מומנט TL; null אם TL גדול ממומנט הפריצה */
export function inductionSlip(TL: number, Tk: number, sk: number): number | null {
  if (TL <= 0) return 0;
  if (TL > Tk) return null;
  const r = Tk / TL; // s/sk + sk/s = 2r  →  x² − 2r·x + 1 = 0, x = s/sk
  return sk * (r - Math.sqrt(r * r - 1));
}
