// ציור הקפיץ והבולם במעבדת המתלים. פונקציות טהורות: אותו קוד מצייר בשרת את מצב ההתחלה ובדפדפן את התנועה.
export { DEF } from './suspension.ts';
const f = (n: number) => n.toFixed(1);
/** רוחב המרכב לפי העומס על הגלגל (250–500 ק"ג) */
export const WB = (m: number) => Math.round(108 + (m - 350) * 0.11);

/** קפיץ סליל בין top ל־bot: החלק הקדמי של כל ליפוף בהיר ועבה, והאחורי כהה. עובי החוט לפי הקשיחות k */
export function spring(cx: number, top: number, bot: number, k: number): string {
  const n = 5, w = 13, sw = 2.8 + ((k - 15000) / 30000) * 3.4, y0 = top + 4, p = (bot - 4 - y0) / (n + 0.5);
  let back = '', front = '';
  for (let i = 0; i <= n; i++) {
    const y = y0 + i * p;
    front += `M${f(cx - w)} ${f(y)}L${f(cx + w)} ${f(y + p / 2)}`;
    if (i < n) back += `M${f(cx + w)} ${f(y + p / 2)}L${f(cx - w)} ${f(y + p)}`;
  }
  const seat = (y: number) => `<path d="M${cx - 17} ${f(y)}H${cx + 17}" class="sus-seat"/>`;
  return `<path d="${back}" class="sus-sp-b" stroke-width="${f(sw * 0.8)}"/><path d="${front}" class="sus-sp" stroke-width="${f(sw + 2)}"/><path d="${front}" class="sus-sp-f" stroke-width="${f(sw)}"/>` + seat(top + 2) + seat(bot - 2);
}

/** בולם: מוט הבוכנה מחובר למרכב, והצילינדר מחובר לגלגל. ריסון c גדול: שמן כהה ופתחים צרים בבוכנה */
export function damper(cx: number, top: number, bot: number, c: number): string {
  const L = 40, w = 11, yc = bot - 8 - L; // הצילינדר באורך קבוע, והמוט נכנס אליו ויוצא ממנו
  const yp = Math.max(yc + 6, Math.min(yc + L - 6, yc + L / 2 - (bot - top - 82) * 0.38)); // הבוכנה יורדת בכיווץ ועולה במתיחה (מהלך מוקטן, כדי שתישאר בצילינדר)
  const k = Math.max(0, Math.min(1, (c - 300) / 4200)), hole = 4.4 - 3.2 * k;
  return `<rect x="${cx - w}" y="${f(yc)}" width="${2 * w}" height="${L}" rx="2" class="sus-cyl"/><rect x="${cx - w + 1.5}" y="${f(yc + 1.5)}" width="${2 * w - 3}" height="${L - 3}" class="sus-oil" fill-opacity="${(0.15 + 0.75 * k).toFixed(2)}"/>` +
    `<path d="M${cx} ${f(top + 4)}V${f(yp)}" class="sus-rod2"/>` +
    `<rect x="${cx - w + 1.5}" y="${f(yp - 3)}" width="${2 * w - 3}" height="6" class="sus-pis"/>` +
    [-5, 5].map((d) => `<rect x="${f(cx + d - hole / 2)}" y="${f(yp - 3.5)}" width="${f(hole)}" height="7" fill="#fff"/>`).join('') +
    `<path d="M${cx - w} ${f(yc)}H${cx + w}" class="sus-seat"/><circle cx="${cx}" cy="${f(top + 2)}" r="4" class="sus-eye"/><circle cx="${cx}" cy="${f(bot - 4)}" r="4" class="sus-eye"/>`;
}
