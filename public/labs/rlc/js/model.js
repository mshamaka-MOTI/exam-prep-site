// החישוב של האנימציה "מתח וזרם בנגד, בסליל ובקבל". בלי ציור, כדי שאפשר לבדוק אותו בנפרד (tests/rlc.test.ts).
// מקורות: OpenStax University Physics Volume 2, פרקים 10.5 (טעינת קבל), 14.4 (סליל וסוללה), 15.2 ו־15.3 (זרם חילופין ומעגל RLC טורי).
// רכיבים אידיאליים, ובזרם חילופין: אחרי שהמעגל התייצב. כיוון הזרם הוא הכיוון המקובל, מהפלוס אל המינוס.
export const TAU = Math.PI * 2, RAD = Math.PI / 180;
export const wrap = (x) => ((x % TAU) + TAU) % TAU;
// כמה המתח מקדים את הזרם, ברדיאנים
export const LEAD = { R: 0, L: Math.PI / 2, C: -Math.PI / 2 };
export const REAL_COIL = 60 * RAD;                              // סליל עם התנגדות, לדוגמה: XL גדול פי 1.73 מההתנגדות
// זרם חילופין ברכיב אחד. הזרם והמתח כל אחד יחסית לשיא שלו
export const ac = (kind, a, lead = LEAD[kind]) => ({ i: Math.sin(a), v: Math.sin(a + lead) });
// המטען על הקבל (וגם ההזזה של המטען בחוט) הוא הסכום המצטבר של הזרם
export const moved = (a) => -Math.cos(a);
// סוללה, מתג, נגד ורכיב. t ביחידות של קבוע הזמן, k: סליל או קבל גדולים פי k. יחסית ל־V ול־V/R
export function dc(kind, t, k = 1) {
  const e = Math.exp(-Math.max(0, t) / k), on = t >= 0 ? 1 : 0;
  return kind === 'L' ? { i: on * (1 - e), v: on * e, moved: on * (t - k * (1 - e)) } : { i: on * e, v: on * (1 - e), moved: on * k * (1 - e) };
}
// סוללה, מתג, נגד, סליל וקבל בטור. u: הזמן מסגירת המתג, ביחידות של L/R. K: פי כמה R·C גדול מ־L/R (כאן יותר מ־4, ולכן אין תנודות)
// הערכים לדוגמה: 12 וולט, 10 אוהם, 0.1 הנרי, 4700 מיקרופאראד. MS: כמה אלפיות שנייה ביחידת זמן אחת
export const K = 4.7, MS = { L: 10, C: 47 }, IMAX = 1.2;
export function step(u, k = K) {
  const q = Math.sqrt(1 - 4 / k), a = (1 + q) / 2, b = (1 - q) / 2; if (u < 0) return { i: 0, R: 0, L: 0, C: 0, moved: 0 };
  const A = Math.exp(-a * u), B = Math.exp(-b * u), i = (B - A) / q, L = (a * A - b * B) / q, C = 1 - i - L; return { i, R: i, L, C, moved: k * C };
}
// המעגל הטורי השלם: 12 וולט בשיא, נגד 10 אוהם. f: התדר יחסית לתדר שבו הסליל והקבל שווים (10 אוהם כל אחד)
export const V0 = 12, R = 10, X0 = 10, FREQ = { low: 0.5, mid: 1, high: 2 };
export function series(f = FREQ.high) {
  const XL = X0 * f, XC = X0 / f, Z = Math.hypot(R, XL - XC), I = V0 / Z;
  return { XL, XC, Z, I, phi: Math.atan2(XL - XC, R), VR: I * R, VL: I * XL, VC: I * XC };
}
export function at(f, a) {
  const s = series(f), c = Math.cos(a), i = s.I * Math.sin(a);
  return { i, R: i * R, L: s.VL * c, C: -s.VC * c, S: V0 * Math.sin(a + s.phi) };
}
// עיגול לעשירית, כך שהסכום שכתוב על המסך מדויק: העודף הולך לרכיב שהעיגול שלו הכי רחוק
export function rounded(o) {
  const k = ['R', 'L', 'C'], x = k.map((n) => o[n] * 10), y = x.map(Math.round), S = Math.round(o.S * 10); let d = S - y.reduce((p, q) => p + q, 0);
  while (d) { const g = Math.sign(d), j = x.map((v, n) => (v - y[n]) * g).reduce((b, v, n, A) => (v > A[b] ? n : b), 0); y[j] += g; d -= g; }
  return { R: y[0] / 10, L: y[1] / 10, C: y[2] / 10, S: S / 10 };
}
