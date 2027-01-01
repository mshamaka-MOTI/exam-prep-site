// שקע האבחון בתקן SAE J1962 (16 פינים): תפקיד כל פין, מדידות בסיסיות ופענוח קוד תקלה (מעבדת obd-dlc, 737913/networks, מיקוד ש15).
// מבט על השקע שברכב, מהצד שאליו מכניסים את התקע של הסורק: פינים 1–8 בשורה העליונה (משמאל לימין), 9–16 בתחתונה.
import { fuse, battery, resistor, ground } from './symbols.ts';

export type Group = 'power' | 'ground' | 'can' | 'kline' | 'j1850' | 'oem';
export type Pin = { n: number; name: string; short: string; group: Group; role: string };
export const GROUPS: Record<Group, { name: string; fill: string; ink: string }> = {
  power: { name: 'מתח מצבר', fill: '#c62828', ink: '#fff' },
  ground: { name: 'הארקה', fill: '#0f172a', ink: '#fff' },
  can: { name: 'CAN (ISO 15765-4)', fill: '#6d28d9', ink: '#fff' },
  kline: { name: 'קו K ו־L (ISO 9141-2, KWP2000)', fill: '#b45309', ink: '#fff' },
  j1850: { name: 'SAE J1850 (רכבים אמריקאיים ישנים)', fill: '#0e7490', ink: '#fff' },
  oem: { name: 'לשימוש היצרן', fill: '#e2e8f0', ink: '#0f172a' },
};
const OEM = 'פין <b>לשימוש היצרן</b>: התקן לא קובע מה יש בו. יצרנים משתמשים בו למשל לקו CAN נוסף (במהירות בינונית), ל־+הצתה או לתכנות. בסורק גנרי (OBD) לא משתמשים בו.';
export const PINS: Pin[] = [
  { n: 1, name: 'לשימוש היצרן', short: '', group: 'oem', role: OEM },
  { n: 2, name: 'J1850 Bus+', short: 'J1850', group: 'j1850', role: 'קו התקשורת החיובי של <b>SAE J1850</b> (בשיטות PWM ו־VPW). היה ברכבים אמריקאיים (פורד, GM) עד שה־CAN נעשה חובה ב־2008.' },
  { n: 3, name: 'לשימוש היצרן', short: '', group: 'oem', role: OEM },
  { n: 4, name: 'הארקת שלדה', short: 'הארקת שלדה', group: 'ground', role: '<b>הארקת שלדה</b> (Chassis ground): מחוברת לגוף הרכב. דרכה עובר זרם ההזנה של הסורק.' },
  { n: 5, name: 'הארקת אות', short: 'הארקת אות', group: 'ground', role: '<b>הארקת אות</b> (Signal ground): הארקה "נקייה" שמחוברת למחשבים, וממנה מודדים את מתחי התקשורת. אם היא חסרה, הסורק עלול לא לתקשר.' },
  { n: 6, name: 'CAN High', short: 'CAN‑H', group: 'can', role: '<b>CAN High</b>: הקו העליון של רשת CAN. במנוחה (ביט 1, רצסיבי) כ־2.5 V, ובביט 0 (דומיננטי) כ־3.5 V. מודד רגיל מראה ממוצע של כ־2.6–2.7 V.' },
  { n: 7, name: 'קו K', short: 'K', group: 'kline', role: '<b>קו K</b> (K-line): תקשורת סדרתית ישנה בחוט אחד, בתקן ISO 9141-2 או KWP2000 (ISO 14230). ברכבים מ־2008 ואילך התקשורת לפי התקן היא ב־CAN.' },
  { n: 8, name: 'לשימוש היצרן', short: '', group: 'oem', role: OEM },
  { n: 9, name: 'לשימוש היצרן', short: '', group: 'oem', role: OEM },
  { n: 10, name: 'J1850 Bus−', short: 'J1850', group: 'j1850', role: 'הקו השלילי של <b>SAE J1850</b>, רק בשיטת PWM (פורד). ברכבים חדשים לא בשימוש.' },
  { n: 11, name: 'לשימוש היצרן', short: '', group: 'oem', role: OEM },
  { n: 12, name: 'לשימוש היצרן', short: '', group: 'oem', role: OEM },
  { n: 13, name: 'לשימוש היצרן', short: '', group: 'oem', role: OEM },
  { n: 14, name: 'CAN Low', short: 'CAN‑L', group: 'can', role: '<b>CAN Low</b>: הקו התחתון של רשת CAN, שזור עם CAN High. במנוחה כ־2.5 V, ובביט 0 כ־1.5 V. מודד רגיל מראה כ־2.3–2.4 V. בין 6 ל־14 (מצבר מנותק) צריך להיות כ־60 Ω.' },
  { n: 15, name: 'קו L', short: 'L', group: 'kline', role: '<b>קו L</b> (L-line): קו עזר של ISO 9141-2 להתחלת התקשורת. ברוב הרכבים לא מחובר.' },
  { n: 16, name: '+12 V מהמצבר', short: '+12V', group: 'power', role: '<b>+12 V מהמצבר</b>, קבוע (גם כשההצתה כבויה), דרך נתיך. ממנו הסורק מקבל מתח. אם אין כאן מתח, הסורק לא נדלק: בודקים את הנתיך (לעיתים קרובות הוא משותף עם שקע המצית).' },
];

