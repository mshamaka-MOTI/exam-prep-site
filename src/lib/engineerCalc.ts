// מעבדת engineer-calc (97006/engineer-topics): חישובי ממיר מומנט, גל הינע, כושר בלימה והחלטה לפי תקנות 308–309.
// הנוסחאות והסימנים בדיוק כמו בשיעור. בלי DOM, נבדק ב־tests/engineer-calc.test.ts.

// ---- ממיר מומנט: μ = M_T / M_P, ν = n_T / n_P, η = μ · ν ----
/** יחס המומנט בזינוק (ν = 0). בשיעור: "בערך 2–2.5". הערך המדויק להמחשה */
export const MU0 = 2.2;
/** נקודת הצימוד. בשיעור: ν בערך 0.85–0.9. הערך המדויק להמחשה */
export const NU_C = 0.87;

/** אופיין להמחשה: יחס המומנט יורד בקו ישר מ־MU0 ל־1 בנקודת הצימוד, ומשם 1 (הסטטור משתחרר) */
export const muAt = (nu: number) => (nu <= NU_C ? MU0 - ((MU0 - 1) * Math.max(0, nu)) / NU_C : 1);
/** נצילות לפי האופיין: η = μ · ν */
export const etaAt = (nu: number) => muAt(nu) * nu;

export type Tc = { nu: number; MT: number; eta: number };
/** הממיר בנקודת עבודה: מומנט וסל"ד המשאבה, סל"ד הטורבינה ויחס המומנט מהאופיין */
export function tc(MP: number, nP: number, nT: number, mu: number): Tc {
  const nu = nT / nP;
  return { nu, MT: mu * MP, eta: mu * nu };
}

// ---- גל ההינע: M_s = M_e · i_g · η_g, n_s = n_e / i_g ----
export const shaftTorque = (Me: number, ig: number, etag: number) => Me * ig * etag;
export const shaftSpeed = (ne: number, ig: number) => ne / ig;

// ---- חוזק בפיתול: τ = M / W_p ----
/** גל מלא: W_p = π d³ / 16 (מטר, תוצאה במ"ק) */
export const wpSolid = (d: number) => (Math.PI * d ** 3) / 16;
/** גל צינור: W_p = π (D⁴ − d⁴) / (16 D) */
export const wpTube = (D: number, d: number) => (Math.PI * (D ** 4 - d ** 4)) / (16 * D);
/** מאמץ הפיתול ב־MPa: מומנט ב־N·m, W_p במ"ק */
export const tauMPa = (M: number, Wp: number) => M / Wp / 1e6;

// ---- מהירות קריטית: n_cr ∝ √(D² + d²) / L² ----
/** פי כמה משתנה המהירות הקריטית כשמשנים קטרים ואורך (שאר הדברים זהים) */
export function critFactor(from: { D: number; d: number; L: number }, to: { D: number; d: number; L: number }) {
  const k = (s: { D: number; d: number; L: number }) => Math.sqrt(s.D ** 2 + s.d ** 2) / s.L ** 2;
  return k(to) / k(from);
}

// ---- כושר בלימה: Z = ΣF_b / (m · g) · 100% ----
export const G = 9.81;
export const brakeZ = (forces: number[], m: number, g = G) => (forces.reduce((s, f) => s + f, 0) / (m * g)) * 100;
/** הפרש בין צדדים באותו סרן, באחוזים מהכוח הגדול (כמו בדוגמה בשיעור) */
export const sideDiff = (a: number, b: number) => (Math.abs(a - b) / Math.max(a, b)) * 100;

// ---- בדיקת חנק ----
export type Stall = 'high' | 'low' | 'ok';
/** משווים לנתון היצרן. "גבוה" או "נמוך בכמה מאות": סטייה של 200 סל"ד ומעלה (הסף להמחשה) */
export const stallVerdict = (measured: number, spec: number, tol = 200): Stall =>
  measured >= spec + tol ? 'high' : measured <= spec - tol ? 'low' : 'ok';

// ---- תקנות 308–309 ----
/** המכלולים שתקנה 309 מונה, ועוד אזור שלא ברשימה (להשוואה) */
export type Zone = 'steer' | 'brake' | 'frame' | 'roof' | 'floor' | 'susp' | 'airbag' | 'fender';
export const ZONE_309: Zone[] = ['steer', 'brake', 'frame', 'roof', 'floor', 'susp', 'airbag'];
export type RegKey = 'none' | 'ban309' | 'toTest' | 'notice308' | 'total';
export type RegCase = {
  zone?: Zone; // היכן הנזק (אם יש)
  repaired?: boolean; // תוקן במוסך
  assessorPct?: number; // נזק גולמי שקבע השמאי, באחוזים
  inspector?: boolean; // בוחן או שוטר מצאו שהרכב עלול לסכן את התנועה
};
/** ההחלטה לפי מה שכתוב בשיעור */
export function regDecision(c: RegCase): RegKey {
  if ((c.assessorPct ?? 0) > 60) return 'total';
  if (c.inspector) return 'notice308';
  if (c.zone && ZONE_309.includes(c.zone)) {
    if (c.repaired) return 'toTest'; // מותר לנסוע רק לבדיקה במפעל הבודק, עד 3 ימים מגמר התיקון
    return 'ban309';
  }
  return 'none';
}
