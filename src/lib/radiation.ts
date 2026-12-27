// מודל המעבדה "קרינה ברכב חשמלי" (737919/radiation): מחסומים לקרינה מייננת, ושדה מגנטי של כבל מתח גבוה.
// כל הערכים המספריים של המחסומים הם להמחשה בלבד (סדר גודל), כדי להראות את העיקרון: מה עוצר מה, וחוק ההנחתה.

export type Ray = 'alpha' | 'beta' | 'gamma' | 'xray' | 'neutron';
export type Mat = 'paper' | 'al' | 'lead' | 'water';

export const RAYS: Record<Ray, { name: string; sym: string; kind: string }> = {
  alpha: { name: 'אלפא', sym: 'α', kind: 'חלקיק כבד וטעון' },
  beta: { name: 'בטא', sym: 'β', kind: 'אלקטרון מהיר' },
  gamma: { name: 'גמא', sym: 'γ', kind: 'גל אלקטרומגנטי מגרעין האטום' },
  xray: { name: 'רנטגן', sym: 'X', kind: 'גל אלקטרומגנטי ממכשיר' },
  neutron: { name: 'נייטרונים', sym: 'n', kind: 'חלקיק בלי מטען' },
};

// עובי בסנטימטרים. maxCm: העובי המקסימלי במעבדה. step: צעד הסליידר
export const MATS: Record<Mat, { name: string; maxCm: number; step: number }> = {
  paper: { name: 'נייר', maxCm: 0.1, step: 0.01 },
  al: { name: 'אלומיניום', maxCm: 5, step: 0.1 },
  lead: { name: 'עופרת', maxCm: 5, step: 0.1 },
  water: { name: 'מים', maxCm: 100, step: 5 },
};

// חלקיקים טעונים (אלפא, בטא) נעצרים בטווח מסוים: עד הטווח עוברים (ונחלשים), אחריו אפס.
// להמחשה: אלפא נעצרת כבר בנייר; בטא עוברת נייר ונעצרת בכמה מ"מ אלומיניום.
const RANGE_CM: Record<'alpha' | 'beta', Record<Mat, number>> = {
  alpha: { paper: 0.005, al: 0.002, lead: 0.001, water: 0.005 },
  beta: { paper: 1, al: 0.3, lead: 0.1, water: 1 },
};
// גלים ונייטרונים: נחלשים בחוק ההנחתה. עובי מחצית (HVL) בס"מ, להמחשה.
// Infinity = כמעט לא נחלש בעובי שבמעבדה.
const HVL_CM: Record<'gamma' | 'xray' | 'neutron', Record<Mat, number>> = {
  gamma: { paper: Infinity, al: 4, lead: 1, water: 10 },
  xray: { paper: Infinity, al: 0.5, lead: 0.05, water: 4 },
  neutron: { paper: Infinity, al: 10, lead: 10, water: 5 },
};

export function hvl(ray: Ray, mat: Mat): number | null {
  return ray === 'alpha' || ray === 'beta' ? null : HVL_CM[ray][mat];
}

/** החלק שעובר (0..1) דרך מחסום בעובי x ס"מ */
export function transmit(ray: Ray, mat: Mat, x: number): number {
  if (x <= 0) return 1;
  if (ray === 'alpha' || ray === 'beta') {
    const r = RANGE_CM[ray][mat];
    return x >= r ? 0 : 1 - x / r;
  }
  const h = HVL_CM[ray][mat];
  return h === Infinity ? 1 : Math.pow(0.5, x / h);
}

/** חוק ההנחתה בעובי מחצית: כמה נשאר אחרי n עוביי מחצית */
export const afterHalves = (n: number) => Math.pow(0.5, n);

/** המחסום ה"נכון" לכל סוג (כמו בטבלה בשיעור) */
export const STOPPER: Record<Ray, Mat> = { alpha: 'paper', beta: 'al', gamma: 'lead', xray: 'lead', neutron: 'water' };

// ---- שדה מגנטי של כבל ----
// μ0 / 2π = 2·10⁻⁷ T·m/A, כלומר 0.2 µT·m/A
const K = 0.2;
/** מוליך בודד: B = μ0·I / (2π·r). I באמפר, r במטרים, התוצאה במיקרו־טסלה */
export const bSingle = (I: number, r: number) => (K * I) / r;
/** זוג מוליכים צמוד עם זרמים מנוגדים, d המרחק ביניהם (מ'), נקודה על הקו שעובר דרך שניהם, r מהאמצע */
export function bPair(I: number, r: number, d: number): number {
  if (r <= d / 2) return bSingle(I, Math.max(r, 1e-4));
  return Math.abs(K * I * (1 / (r - d / 2) - 1 / (r + d / 2)));
}
/** ערך הייחוס של ICNIRP 2010 לציבור ב־50 Hz */
export const ICNIRP_50HZ_UT = 200;