// ---- מדידות ----
export type Check = 'bat' | 'gnd' | 'term' | 'canh' | 'canl';
export type Fault = 'none' | 'fuse' | 'term1' | 'short';
export const CHECKS: Record<Check, { a: number; b: number; title: string; mode: 'V' | 'Ω'; cond: string }> = {
  bat: { a: 16, b: 4, title: 'מתח ההזנה: 16 מול 4', mode: 'V', cond: 'מצבר מחובר, הצתה כבויה' },
  gnd: { a: 16, b: 5, title: 'הארקת האות: 16 מול 5', mode: 'V', cond: 'מצבר מחובר, הצתה כבויה' },
  term: { a: 6, b: 14, title: 'נגדי הסיום: 6 מול 14', mode: 'Ω', cond: 'מצבר מנותק' },
  canh: { a: 6, b: 5, title: 'CAN High: 6 מול 5', mode: 'V', cond: 'הצתה פועלת, הרשת עובדת' },
  canl: { a: 14, b: 5, title: 'CAN Low: 14 מול 5', mode: 'V', cond: 'הצתה פועלת, הרשת עובדת' },
};
export const FAULTS: Record<Fault, string> = {
  none: 'בלי תקלה',
  fuse: 'נתיך השקע שרוף',
  term1: 'נגד סיום אחד חסר',
  short: 'קצר בין CAN‑H ל־CAN‑L',
};
/** מה המודד מראה, והאם זה תקין */
export function reading(c: Check, f: Fault): { v: string; ok: boolean; why: string } {
  if (c === 'bat' || c === 'gnd') {
    if (f === 'fuse') return { v: '0.0 V', ok: false, why: 'אין מתח בפין 16: הנתיך של השקע שרוף (או חוט קרוע). הסורק לא יידלק.' };
    return { v: '12.6 V', ok: true, why: c === 'bat' ? 'תקין: מתח מלא של המצבר בפין 16, והארקת השלדה בפין 4 טובה.' : 'תקין: גם מול הארקת האות (פין 5) מקבלים את מתח המצבר. אם כאן היה פחות מאשר מול פין 4, הארקת האות פגומה.' };
  }
  if (c === 'term') {
    if (f === 'term1') return { v: '120 Ω', ok: false, why: '120 Ω: רק נגד סיום אחד מחובר. הנגד השני חסר, או שהחוט אליו קרוע (למשל מחבר של יחידה שבקצה הרשת).' };
    if (f === 'short') return { v: '0.3 Ω', ok: false, why: 'כמעט 0 Ω: קצר בין CAN‑H ל־CAN‑L. ההפרש ביניהם תמיד אפס, ואף יחידה לא יכולה לשדר.' };
    return { v: '60 Ω', ok: true, why: 'תקין: שני נגדי סיום של 120 Ω, אחד בכל קצה של הרשת, מחוברים במקביל: 120 / 2 = 60 Ω. מודדים רק כשהמצבר מנותק.' };
  }
  if (f === 'short') return { v: '2.5 V', ok: false, why: 'שני הקווים "תקועים" על כ־2.5 V: יש ביניהם קצר, אין הפרש מתח, והרשת לא מעבירה מידע.' };
  if (c === 'canh') return { v: '2.6 V', ok: true, why: 'תקין: CAN‑H קופץ בין 2.5 V (ביט 1) ל־3.5 V (ביט 0), והמודד מראה ממוצע מעט מעל 2.5 V. סכום CAN‑H ו־CAN‑L בערך 5 V.' };
  return { v: '2.4 V', ok: true, why: 'תקין: CAN‑L קופץ בין 2.5 V (ביט 1) ל־1.5 V (ביט 0), והמודד מראה ממוצע מעט מתחת ל־2.5 V. סכום CAN‑H ו־CAN‑L בערך 5 V.' };
}

