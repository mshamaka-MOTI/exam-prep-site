/* =========================================================================
   ממסרה פלנטרית: החשבון בלבד (בלי three.js), כדי שאפשר יהיה לבדוק אותו ב־tests/planetary.test.ts.

   משוואת ויליס (Willis) למערכת פלנטרית אחת:
     n_s · Z_s + n_r · Z_r = n_c · (Z_s + Z_r)
   s = גלגל שמש (Sun gear), c = נושא מזלות (Carrier), r = טבעת (Ring gear).
   כששני מספרי סיבובים ידועים, השלישי נקבע. יחס ההעברה i = n_כניסה / n_יציאה.
   ========================================================================= */

/** מספרי השיניים: אותם מספרים כמו בדוגמה בסיכום של 97006 (שמש 30, טבעת 78). מזל = (78 − 30) / 2 = 24. */
export const Z = { s: 30, p: 24, r: 78 };
export const PLANETS = 3;               // (30 + 78) / 3 = 36: שלושה מזלות במרווחים שווים משתלבים בשתיהן

export const NAMES = { s: 'גלגל השמש', c: 'נושא המזלות', r: 'הטבעת' };
export const SHORT = { s: 'שמש', c: 'נושא', r: 'טבעת' };
export const MEMBERS = ['s', 'c', 'r'];

/** כמה שיניים "שוקל" כל אלמנט במשוואה: n_s·Zs + n_r·Zr − n_c·(Zs+Zr) = 0 */
const W = { s: Z.s, r: Z.r, c: -(Z.s + Z.r) };

/** פותר את משוואת ויליס: נתונים שני אלמנטים (known = { s: 1000, r: 0 } למשל), מחזיר את מהירות השלישי. */
export function solve(known) {
  const keys = Object.keys(known);
  const [x] = MEMBERS.filter((k) => !keys.includes(k));
  const sum = keys.reduce((a, k) => a + W[k] * known[k], 0);
  return { ...known, [x]: -sum / W[x] };
}

/**
 * מצב המערכת לפי הבחירה של התלמיד.
 * input / output: אלמנט ('s' | 'c' | 'r'), שונים זה מזה. third: מה עושה האלמנט השלישי:
 *   'held'   בלום (נעצר): יחס העברה קבוע.
 *   'locked' מצמד נועל אותו לכניסה: כל המערכת מסתובבת כגוף אחד, 1:1 (ישיר).
 *   'free'   חופשי (סרק): אין שום דבר שעוצר אותו, ולכן אין העברת כוח. היציאה עומדת בגלל העומס (הרכב),
 *            והאלמנט החופשי מסתובב לבד.
 */
export function stateOf(input, output, third, nIn) {
  const [other] = MEMBERS.filter((k) => k !== input && k !== output);
  let n;
  if (third === 'locked') n = { s: nIn, c: nIn, r: nIn };
  else if (third === 'held') n = solve({ [input]: nIn, [other]: 0 });
  else n = solve({ [input]: nIn, [output]: 0 });
  const ratio = third === 'free' ? null : nIn / n[output];
  return { n, other, ratio, kind: kindOf(third, ratio) };
}

/** סוג המצב: הפחתה, הילוך מהיר (overdrive), אחורי, ישיר או סרק. */
export function kindOf(third, ratio) {
  if (third === 'free') return 'neutral';
  if (third === 'locked') return 'direct';
  if (ratio < 0) return 'reverse';
  return ratio > 1 ? 'reduction' : 'overdrive';
}

/** כל ששת הצירופים עם אלמנט בלום, לטבלה (יחס מחושב ולא כתוב ביד). */
export function table() {
  const rows = [];
  for (const held of MEMBERS) for (const input of MEMBERS) {
    if (input === held) continue;
    const [output] = MEMBERS.filter((k) => k !== held && k !== input);
    const st = stateOf(input, output, 'held', 1000);
    rows.push({ held, input, output, ratio: st.ratio, kind: st.kind });
  }
  return rows;
}

/**
 * מערכת היברידית עם חלוקת הספק (Power split, למשל THS: Toyota Hybrid System, מערכת ההנעה ההיברידית של טויוטה):
 *   מנוע הבעירה  -> נושא המזלות (c)
 *   MG1 (מנוע־גנרטור 1, בעיקר גנרטור ומתנע) -> גלגל השמש (s)
 *   MG2 (מנוע־גנרטור 2, מנוע ההנעה) והגלגלים -> הטבעת (r)
 * מהירות הטבעת מתוך ויליס: n_r = (n_c · (Zs+Zr) − n_s · Zs) / Zr
 */
export function ths(nEngine, nMg1) {
  return solve({ c: nEngine, s: nMg1 });
}

/* ---------- זוויות השיניים (במעלות), כך שהשיניים נכנסות זו לזו ---------- */
// בגלגלי kit.gearGeometry מרכז השן נמצא ב־1/8 מהפסיעה ומרכז הרווח ב־5/8. כך גם בטבעת (שיניים פנימיות).
export const TC = 0.125, GC = 0.625;
const pitch = (z) => 360 / z;
const wrap = (a, p) => ((a % p) + p) % p;
/** חלק הפסיעה שבו נמצאת נקודה בכיוון psi על גלגל שזווית הסיבוב שלו beta (0 = מרכז שן ב־TC) */
export const frac = (psi, beta, z) => wrap((psi - beta) / pitch(z), 1);

/** שילוב חיצוני (שמש–מזל): זווית B שבה הרווח של B יושב מול השן של A בכיוון psi מ־A. כמו בתיבת ההילוכים. */
export function meshExternal(psi, zA, zB, betaA) {
  const f = frac(psi, betaA, zA) - TC;
  return psi + 180 - pitch(zB) * (GC - f);
}
/** שילוב פנימי (מזל–טבעת): שני הגלגלים באותו כיוון בנקודת המגע (כיוון psi משני המרכזים), ולכן בלי היפוך הסימן. */
export function meshInternal(psi, zP, zR, betaP) {
  const f = frac(psi, betaP, zP) - TC;
  return psi - pitch(zR) * (GC + f);
}

/** זוויות ההתחלה: שמש ב־0, כל מזל לפי השמש, והטבעת לפי המזל הראשון. */
export function phases() {
  const carrier = Array.from({ length: PLANETS }, (_, i) => 90 + i * 360 / PLANETS);
  const planet = carrier.map((phi) => meshExternal(phi, Z.s, Z.p, 0));
  const ring = meshInternal(carrier[0], Z.p, Z.r, planet[0]);
  return { carrier, planet, ring };
}

/**
 * זוויות הסיבוב (במעלות) מתוך זוויות השמש, הנושא והטבעת שכבר מקיימות את ויליס.
 * המזל מסתובב סביב הציר שלו (ביחס לנושא): Zp · (θp − θc) = −Zs · (θs − θc)
 */
export function planetSpin(thS, thC) {
  return thC - (Z.s / Z.p) * (thS - thC);
}
