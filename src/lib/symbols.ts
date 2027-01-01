// סמלי חשמל אחידים לכל האנימציות (IEC 60617). כל פונקציה מחזירה מחרוזת SVG, גם לציור בבנייה (set:html) וגם בדפדפן.
// נקודת הייחוס היא מרכז הסמל, והחיבורים יוצאים משני הקצוות לאורך הציר. v=true: סמל עומד (זרם מלמעלה למטה).
// הצבעים: currentColor לקווים (אפשר לצבוע דרך class), ו־fill לגוף. מספרי ההדקים נכתבים בנפרד, לפי DIN 72552.
type O = { v?: boolean; cls?: string; fill?: string; sw?: number };
const g = (x: number, y: number, o: O, body: string) =>
  `<g transform="translate(${x} ${y})${o.v ? ' rotate(90)' : ''}" class="sy ${o.cls ?? ''}" fill="none" stroke="currentColor" stroke-width="${o.sw ?? 2}" stroke-linecap="round" stroke-linejoin="round">${body}</g>`;

/** נתיך: מלבן שהמוליך עובר לאורכו. קצוות: ±18 */
export const fuse = (x: number, y: number, o: O = {}) => g(x, y, o, `<rect x="-12" y="-5" width="24" height="10" rx="1" fill="${o.fill ?? '#fff'}"/><path d="M-18 0H18"/>`);
/** נגד: מלבן חלק. קצוות: ±20 */
export const resistor = (x: number, y: number, o: O = {}) => g(x, y, o, `<path d="M-20 0H-13M13 0H20"/><rect x="-13" y="-5.5" width="26" height="11" rx="1" fill="${o.fill ?? '#fff'}"/>`);
/** סליל ממסר: מלבן שהחיבורים נכנסים אליו בצלעות הארוכות. קצוות: ±14 (לאורך הציר) */
export const coil = (x: number, y: number, o: O = {}) => g(x, y, o, `<path d="M-14 0H-6M6 0H14"/><rect x="-6" y="-12" width="12" height="24" rx="1" fill="${o.fill ?? '#fff'}"/>`);
/** ליפוף (סליל עם שדה מגנטי): ארבע קשתות. קצוות: ±20 */
export const winding = (x: number, y: number, o: O = {}) => g(x, y, o, `<path d="M-20 0H-16a4 4 0 0 1 8 0a4 4 0 0 1 8 0a4 4 0 0 1 8 0a4 4 0 0 1 8 0H20"/>`);
/** מצבר או תא: הקו הארוך הוא הפלוס, והוא בצד השלילי של הציר (x<0; כשהסמל עומד, למעלה). קצוות: ±12 */
export const battery = (x: number, y: number, o: O & { cells?: number } = {}) => {
  const n = o.cells ?? 2, w = (n * 2 - 1) * 4, a = -w / 2; let b = `<path d="M${Math.min(-12, a - 4)} 0H${a}M${-a} 0H${Math.max(12, 4 - a)}"/>`;
  for (let i = 0; i < n; i++) b += `<path d="M${a + i * 8} -11V11"/><path d="M${a + i * 8 + 4} -6V6" stroke-width="${(o.sw ?? 2) * 2}" stroke-linecap="butt"/>`;
  return g(x, y, o, b);
};
/** הארקה לשלדה: שלושה קווים. הנקודה (x,y) היא החיבור העליון */
export const ground = (x: number, y: number, o: O = {}) => g(x, y, { ...o, v: false }, `<path d="M0 0V6M-9 6H9M-6 10H6M-2.5 14H2.5"/>`);
/** נורה. קצוות: ±11 */
export const lamp = (x: number, y: number, o: O = {}) => g(x, y, o, `<circle r="11" fill="${o.fill ?? '#fff'}"/><path d="M-7.8 -7.8L7.8 7.8M7.8 -7.8L-7.8 7.8"/>`);
/** דיודה: הזרם עובר מ־x<0 (אנודה) ל־x>0 (קתודה). קצוות: ±14 */
export const diode = (x: number, y: number, o: O = {}) => g(x, y, o, `<path d="M-14 0H14M7 -7V7"/><path d="M-6 -7L7 0L-6 7Z" fill="${o.fill ?? 'currentColor'}"/>`);
/** קבל. קצוות: ±12 */
export const capacitor = (x: number, y: number, o: O = {}) => g(x, y, o, `<path d="M-12 0H-3M3 0H12M-3 -10V10M3 -10V10"/>`);
/** מגע: open=true פתוח. קצוות: ±16. הציר בצד שמאל */
export const contact = (x: number, y: number, o: O & { open?: boolean } = {}) => g(x, y, o, `<path d="M-16 0H-9M9 0H16"/><circle cx="-9" cy="0" r="1.8" fill="currentColor"/><circle cx="9" cy="0" r="1.8" fill="currentColor"/><path class="sy-arm" d="${o.open === false ? 'M-9 0L10 0' : 'M-9 0L8 -9'}"/>`);
/** IGBT עם דיודה מקבילה, עומד: קולט למעלה (0,-22), פולט למטה (0,22), שער משמאל (-24,0) */
export const igbt = (x: number, y: number, o: O = {}) => g(x, y, { ...o, v: false }, `<path d="M0 -22V-12L-9 -5M-9 5L0 12V22"/><path d="M-9 -11V11"/><path d="M-13 -9V9M-13 0H-24"/><path d="M-4.5 11.8L0 12L-1.9 7.8Z" fill="currentColor"/><path d="M0 -17H13V17H0"/><path d="M8 5L13 -4L18 5Z" fill="${o.fill ?? 'currentColor'}"/><path d="M8 -4H18"/>`);
/** עיגול עם אות: מנוע M, מד זרם A, מד מתח V. רדיוס r */
export const round = (x: number, y: number, letter: string, o: O & { r?: number } = {}) => { const r = o.r ?? 13; return `<g transform="translate(${x} ${y})" class="sy ${o.cls ?? ''}"><circle r="${r}" fill="${o.fill ?? '#fff'}" stroke="currentColor" stroke-width="${o.sw ?? 2}"/><text y="${(r * 0.38).toFixed(1)}" text-anchor="middle" font-size="${(r * 1.1).toFixed(1)}" font-weight="700" fill="currentColor" stroke="none">${letter}</text></g>`; };
