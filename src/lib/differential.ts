// מודל פשוט של דיפרנציאל לסרן מניע (מעבדת DifferentialLab).
// קינמטיקה: n_L + n_R = 2·n_carrier בדיפרנציאל פתוח. מומנט: מתחלק שווה בדיפרנציאל פתוח.
// המומנטים, יחס ה־LSD (דיפרנציאל מוגבל החלקה) והאחיזה על קרח הם ערכים לדוגמה.

export type Mode = 'open' | 'lsd' | 'lock';
export type DiffInput = { R: number; nc: number; mode: Mode; ice: boolean };
export type Diff = {
  nL: number; nR: number; nC: number; nS: number; nP: number; // סל"ד: שמאל, ימין, בית, סטליט על הציר שלו, סבבת
  tL: number; tR: number; kmh: number; stuck: boolean; scrub: boolean; note: string;
};

export const TRACK = 1.5; // רוחב מסלול, מ'
export const Z_SIDE = 16, Z_SPIDER = 10; // שיני פלנטור וסטליט
export const FINAL = 3.9; // יחס סופי (סבבת לעטרה)
export const R_WHEEL = 0.31; // רדיוס גלגול, מ'
export const T_IN = 600; // מומנט בבית בנסיעה רגילה, N·m
export const T_ICE = 40; // המומנט המרבי שגלגל על קרח מחזיק לפני שהוא מחליק, N·m
export const T_MOVE = 100; // המומנט שהגלגל שאוחז צריך כדי להזיז את הרכב, N·m
export const LSD_BIAS = 3; // יחס חלוקת מומנט מרבי ב־LSD

// מחוון הפנייה: 0 = ישר, 1..100 = רדיוס מ־40 מ' עד 4 מ'
export const radiusFromSlider = (v: number) => (v <= 0 ? Infinity : 40 - (36 * (Math.min(100, v) - 1)) / 99);
export const sliderForRadius = (R: number) => (isFinite(R) ? Math.round(1 + ((40 - R) * 99) / 36) : 0);

const kmh = (n: number) => (n * 2 * Math.PI * R_WHEEL * 60) / 1000;

export function diffState({ R, nc, mode, ice }: DiffInput): Diff {
  let nL = nc, nR = nc, tL = T_IN / 2, tR = T_IN / 2, stuck = false, scrub = false, note = '';
  if (ice) {
    // גלגל ימין על קרח, נסיעה ישרה מעמידה
    if (mode === 'open') {
      nL = 0; nR = 2 * nc; tL = T_ICE; tR = T_ICE; stuck = true;
      note = 'כל הסיבוב הולך לגלגל שמחליק';
    } else if (mode === 'lsd') {
      tR = T_ICE; tL = T_ICE * LSD_BIAS; // 120 > 100: הרכב זז, והגלגל על הקרח עדיין מחליק קצת
      nL = 0.7 * nc; nR = 1.3 * nc;
      note = 'המצמדים מעבירים יותר מומנט לגלגל שאוחז';
    } else {
      tR = T_ICE; tL = T_IN - T_ICE;
      note = 'הגלגל שאוחז מקבל כמעט את כל המומנט';
    }
  } else if (isFinite(R)) {
    const kIn = (R - TRACK / 2) / R, kOut = (R + TRACK / 2) / R; // פנייה שמאלה: שמאל פנימי
    if (mode === 'lock') {
      scrub = true;
      note = 'גלגל אחד נגרר';
    } else {
      nL = nc * kIn; nR = nc * kOut;
      if (mode === 'lsd') { tL = T_IN * 0.55; tR = T_IN * 0.45; note = 'קצת יותר מומנט לגלגל האיטי'; }
    }
  }
  const nS = ((nR - nL) / 2) * (Z_SIDE / Z_SPIDER);
  const speed = ice ? (stuck ? 0 : kmh(nL)) : kmh((nL + nR) / 2);
  return { nL, nR, nC: nc, nS, nP: nc * FINAL, tL, tR, kmh: speed, stuck, scrub, note };
}

// ארבעת המצבים המרכזיים, זה ליד זה
export const STATES: { title: string; input: DiffInput; text: string }[] = [
  { title: 'נסיעה ישרה', input: { R: Infinity, nc: 400, mode: 'open', ice: false }, text: 'שני הגלגלים כמו הבית. הסטליט לא מסתובב על הציר שלו, והמכלול מסתובב כגוש אחד.' },
  { title: 'פנייה (רדיוס 6 מ\')', input: { R: 6, nc: 400, mode: 'open', ice: false }, text: 'החיצוני מהיר, הפנימי איטי, והממוצע = הבית. הסטליט מסתובב ומאפשר את ההפרש.' },
  { title: 'גלגל על קרח (פתוח)', input: { R: Infinity, nc: 400, mode: 'open', ice: true }, text: 'הגלגל על הקרח מסתובב פי 2, השני עומד. המומנט קטן בשני הצדדים, והרכב תקוע.' },
  { title: 'גלגל על קרח (נעול)', input: { R: Infinity, nc: 400, mode: 'lock', ice: true }, text: 'שני הגלגלים כמו הבית. הגלגל שאוחז מקבל את רוב המומנט, והרכב יוצא.' },
].map((s) => ({ ...s, input: s.input as DiffInput }));