// ---- פענוח קוד תקלה (DTC) ----
export const DTC_LETTER: Record<string, string> = {
  P: '<b>P</b> (Powertrain): מנוע ותיבת הילוכים',
  C: '<b>C</b> (Chassis): שלדה, למשל ABS, היגוי ומתלים',
  B: '<b>B</b> (Body): מרכב, למשל כריות אוויר, מיזוג ונוחות',
  U: '<b>U</b> (Network): תקשורת בין יחידות הבקרה',
};
const P_SUB: Record<string, string> = {
  '0': 'מדידת דלק ואוויר, ובקרת פליטה נוספת', '1': 'מדידת דלק ואוויר', '2': 'מדידת דלק ואוויר (מעגל המזרקים)',
  '3': 'מערכת ההצתה או החטאות הצתה', '4': 'בקרת פליטה נוספת (ממיר קטליטי, EGR, אדי דלק)', '5': 'מהירות הרכב ובקרת הסרק',
  '6': 'המחשב ומעגלי היציאה שלו', '7': 'תיבת הילוכים', '8': 'תיבת הילוכים', '9': 'תיבת הילוכים',
  A: 'הנעה היברידית', B: 'הנעה היברידית', C: 'הנעה היברידית',
};
export const DTC_EXAMPLES: Record<string, string> = {
  P0301: 'החטאת הצתה בצילינדר 1',
  P0420: 'נצילות הממיר הקטליטי נמוכה מהסף (גדה 1)',
  P0171: 'התערובת רזה מדי (גדה 1)',
  C0035: 'מעגל חיישן מהירות הגלגל הקדמי השמאלי',
  B0001: 'בקרת הפעלת כרית האוויר הקדמית של הנהג (שלב 1)',
  U0100: 'אבד הקשר עם מחשב המנוע',
};
export function decode(raw: string) {
  const c = raw.trim().toUpperCase();
  if (!/^[PCBU][0-3][0-9A-F]{3}$/.test(c)) return null;
  const d2 = c[1];
  const gen = d2 === '0' ? '<b>0</b>: קוד <b>גנרי</b>, אחיד לכל היצרנים (לפי התקן)'
    : d2 === '1' ? '<b>1</b>: קוד של <b>היצרן</b>: המשמעות בספר השירות שלו'
    : d2 === '2' ? '<b>2</b>: קוד גנרי (הרחבה של התקן)'
    : '<b>3</b>: חלק מהקודים של היצרן וחלק גנריים';
  const sub = c[0] === 'P' ? `<b>${c[2]}</b>: ${P_SUB[c[2]] ?? 'לפי טבלת התקן'}` : `<b>${c[2]}</b>: תת־מערכת לפי טבלת התקן`;
  return { code: c, parts: [DTC_LETTER[c[0]], gen, sub, `<b>${c.slice(3)}</b>: התקלה המסוימת`], meaning: DTC_EXAMPLES[c] ?? '' };
}

