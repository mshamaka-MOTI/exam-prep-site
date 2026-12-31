// נקישות במנוע: החישוב שמאחורי האנימציה. בלי ציור ובלי גישה לדף, כדי שאפשר לבדוק אותו (tests/knock-sensor.test.ts).
// זה מודל לימודי פשוט של צילינדר אחד, לא מנוע מסוים. המקורות:
// - נקישה = התלקחות עצמית של גז הקצה לפני הלהבה: SAE J. Engines 2021, "Knock: A Century of Research".
// - זמן ההשהיה עד התלקחות עצמית, לפי לחץ, טמפרטורה ואוקטן: Douaud & Eyzat, SAE 780080. צוברים אותו לאורך הדחיסה והבעירה.
//   T1 כויל כך שהגבול יצא סביר (בנזין 95: 20 מעלות). לכן הגבולות והלחצים הם לדוגמה בלבד.
// - תדר הנקישה: אופן התנודה הראשון בגליל, f = 1.841·c / (π·D) (Draper). בקוטר 86 מ"מ יוצא בערך 6.5 קילוהרץ,
//   ובמנועים מודרניים נמדדו בערך 6 קילוהרץ (SAE 2018-01-1666).
export const ENGINE = { D: 0.086, S: 0.086, L: 0.143, CR: 10, RPM: 2000, P1: 0.95, T1: 294 };
export const SOUND = 950;                                        // מהירות הקול בגזים הבוערים, m/s (בערך 2,500 קלווין)
export const FREQ = 1.841 * SOUND / (Math.PI * ENGINE.D);        // הרץ
export const PERIOD = 360 * ENGINE.RPM / 60 / FREQ;              // תנודה אחת, במעלות גל ארכובה
export const TAU = 9;                                            // דעיכת התנודה, במעלות
export const A0 = -180, A1 = 180, STEP = 0.1;
const rad = Math.PI / 180, area = Math.PI / 4 * ENGINE.D ** 2, VC = area * ENGINE.S / (ENGINE.CR - 1);

/** מרחק הבוכנה מהנמ"ע, כחלק מהמהלך (0 = נמ"ע, 1 = נמ"ת) */
export const travel = (deg) => { const r = ENGINE.S / 2, l = ENGINE.L, t = deg * rad; return (r * (1 - Math.cos(t)) + l - Math.sqrt(l * l - (r * Math.sin(t)) ** 2)) / ENGINE.S; };
const vol = (deg) => VC + area * ENGINE.S * travel(deg);

/** מחזור אחד: adv = הקדמת ההצתה במעלות, on = מספר האוקטן */
export function simulate(adv, on) {
  const n = Math.round((A1 - A0) / STEP) + 1, p = new Float32Array(n), x = new Float32Array(n);
  const { P1, T1, RPM } = ENGINE, g = 1.3, gu = 1.33, Q = 1180, DUR = 48, dt = STEP / (6 * RPM) * 1000; // dt באלפיות שנייה
  let P = P1, burnt = 0, sum = 0, knockAt = null, left = 0;
  p[0] = P;
  for (let i = 1; i < n; i++) {
    const a = A0 + i * STEP, V0 = vol(a - STEP), V1 = vol(a), u = (a + adv) / DUR;
    let xb = u > 0 ? 1 - Math.exp(-5 * u ** 3) : 0;
    if (knockAt === null && burnt < 0.96) {
      const T = T1 * (P / P1) ** ((gu - 1) / gu);
      sum += dt / (17.68 * (on / 100) ** 3.402 * (P / 1.013) ** -1.7 * Math.exp(3800 / T));
      if (sum >= 1) { knockAt = a; left = 1 - burnt; }
    }
    if (knockAt !== null) xb = Math.max(xb, 1 - left * Math.exp(-(a - knockAt) / 0.6));
    P = P * (V0 / V1) ** g + (g - 1) * Q * (xb - burnt) / V1 / 1e5;
    burnt = xb; p[i] = P; x[i] = xb;
  }
  const amp = knockAt === null ? 0 : Math.min(16, 2 + 90 * left);     // גובה התנודה בבר: ככל שנשאר יותר גז קצה, הנקישה חזקה יותר
  const knock = amp > 0;
  let peak = 0, peakAt = 0;
  for (let i = 0; i < n; i++) if (p[i] > peak) { peak = p[i]; peakAt = A0 + i * STEP; }
  return { adv, on, p, x, knock, knockAt, left, amp, peak, peakAt };
}
const at = (arr, a) => { const f = Math.max(0, Math.min(arr.length - 1.001, (a - A0) / STEP)), i = Math.floor(f); return arr[i] + (arr[i + 1] - arr[i]) * (f - i); };
/** תנודת הלחץ של הנקישה (בין 1 ל־־1), בזווית נתונה */
export const ring = (c, a) => (c.knock && a >= c.knockAt ? Math.exp(-(a - c.knockAt) / TAU) * Math.cos(2 * Math.PI * (a - c.knockAt) / PERIOD) : 0);
export const pressure = (c, a) => at(c.p, a) + c.amp * ring(c, a);
export const burned = (c, a) => at(c.x, a);
/** ההקדמה הגדולה ביותר, במעלות שלמות, שעוד אין בה נקישה */
export const limit = (on, from = 5, to = 40) => { let best = from; for (let d = from; d <= to; d++) { if (simulate(d, on).knock) break; best = d; } return best; };

/** בקרת הנקישות בצילינדר אחד: מאחרים RETARD בכל נקישה, ואז מקדימים בצעדים קטנים. המספרים לדוגמה */
export const LOOP = { limit: 21.7, start: 21, retard: 3, step: 0.5, every: 3, n: 64 };
export function controlLoop(o = LOOP) {
  const out = []; let a = o.start, since = 0;
  for (let i = 0; i < o.n; i++) {
    const knock = a > o.limit;
    out.push({ adv: a, knock });
    since++;
    if (knock) { a -= o.retard; since = 0; } else if (since >= o.every) { a += o.step; since = 0; }
  }
  return out;
}
