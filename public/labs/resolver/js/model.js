// החישוב של הרזולבר ושל המנוע באנימציה. בלי ציור, כדי שאפשר לבדוק אותו בנפרד (tests/resolver.test.ts).
// זווית: ברדיאנים, נגד כיוון השעון. מכנית = של הציר. חשמלית = מכנית כפול מספר זוגות הקטבים.
// מקורות: Texas Instruments SPRA605A (האותות ו־atan2), Minebea VR resolver (10 kHz, כופל לפי זוגות הקטבים),
// ספר השירות של טויוטה פריוס 2004 (רוטור אליפטי, סליל עירור ושני סלילי גילוי בסטטור), MathWorks PMSM (המומנט).
export const TAU = Math.PI * 2, RAD = Math.PI / 180;
export const LOBES = 2, PAIRS = 2, TEETH = 8;                 // רזולבר אליפטי, ומנוע עם שני זוגות קטבים
export const wrap = (x) => ((x % TAU) + TAU) % TAU;
// צורת הפלדה: כמה היא קרובה לטבעת בכיוון phi. 1 = הכי קרוב, 1- = הכי רחוק
export const shape = (phi, a, n = LOBES) => Math.cos(n * (phi - a));
// שן k: העירור מתחלף בין שן לשן, ולכן השדה נסגר דרך השכנות. שיניים זוגיות שייכות לקוסינוס, ואי־זוגיות לסינוס
export const tooth = (k, n = LOBES) => { const phi = k * TAU / (4 * n), q = k % 4; return { phi, coil: k % 2 ? 'sin' : 'cos', turn: q < 2 ? 1 : -1 }; };
// השדה בשן: P0 + P1·cos(n(phi-a)). הסליל מחובר בכיוונים הפוכים, ולכן החלק הקבוע מתבטל ונשאר רק החלק שתלוי בזווית
export function coils(a, n = LOBES, P0 = 1, P1 = 0.7) {
  let sin = 0, cos = 0; for (let k = 0; k < 4 * n; k++) { const t = tooth(k, n), f = P0 + P1 * shape(t.phi, a, n); if (t.coil === 'sin') sin += t.turn * f; else cos += t.turn * f; }
  const K = 2 * n * P1; return { sin: sin / K, cos: cos / K };
}
export const electrical = (sin, cos) => wrap(Math.atan2(sin, cos));
// המומנט היחסי לפי הזווית החשמלית בין השדה למגנטים: הכי חזק ברבע מחזור
export const torque = (lead) => Math.sin(lead);
// טעות באפס: השדה כבר לא ברבע מחזור
export const withError = (err) => torque(Math.PI / 2 + err);
// הזרמים בשלוש הפאזות, כשהשדה בזווית חשמלית f. חריץ k בסטטור של 12 חריצים
export const phases = (f) => [0, 1, 2].map((i) => Math.cos(f - i * TAU / 3));
export const slot = (k) => { const e = (30 + 60 * k) * RAD, q = k % 6, ph = [1, 0, 2, 1, 0, 2][q]; return { phi: (15 + 30 * k) * RAD, ph, sign: Math.round(Math.sin(e - ph * TAU / 3)) }; };