// ---- ציור ----
// שימו לב: טקסט עברי מקבל direction: rtl. מספרים ושמות באנגלית במחלקה od-ltr.
export const W = 420, H = 250;
const f1 = (n: number) => n.toFixed(1);
export const pinXY = (n: number) => {
  const k = (n - 1) % 8, row = n <= 8 ? 0 : 1;
  return { x: 56 + k * 44, y: row === 0 ? 108 : 160 };
};
const SW = 28, SH = 36; // גודל החריץ

export function draw(sel: number, probes: [number, number] | null) {
  const o: string[] = [];
  o.push(`<rect x="0" y="0" width="${W}" height="${H}" class="od-bg"/>`);
  // גוף השקע: טרפז, הצלע הרחבה למעלה
  o.push(`<path d="M22 72 Q14 72 15 80 L36 190 Q38 198 46 198 L374 198 Q382 198 384 190 L405 80 Q406 72 398 72 Z" class="od-body"/>`);
  o.push(`<path d="M34 82 L52 186 L368 186 L386 82 Z" class="od-face"/>`);
  for (const p of PINS) {
    const { x, y } = pinXY(p.n), g = GROUPS[p.group], on = p.n === sel;
    const lab = `פין ${p.n}: ${p.name}`;
    o.push(`<g class="od-pin${on ? ' on' : ''}" data-pin="${p.n}" role="button" tabindex="0" aria-pressed="${on}" aria-label="${lab}">`);
    o.push(`<rect x="${f1(x - SW / 2 - 4)}" y="${f1(y - SH / 2 - 4)}" width="${SW + 8}" height="${SH + 8}" rx="7" class="od-hit"/>`);
    o.push(`<rect x="${f1(x - SW / 2)}" y="${f1(y - SH / 2)}" width="${SW}" height="${SH}" rx="5" fill="${g.fill}" class="od-slot"/>`);
    o.push(`<text x="${f1(x)}" y="${f1(y + 6)}" class="od-num${p.group === 'oem' ? '' : ' on-dark'}" fill="${g.ink}" text-anchor="middle">${p.n}</text>`);
    o.push(`</g>`);
  }
  // שמות הפינים החשובים: למעלה ולמטה, בשתי שורות כדי שלא ייגעו זה בזה
  const tag = (n: number, up: boolean, lvl: number) => {
    const p = PINS[n - 1], { x, y } = pinXY(n), ty = up ? (lvl ? 30 : 54) : (lvl ? 242 : 220);
    const y0 = up ? y - SH / 2 - 2 : y + SH / 2 + 2, y1 = up ? ty + 5 : ty - 15;
    return `<line x1="${x}" y1="${f1(y0)}" x2="${x}" y2="${f1(y1)}" class="od-lead"/><text x="${p.n === 4 ? x - 9 : x}" y="${ty}" class="od-tag${/[A-Z+]/.test(p.short) ? ' od-ltr' : ''}" fill="${p.group === 'oem' ? '#334155' : GROUPS[p.group].fill}" text-anchor="middle">${p.short}</text>`;
  };
  o.push(tag(2, true, 0), tag(4, true, 0), tag(5, true, 1), tag(6, true, 0), tag(7, true, 1));
  o.push(tag(10, false, 0), tag(14, false, 0), tag(15, false, 1), tag(16, false, 0));
  // חודי המודד
  if (probes) {
    const [a, b] = probes;
    for (const [n, cls, t] of [[a, 'od-pr-r', '+'], [b, 'od-pr-b', '−']] as const) {
      const { x, y } = pinXY(n);
      o.push(`<rect x="${f1(x - SW / 2 - 5)}" y="${f1(y - SH / 2 - 5)}" width="${SW + 10}" height="${SH + 10}" rx="8" class="${cls}"/>`);
      o.push(`<circle cx="${f1(x + SW / 2 + 3)}" cy="${f1(y - SH / 2 - 3)}" r="9" class="${cls}-c"/><text x="${f1(x + SW / 2 + 3)}" y="${f1(y - SH / 2 + 2)}" class="od-pr-t on-dark" text-anchor="middle">${t}</text>`);
    }
  }
  return o.join('');
}

