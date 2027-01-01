// שקע האבחון בתקן SAE J1962 (16 פינים): תפקיד כל פין, מדידות בסיסיות ופענוח קוד תקלה (מעבדת obd-dlc, 737913/networks, מיקוד ש15).
// מבט על השקע שברכב, מהצד שאליו מכניסים את התקע של הסורק: פינים 1–8 בשורה העליונה (משמאל לימין), 9–16 בתחתונה.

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