// ---- מה מחובר מאחורי הפין ----
// תרשים קטן שמתחלף לפי הפין: הזנה דרך נתיך (16, 4), הארקת אות (5), רשת CAN עם שני נגדי סיום (6, 14),
// קו K/L (7, 15), J1850 (2, 10), ופין של היצרן. התקלות שבוחרים ב"מדידה" מצוירות גם כאן.
export const BW = 420, BH = 190;
const pinBox = (n: number, x: number, y: number, sel: number) => {
  const g = GROUPS[PINS[n - 1].group];
  return (n === sel ? `<rect x="${x - 19}" y="${y - 19}" width="38" height="38" rx="8" class="ob-on"/>` : '') +
    `<rect x="${x - 14}" y="${y - 14}" width="28" height="28" rx="5" fill="${g.fill}" class="ob-pin"/><text x="${x}" y="${y + 6}" class="od-num${PINS[n - 1].group === 'oem' ? '' : ' on-dark'}" fill="${g.ink}" text-anchor="middle">${n}</text>`;
};
const wire = (d: string, cls = '') => `<path d="${d}" class="ob-w ${cls}"/>`;
const txt = (x: number, y: number, t: string, a = 'middle', cls = '') => `<text x="${x}" y="${y}" text-anchor="${a}" class="ob-t ${cls}">${t}</text>`;
const box = (x: number, y: number, w: number, h: number, t: string, cls = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" class="ob-box ${cls}"/>` + txt(x + w / 2, y + h / 2 + 5.5, t, 'middle', 'ob-b');
const dot = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="3.6" class="ob-dot"/>`;
const arrow = (x: number, y: number, dir: 1 | -1, cls = '') => `<path d="M${x - 5 * dir} ${y - 6}L${x + 5 * dir} ${y}L${x - 5 * dir} ${y + 6}Z" class="ob-ar ${cls}"/>`;
const cross = (x: number, y: number) => `<path d="M${x - 7} ${y - 7}L${x + 7} ${y + 7}M${x + 7} ${y - 7}L${x - 7} ${y + 7}" class="ob-x"/>`;

export function behind(sel: number, fault: Fault = 'none', meter = ''): { svg: string; text: string } {
  const g = PINS[sel - 1].group;
  const scan = box(8, 30, 66, 130, 'סורק');
  if (sel === 16 || sel === 4) {
    const off = fault === 'fuse', on = (n: number) => (sel === n ? ' ob-sel' : '');
    return {
      svg: scan + wire('M74 58H190', (off ? 'ob-dead' : 'ob-pos') + on(16)) + wire('M226 58H322V82', 'ob-pos' + on(16)) + wire('M74 124H168V140', 'ob-gnd' + on(4)) + wire('M322 106V140', 'ob-gnd') +
        `<g class="ob-sy">${fuse(208, 58)}${battery(322, 94, { v: true })}${ground(168, 138)}${ground(322, 138)}</g>` +
        (off ? cross(208, 58) : arrow(156, 58, -1, 'ob-ar-p') + arrow(268, 58, -1, 'ob-ar-p') + arrow(138, 124, 1) + `<path d="M190 147H292" class="ob-ret"/>` + arrow(296, 147, 1)) +
        txt(208, 42, off ? 'נתיך שרוף' : 'נתיך', 'middle', off ? 'ob-bad' : '') + txt(150, 42, off ? '0 V' : '+12 V', 'middle', 'od-ltr' + (off ? ' ob-bad' : '')) +
        txt(304, 88, '+', 'middle', 'od-ltr ob-b') + txt(304, 112, '−', 'middle', 'od-ltr ob-b') + txt(346, 100, 'מצבר', 'end', 'ob-b') + txt(245, 172, 'גוף הרכב') +
        pinBox(16, 104, 58, sel) + pinBox(4, 104, 124, sel),
      text: off ? 'הנתיך שרוף: המעגל פתוח, אין מתח בפין 16, והסורק לא נדלק.'
        : sel === 16 ? 'מהפלוס של המצבר, דרך נתיך, אל פין 16 ואל הסורק. הזרם חוזר מפין 4 דרך גוף הרכב אל המינוס.'
        : 'הזרם שהזין את הסורק חוזר מפין 4 אל גוף הרכב, ודרכו אל המינוס של המצבר.',
    };
  }
  if (g === 'can') {
    const bad1 = fault === 'term1', short = fault === 'short', y = 56, a = 7;
    const pair = (s: 1 | -1) => {
      let d = `M26 ${y + s * 20}H46V${y + s * a}H112`;
      const tw = (x0: number) => { for (let i = 0; i < 4; i++) { const x = x0 + i * 15, e = i % 2 ? s : -s; d += `C${x + 7} ${y - e * a} ${x + 8} ${y + e * a} ${x + 15} ${y + e * a}`; } };
      tw(112); d += 'H248'; tw(248);
      return d + `H374V${y + s * 20}H394`;
    };
    const tap = (x: number, s: 1 | -1, y1: number, cls: string) => wire(`M${x} ${y + s * a}V${y1}`, cls) + dot(x, y + s * a);
    return {
      svg: wire(pair(1), 'ob-l') + wire(pair(-1), 'ob-h') + `<g class="ob-sy">${resistor(26, y, { v: true })}${bad1 ? '' : resistor(394, y, { v: true })}</g>` +
        (bad1 ? `<rect x="388" y="${y - 13}" width="11" height="26" rx="1" class="ob-miss"/>` + cross(394, y) : '') +
        txt(8, y - 30, '120 Ω', 'start', 'od-ltr') + (bad1 ? txt(412, y - 30, 'חסר', 'start', 'ob-bad') : txt(412, y - 30, '120 Ω', 'end', 'od-ltr')) +
        txt(142, y - 15, 'CAN‑H', 'middle', 'od-ltr ob-ht') + txt(142, y + 27, 'CAN‑L', 'middle', 'od-ltr ob-lt') +
        box(50, 104, 66, 32, 'מחשב') + box(304, 104, 66, 32, 'מחשב') +
        tap(70, -1, 104, 'ob-h') + tap(96, 1, 104, 'ob-l') + tap(324, -1, 104, 'ob-h') + tap(350, 1, 104, 'ob-l') +
        tap(190, -1, 110, 'ob-h' + (sel === 6 ? ' ob-sel' : '')) + tap(230, 1, 110, 'ob-l' + (sel === 14 ? ' ob-sel' : '')) +
        (short ? `<path d="M210 ${y - a}V${y + a}" class="ob-short"/>` + txt(210, y - 15, 'קצר', 'middle', 'ob-bad') : '') +
        (meter ? `<path d="M190 120H152V164H176M230 120H268V164H244" class="ob-lead"/><rect x="176" y="150" width="68" height="28" rx="5" class="ob-lcd"/><text x="210" y="170" text-anchor="middle" class="ob-t od-ltr ob-lcdt on-dark">${meter}</text>` + txt(276, 170, 'מד התנגדות', 'end') : txt(210, 164, 'שקע האבחון')) + pinBox(6, 190, 120, sel) + pinBox(14, 230, 120, sel),
      text: short ? 'שני החוטים נוגעים זה בזה: כמעט 0 Ω בין 6 ל־14, ואין הפרש מתח שיעביר מידע.'
        : bad1 ? 'נשאר נגד אחד בין שני החוטים, ולכן בין 6 ל־14 מודדים 120 Ω במקום 60 Ω.'
        : 'שני הנגדים מחברים בין אותם שני חוטים, כלומר במקביל: 120 / 2 = 60 Ω בין 6 ל־14, כשהמצבר מנותק.',
    };
  }
  if (g === 'oem') return {
    svg: scan + wire('M74 95H250', 'ob-dash') + box(250, 62, 150, 66, 'לפי היצרן', 'ob-dbox') + txt(180, 82, '?', 'middle', 'ob-b') + pinBox(sel, 104, 95, sel),
    text: `התקן לא קובע מה מחובר לפין ${sel}. בודקים בתרשים החשמל של הרכב.`,
  };
  // פינים של תקשורת ושל הארקת האות: מהסורק אל המחשב, עם הארקת אות משותפת
  const ecu = box(322, 30, 78, 104, 'מחשב') + `<g class="ob-sy">${ground(361, 138)}</g>` + wire('M361 134V140', 'ob-gnd');
  const sig = wire('M74 122H322', 'ob-gnd' + (sel === 5 ? ' ob-sel' : ''));
  const row = (n: number, y: number, t: string, cls: string, dash = false) => wire(`M74 ${y}H322`, `${cls}${dash ? ' ob-dash' : ''}${n === sel ? ' ob-sel' : ''}`) + txt(216, y - 8, t, 'middle', n === sel ? 'ob-b' : '') + pinBox(n, 104, y, sel);
  if (sel === 5) return {
    svg: scan + ecu + sig + wire('M74 52H322', 'ob-h') + txt(216, 44, 'קו תקשורת (למשל CAN‑H)') + `<path d="M216 60V114" class="ob-meas"/><path d="M211 67L216 58L221 67M211 107L216 116L221 107" class="ob-meas ob-nd"/>` + txt(230, 91, 'מתח האות', 'end') + txt(216, 141, 'הארקת אות', 'middle', 'ob-b') + pinBox(6, 104, 52, sel) + pinBox(5, 104, 122, sel),
    text: 'פין 5 מחובר להארקה של המחשבים. ממנו הסורק מודד את המתח בקווי התקשורת.',
  };
  const k = g === 'kline', a = k ? 7 : 2, b = k ? 15 : 10;
  return {
    svg: scan + ecu + sig + row(a, 40, k ? 'קו K' : '\u2066J1850 Bus+\u2069', k ? 'ob-k' : 'ob-j') + row(b, 81, k ? 'קו L, רק להתחלה' : '\u2066Bus−\u2069, רק ב־\u2066PWM\u2069', k ? 'ob-k' : 'ob-j', true) + pinBox(5, 104, 122, sel) +
      arrow(300, 40, 1, k ? 'ob-ar-k' : 'ob-ar-j') + arrow(146, 40, -1, k ? 'ob-ar-k' : 'ob-ar-j') + txt(216, 141, 'הארקת אות'),
    text: k ? (sel === 7 ? 'חוט אחד בין הסורק למחשב, והמידע עובר בו בשני הכיוונים. המתח בו נמדד מול הארקת האות.' : 'קו L עוזר רק להתחיל את התקשורת. אחר כך המידע עובר בקו K. ברוב הרכבים קו L לא מחובר (לכן הוא מקווקו).')
      : sel === 2 ? 'בשיטת VPW המידע עובר רק בפין 2, מול הארקת האות. בשיטת PWM (פורד) משתמשים גם בפין 10.' : 'פין 10 מחובר רק בשיטת PWM (פורד): שם המידע הוא ההפרש בין פין 2 לפין 10. ב־VPW הוא לא מחובר.',
  };
}
