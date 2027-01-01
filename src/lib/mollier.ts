// דיאגרמת מולייר (לחץ–אנתלפיה) של מחזור הקירור במזגן (מעבדת mollier, 737003/air-conditioning, מיקוד ש7).
// המספור כמו בשיעור ובאיור mollier.svg: 1 ← 2 שיחון יתר, 2 ← 3 דחיסה, 3 ← 4 קירור ועיבוי, 4 ← 5 קירור יתר,
// 5 ← 6 הפלת לחץ, 6 ← 1 אידוי. נתוני רוויה מקורבים של R134a (אנתלפיה 200 kJ/kg לנוזל ב־0°C). הציור נבנה כאן.

export type Ml = {
  te: number; // טמפרטורת האידוי, °C (קובעת את הלחץ הנמוך)
  tc: number; // טמפרטורת העיבוי, °C (קובעת את הלחץ הגבוה)
  sh: number; // שיחון יתר, K
  sc: number; // קירור יתר, K
  t: number; // מיקום החלקיק הנע על המחזור, 0 עד 1
  sel: Part | ''; // הרכיב המודגש
};
export type Part = 'comp' | 'cond' | 'valve' | 'evap';
export const START: Ml = { te: 0, tc: 55, sh: 6, sc: 5, t: 0.08, sel: '' };

// T (°C), P (bar מוחלט), hf, hg (kJ/kg)
const SAT: [number, number, number, number][] = [
  [-30, 0.844, 160.9, 380.3], [-20, 1.327, 173.6, 386.6], [-10, 2.006, 186.7, 392.7], [0, 2.928, 200.0, 398.6],
  [10, 4.146, 213.6, 404.3], [20, 5.717, 227.5, 409.8], [30, 7.702, 241.7, 414.8], [40, 10.166, 256.4, 419.4],
  [50, 13.179, 271.6, 423.4], [60, 16.818, 287.5, 426.6], [70, 21.168, 304.3, 428.8], [80, 26.332, 322.4, 429.6],
  [90, 32.442, 342.9, 427.0], [96, 36.6, 360.0, 418.0], [101.06, 40.59, 389.6, 389.6],
];
function lerpSat(T: number, col: 1 | 2 | 3) {
  if (T <= SAT[0][0]) return SAT[0][col];
  for (let i = 1; i < SAT.length; i++) {
    if (T <= SAT[i][0]) {
      const [t0] = SAT[i - 1], [t1] = SAT[i], f = (T - t0) / (t1 - t0);
      if (col === 1) return Math.exp(Math.log(SAT[i - 1][1]) + f * (Math.log(SAT[i][1]) - Math.log(SAT[i - 1][1])));
      return SAT[i - 1][col] + f * (SAT[i][col] - SAT[i - 1][col]);
    }
  }
  return SAT[SAT.length - 1][col];
}
export const pSat = (T: number) => lerpSat(T, 1);
export const hf = (T: number) => lerpSat(T, 2);
export const hg = (T: number) => lerpSat(T, 3);
const CPV = 0.9, CPV_HI = 1.1, CPL = 1.45, ETA = 0.8; // חום סגולי של גז (לחץ נמוך / גבוה) ושל נוזל, נצילות המדחס

export type Pt = { n: number; h: number; p: number; T: number; where: string; phase: string };
/** שש הנקודות של המחזור */
export function cycle(s: Ml) {
  const pl = pSat(s.te), ph = pSat(s.tc);
  const h1 = hg(s.te), h2 = h1 + CPV * s.sh;
  const h3 = h2 + (0.6 * (s.tc - s.te)) / ETA; // דחיסה (קירוב לאיזנטרופית, חלקי הנצילות)
  const h4 = hf(s.tc), h5 = h4 - CPL * s.sc, h6 = h5;
  const T3 = s.tc + (h3 - hg(s.tc)) / CPV_HI;
  const x6 = (h6 - hf(s.te)) / (hg(s.te) - hf(s.te));
  const pts: Pt[] = [
    { n: 1, h: h1, p: pl, T: s.te, where: 'במאייד: הטיפה האחרונה התאדתה', phase: 'גז רווי (100% גז)' },
    { n: 2, h: h2, p: pl, T: s.te + s.sh, where: 'יציאת המאייד, כניסה למדחס', phase: s.sh > 0.5 ? 'גז (שיחון יתר)' : 'גז רווי: אין שיחון יתר!' },
    { n: 3, h: h3, p: ph, T: T3, where: 'יציאת המדחס, כניסה למעבה', phase: 'גז חם מאוד' },
    { n: 4, h: h4, p: ph, T: s.tc, where: 'במעבה: כל הגז התעבה', phase: 'נוזל רווי (100% נוזל)' },
    { n: 5, h: h5, p: ph, T: s.tc - s.sc, where: 'יציאת המעבה, כניסה לשסתום', phase: s.sc > 0.5 ? 'נוזל (קירור יתר)' : 'נוזל רווי: אין קירור יתר' },
    { n: 6, h: h6, p: pl, T: s.te, where: 'אחרי שסתום ההתפשטות, כניסה למאייד', phase: `תערובת: ${Math.round((1 - x6) * 100)}% נוזל, ${Math.round(x6 * 100)}% גז` },
  ];
  return { pts, pl, ph, q0: h2 - h6, w: h3 - h2, qc: h3 - h5, cop: (h2 - h6) / (h3 - h2), x6 };
}
export const gaugeBar = (p: number) => p - 1.013;
export const psi = (p: number) => (p - 1.013) * 14.504;

export const PARTS: Record<Part, { name: string; color: string; what: string }> = {
  comp: { name: 'מדחס', color: '#b45309', what: 'דוחס את הגז: הלחץ והטמפרטורה עולים מאוד (2 ← 3). המדחס יכול לדחוס רק גז, ולכן חשוב שיחון היתר בנקודה 2.' },
  cond: { name: 'מעבה', color: '#c62828', what: 'הגז החם מוסר חום לאוויר שבחוץ: קודם מתקרר עד קו הפעמון, אחר כך מתעבה לנוזל בטמפרטורה קבועה (עד נקודה 4), ובסוף מתקרר עוד (קירור יתר, 4 ← 5). הלחץ גבוה וכמעט קבוע.' },
  valve: { name: 'שסתום התפשטות', color: '#6d28d9', what: 'מפיל את הלחץ (5 ← 6) בלי להחליף חום: האנתלפיה לא משתנה, ולכן הקו אנכי. חלק מהנוזל מתאדה מיד, והקרר יוצא קר מאוד.' },
  evap: { name: 'מאייד', color: '#1d4ed8', what: 'הקרר לוקח חום מהאוויר שבתא הנוסעים ומתאדה בטמפרטורה קבועה (6 ← 1), ואז מתחמם עוד מעט (שיחון יתר, 1 ← 2). הלחץ נמוך וכמעט קבוע.' },
};

// ---- ציור ----
// שימו לב: טקסט עברי מקבל direction: rtl, ולכן text-anchor="start" הוא הקצה הימני. טקסט במחלקה ml-ltr הוא ltr.
export const W = 420, H = 340;
const X0 = 50, X1 = 410, Y0 = 296, Y1 = 24;
const HMIN = 150, HMAX = 470, PMIN = 1, PMAX = 40;
const f1 = (n: number) => n.toFixed(1);
export const sx = (h: number) => X0 + ((h - HMIN) / (HMAX - HMIN)) * (X1 - X0);
export const sy = (p: number) => Y0 - (Math.log(p / PMIN) / Math.log(PMAX / PMIN)) * (Y0 - Y1);

/** המסלול של החלקיק: רשימת קטעים עם הרכיב שלהם */
export function path(s: Ml) {
  const c = cycle(s), [p1, p2, p3, p4, p5, p6] = c.pts;
  const hgC = hg(s.tc);
  const seg = (part: Part, a: [number, number], b: [number, number], curve = false) => ({ part, a, b, curve });
  return [
    seg('comp', [p2.h, p2.p], [p3.h, p3.p], true),
    seg('cond', [p3.h, p3.p], [hgC, p3.p]),
    seg('cond', [hgC, p3.p], [p4.h, p4.p]),
    seg('cond', [p4.h, p4.p], [p5.h, p5.p]),
    seg('valve', [p5.h, p5.p], [p6.h, p6.p]),
    seg('evap', [p6.h, p6.p], [p1.h, p1.p]),
    seg('evap', [p1.h, p1.p], [p2.h, p2.p]),
  ];
}
// נקודה על קטע הדחיסה: עולה בעקומה קלה (בדיאגרמה אמיתית קו איזנטרופי)
const compAt = (a: [number, number], b: [number, number], f: number): [number, number] => {
  const h = a[0] + (b[0] - a[0]) * (f * f * 0.35 + f * 0.65);
  const p = Math.exp(Math.log(a[1]) + f * (Math.log(b[1]) - Math.log(a[1])));
  return [h, p];
};
/** מיקום ומצב החלקיק בזמן t (0 עד 1) לאורך המחזור, לפי האורך על המסך */
export function particle(s: Ml) {
  const segs = path(s);
  const len = segs.map((g) => Math.hypot(sx(g.b[0]) - sx(g.a[0]), sy(g.b[1]) - sy(g.a[1])) || 0.01);
  const tot = len.reduce((x, y) => x + y, 0);
  let d = (((s.t % 1) + 1) % 1) * tot, i = 0;
  while (i < segs.length - 1 && d > len[i]) { d -= len[i]; i++; }
  const g = segs[i], f = Math.min(1, d / len[i]);
  const [h, p] = g.curve ? compAt(g.a, g.b, f) : [g.a[0] + (g.b[0] - g.a[0]) * f, Math.exp(Math.log(g.a[1]) + f * (Math.log(g.b[1]) - Math.log(g.a[1])))];
  return { part: g.part, h, p, x: sx(h), y: sy(p), i, f };
}
/** מצב הצבירה בנקודה (h, p) */
export function phaseAt(h: number, p: number) {
  // הטמפרטורה שבה הלחץ הזה רווי
  let lo = -30, hi = 101;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (pSat(m) < p) lo = m; else hi = m; }
  const T = (lo + hi) / 2, a = hf(T), b = hg(T);
  if (h <= a + 0.2) return { k: 'liq', t: 'נוזל', x: 0, T };
  if (h >= b - 0.2) return { k: 'gas', t: 'גז', x: 1, T };
  const x = (h - a) / (b - a);
  return { k: 'mix', t: `תערובת: ${Math.round((1 - x) * 100)}% נוזל, ${Math.round(x * 100)}% גז`, x, T };
}

/** הטמפרטורה של הקרר בנקודה שעל המחזור (מקורב) */
export function tempAt(s: Ml, part: Part, h: number, p: number) {
  const c = cycle(s), ph = phaseAt(h, p);
  if (part === 'comp') { const [, p2, p3] = c.pts; return p2.T + (p3.T - p2.T) * Math.max(0, Math.min(1, (h - p2.h) / (p3.h - p2.h || 1))); }
  if (ph.k === 'mix') return ph.T;
  if (ph.k === 'gas') return part === 'cond' ? s.tc + (h - hg(s.tc)) / CPV_HI : s.te + Math.max(0, h - hg(s.te)) / CPV;
  return part === 'valve' ? s.tc - s.sc : s.tc - Math.max(0, hf(s.tc) - h) / CPL;
}

// מספר נקודה בעיגול: אותו סימון בדיאגרמה ובמעגל
const badge = (x: number, y: number, n: number) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="10" class="ml-pt"/><text x="${f1(x)}" y="${f1(y + 5)}" class="ml-n" text-anchor="middle">${n}</text>`;

export function draw(s: Ml) {
  const o: string[] = [];
  const c = cycle(s);
  o.push(`<rect x="0" y="0" width="${W}" height="${H}" class="ml-bg"/>`);
  // רשת וצירים
  for (const p of [1, 2, 5, 10, 20, 40]) {
    o.push(`<line x1="${X0}" y1="${f1(sy(p))}" x2="${X1}" y2="${f1(sy(p))}" class="ml-grid"/>`);
    o.push(`<text x="${X0 - 5}" y="${f1(sy(p) + 5)}" class="ml-tick" text-anchor="end">${p}</text>`);
  }
  for (let h = 200; h <= 450; h += 50) {
    o.push(`<line x1="${f1(sx(h))}" y1="${Y0}" x2="${f1(sx(h))}" y2="${Y1}" class="ml-grid"/>`);
    o.push(`<text x="${f1(sx(h))}" y="${Y0 + 18}" class="ml-tick" text-anchor="middle">${h}</text>`);
  }
  o.push(`<path d="M${X0} ${Y1 - 6}V${Y0}H${X1 + 6}" class="ml-axis"/>`);
  o.push(`<text x="6" y="${Y1 - 8}" class="ml-ax" text-anchor="end">לחץ P (bar מוחלט)</text>`);
  o.push(`<text x="${X1}" y="${H - 6}" class="ml-ax" text-anchor="start">אנתלפיה h (kJ/kg)</text>`);
  // פעמון הרוויה
  // הערכים מהטבלה, ועקומה חלקה שעוברת דרכם (Catmull-Rom), כדי שראש הפעמון לא ייראה שבור
  const tab: [number, number, number, number][] = [[-26, pSat(-26), hf(-26), hg(-26)], ...SAT.filter((r) => r[0] > -26)] as [number, number, number, number][];
  const dome = [...tab.map((r) => [sx(r[2]), sy(r[1])]), ...tab.slice(0, -1).reverse().map((r) => [sx(r[3]), sy(r[1])])];
  let dd = `M${f1(dome[0][0])} ${f1(dome[0][1])}`;
  for (let i = 0; i < dome.length - 1; i++) {
    const a = dome[i - 1] ?? dome[i], b = dome[i], e = dome[i + 1], g = dome[i + 2] ?? e;
    dd += `C${f1(b[0] + (e[0] - a[0]) / 6)} ${f1(b[1] + (e[1] - a[1]) / 6)} ${f1(e[0] - (g[0] - b[0]) / 6)} ${f1(e[1] - (g[1] - b[1]) / 6)} ${f1(e[0])} ${f1(e[1])}`;
  }
  o.push(`<path d="${dd}" class="ml-dome"/>`);
  o.push(`<text x="${f1(sx(176))}" y="${f1(sy(25))}" class="ml-reg" text-anchor="middle">נוזל</text>`);
  const midY = (sy(c.ph) + sy(c.pl)) / 2, tight = sy(c.pl) - sy(c.ph) < 90; // כשהקווים קרובים אין מקום לשורה שנייה
  o.push(`<text x="${f1(sx(324))}" y="${f1(midY - (tight ? 4 : 8))}" class="ml-reg" text-anchor="middle">תערובת</text>`);
  if (!tight) o.push(`<text x="${f1(sx(324))}" y="${f1(midY + 10)}" class="ml-reg" text-anchor="middle">נוזל + גז</text>`);
  o.push(`<text x="${f1(sx(448))}" y="${f1(sy(2.3))}" class="ml-reg" text-anchor="middle">גז</text>`);
  // המחזור: כל רכיב בצבע שלו
  const segs = path(s);
  const byPart: Record<Part, string> = { comp: '', cond: '', valve: '', evap: '' };
  for (const g of segs) {
    let d = '';
    if (g.curve) for (let k = 0; k <= 12; k++) { const [h, p] = compAt(g.a, g.b, k / 12); d += `${k ? 'L' : 'M'}${f1(sx(h))} ${f1(sy(p))}`; }
    else d = `M${f1(sx(g.a[0]))} ${f1(sy(g.a[1]))}L${f1(sx(g.b[0]))} ${f1(sy(g.b[1]))}`;
    byPart[g.part] += d;
  }
  (Object.keys(byPart) as Part[]).forEach((k) => {
    const on = s.sel === k, dim = s.sel && !on;
    o.push(`<path d="${byPart[k]}" class="ml-hit" data-part="${k}"/>`);
    o.push(`<path d="${byPart[k]}" class="ml-seg${on ? ' on' : ''}${dim ? ' dim' : ''}" stroke="${PARTS[k].color}" data-part="${k}"/>`);
  });
  // חיצים קטנים לכיוון הזרימה
  const [p1, p2, p3, p4, p5, p6] = c.pts;
  const arrow = (x: number, y: number, ang: number, col: string) => `<path d="M-6 -5L4 0L-6 5Z" fill="${col}" transform="translate(${f1(x)} ${f1(y)}) rotate(${ang})"/>`;
  o.push(arrow(sx((p3.h + p4.h) / 2), sy(p3.p), 180, PARTS.cond.color));
  o.push(arrow(sx((p6.h + p1.h) / 2), sy(p6.p), 0, PARTS.evap.color));
  o.push(arrow(sx(p5.h), (sy(p5.p) + sy(p6.p)) / 2, 90, PARTS.valve.color));
  const ca = compAt([p2.h, p2.p], [p3.h, p3.p], 0.72), cb = compAt([p2.h, p2.p], [p3.h, p3.p], 0.74);
  o.push(arrow(sx(ca[0]), sy(ca[1]), (Math.atan2(sy(cb[1]) - sy(ca[1]), sx(cb[0]) - sx(ca[0])) * 180) / Math.PI, PARTS.comp.color));
  // שמות הרכיבים ליד הקטעים
  const lab = (x: number, y: number, k: Part, anchor: string) => `<text x="${f1(x)}" y="${f1(y)}" class="ml-part${s.sel && s.sel !== k ? ' dim' : ''}" fill="${PARTS[k].color}" text-anchor="${anchor}">${PARTS[k].name}</text>`;
  o.push(lab((sx(p3.h) + sx(p5.h)) / 2, sy(p3.p) - 10, 'cond', 'middle'));
  o.push(lab((sx(p6.h) + sx(p2.h)) / 2, sy(p6.p) + 20, 'evap', 'middle'));
  o.push(lab(sx(p5.h) - 7, (sy(p5.p) + sy(p6.p)) / 2 - 5, 'valve', 'start').replace(PARTS.valve.name, 'שסתום'));
  o.push(`<text x="${f1(sx(p5.h) - 7)}" y="${f1((sy(p5.p) + sy(p6.p)) / 2 + 13)}" class="ml-part${s.sel && s.sel !== 'valve' ? ' dim' : ''}" fill="${PARTS.valve.color}" text-anchor="start">התפשטות</text>`);
  const cm = compAt([p2.h, p2.p], [p3.h, p3.p], 0.5);
  o.push(lab(sx(cm[0]) + 8, sy(cm[1]) + 5, 'comp', 'end'));
  // לחץ גבוה / נמוך
  o.push(`<text x="${f1(sx(c.pts[4].h) - 30)}" y="${f1(sy(c.ph) - 9)}" class="ml-side hi" text-anchor="start">לחץ גבוה</text>`);
  o.push(`<text x="${f1(sx(p1.h) - 40)}" y="${f1(sy(c.pl) - 8)}" class="ml-side lo" text-anchor="middle">לחץ נמוך</text>`);
  // הנקודות
  for (const p of c.pts) {
    const x = sx(p.h), y = sy(p.p);
    // המספרים מוסטים לצדדים: 1 ו־2, וגם 4 ו־5, קרובים מאוד על הקו
    let [dx, dy] = ({ 1: [-13, 17], 2: [13, 17], 3: [13, -15], 4: [13, -17], 5: [-13, -17], 6: [-14, 15] } as Record<number, number[]>)[p.n];
    dx = Math.min(dx, W - 11 - x);   // שהמספר לא ייחתך בשולי הציור
    o.push(`<path d="M${f1(x)} ${f1(y)}L${f1(x + dx)} ${f1(y + dy)}" class="ml-lead"/><circle cx="${f1(x)}" cy="${f1(y)}" r="4" class="ml-pt"/>`);
    o.push(badge(x + dx, y + dy, p.n));
  }
  // החלקיק הנע
  const q = particle(s);
  o.push(`<circle cx="${f1(q.x)}" cy="${f1(q.y)}" r="8" class="ml-dot" fill="${PARTS[q.part].color}"/>`);
  return o.join('');
}

// ---- מעגל הקירור ----
// מסודר כמו הדיאגרמה: מעבה למעלה, מאייד למטה, מדחס מימין ושסתום משמאל. אותם צבעים ואותם מספרים.
export const CW = 420, CH = 254;
type XY = [number, number];
const XR = 348, XL = 72, YT = 64, YB = 192, YM = 128, SX = [146, 170, 194, 218, 242, 266, 290];
// הנתיב של הקרר, קטע לכל קטע של path(): מדחס, מעבה (עד קו הגז, עד 4, עד 5), שסתום, מאייד (עד 1, עד 2)
const PIPE: XY[][] = [
  [[XR, YM + 26], [XR, YM - 26]],
  [[XR, YM - 26], [XR, YT], [SX[6], YT], [SX[6], YT - 18], [SX[5], YT - 18], [SX[5], YT]],
  [[SX[5], YT], [SX[5], YT + 18], [SX[4], YT + 18], [SX[4], YT - 18], [SX[3], YT - 18], [SX[3], YT + 18], [SX[2], YT + 18], [SX[2], YT - 18], [SX[1], YT - 18], [SX[1], YT]],
  [[SX[1], YT], [SX[1], YT + 18], [SX[0], YT + 18], [SX[0], YT], [XL, YT], [XL, YM - 18]],
  [[XL, YM - 18], [XL, YM + 18]],
  [[XL, YM + 18], [XL, YB], [SX[0], YB], [SX[0], YB + 18], [SX[1], YB + 18], [SX[1], YB - 18], [SX[2], YB - 18], [SX[2], YB + 18], [SX[3], YB + 18], [SX[3], YB - 18], [SX[4], YB - 18], [SX[4], YB + 18], [SX[5], YB + 18], [SX[5], YB]],
  [[SX[5], YB], [SX[5], YB - 18], [SX[6], YB - 18], [SX[6], YB], [XR, YB], [XR, YM + 26]],
];
const SEG: [Part, 'gas' | 'mix' | 'liq'][] = [['comp', 'gas'], ['cond', 'gas'], ['cond', 'mix'], ['cond', 'liq'], ['valve', 'mix'], ['evap', 'mix'], ['evap', 'gas']];
/** המקום במעגל שמתאים לנקודה שעל הדיאגרמה: אותו קטע ואותו חלק ממנו */
export function pipeAt(i: number, f: number): XY {
  const P = PIPE[i], len = P.slice(1).map((b, k) => Math.hypot(b[0] - P[k][0], b[1] - P[k][1]));
  let d = f * len.reduce((a, b) => a + b, 0), k = 0;
  while (k < len.length - 1 && d > len[k]) { d -= len[k]; k++; }
  const u = Math.min(1, d / len[k]), a = P[k], b = P[k + 1];
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
}
export function drawCircuit(s: Ml) {
  const o: string[] = [], c = cycle(s), col = (k: Part) => PARTS[k].color;
  const dim = (k: Part) => (s.sel && s.sel !== k ? ' dim' : '');
  o.push(`<rect width="${CW}" height="${CH}" class="ml-bg"/>`);
  // גוף המעבה והמאייד
  for (const [k, y] of [['cond', YT], ['evap', YB]] as [Part, number][])
    o.push(`<rect x="130" y="${y - 27}" width="176" height="54" rx="6" class="ml-body${s.sel === k ? ' on' : ''}" stroke="${col(k)}" data-part="${k}"/>`);
  // הצינורות: צבע לפי הרכיב, והפנים לפי המצב (נוזל מלא, תערובת מקווקוות, גז בנקודות)
  SEG.forEach(([k, ph], i) => {
    if (k === 'comp' || k === 'valve') return;
    const d = 'M' + PIPE[i].map((p) => p.join(' ')).join('L');
    o.push(`<path d="${d}" class="ml-pipe${dim(k)}" stroke="${col(k)}" data-part="${k}"/>`);
    if (ph !== 'liq') o.push(`<path d="${d}" class="ml-in ${ph}"/>`);
  });
  // מדחס ושסתום
  o.push(`<g data-part="comp" class="ml-dev${dim('comp')}"><circle cx="${XR}" cy="${YM}" r="26" stroke="${col('comp')}" class="${s.sel === 'comp' ? 'on' : ''}"/><path d="M${XR - 21} ${YM + 15}L${XR - 9} ${YM - 24}M${XR + 21} ${YM + 15}L${XR + 9} ${YM - 24}" stroke="${col('comp')}"/></g>`);
  o.push(`<g data-part="valve" class="ml-dev${dim('valve')}"><path d="M${XL - 15} ${YM - 18}H${XL + 15}L${XL - 15} ${YM + 18}H${XL + 15}Z" stroke="${col('valve')}" class="${s.sel === 'valve' ? 'on' : ''}"/></g>`);
  // כיוון הזרימה
  const arrow = (x: number, y: number, a: number, k: Part) => `<path d="M-7 -8L8 0L-7 8Z" fill="${col(k)}" stroke="#fff" stroke-width="1.5" transform="translate(${x} ${y}) rotate(${a})"/>`;
  o.push(arrow(322, YT, 180, 'cond'), arrow(106, YT, 180, 'cond'), arrow(106, YB, 0, 'evap'), arrow(322, YB, 0, 'evap'));
  // חום: יוצא מהמעבה, נכנס למאייד
  for (const x of [182, 218, 254]) {
    o.push(`<path d="M${x} 33V16M${x - 5} 20L${x} 13L${x + 5} 20" class="ml-heat" stroke="${col('cond')}"/>`);
    o.push(`<path d="M${x} 248V229M${x - 5} 233L${x} 226L${x + 5} 233" class="ml-heat" stroke="${col('evap')}"/>`);
  }
  const t = (x: number, y: number, str: string, cls: string, k: Part | '', a = 'middle') => `<text x="${x}" y="${y}" class="${cls}" ${k ? `fill="${col(k)}"` : ''} text-anchor="${a}">${str}</text>`;
  o.push(t(322, 27, 'חום לאוויר החוץ', 'ml-ax', 'cond'), t(331, 246, 'חום מתא הנוסעים', 'ml-ax', 'evap'));
  o.push(t(218, 109, PARTS.cond.name, 'ml-part' + dim('cond'), 'cond'), t(218, 157, PARTS.evap.name, 'ml-part' + dim('evap'), 'evap'));
  o.push(t(XR - 32, YM + 5, PARTS.comp.name, 'ml-part' + dim('comp'), 'comp', 'start'));
  o.push(t(XL + 22, YM - 3, 'שסתום', 'ml-part' + dim('valve'), 'valve', 'end'), t(XL + 22, YM + 15, 'התפשטות', 'ml-part' + dim('valve'), 'valve', 'end'));
  // מצב הקרר והטמפרטורה בארבעת הצינורות
  const T = (n: number) => `${Math.round(c.pts[n - 1].T)}°C`.replace('-', '−');
  const side = (x: number, y: number, str: string, n: number) => t(x, y, str, 'ml-st', '') + `<text x="${x}" y="${y + 18}" class="ml-st ml-ltr" text-anchor="middle">${T(n)}</text>`;
  o.push(side(391, 78, 'גז חם', 3), side(30, 78, 'נוזל חם', 5), side(30, 172, 'תערובת', 6), side(391, 172, 'גז קר', 2));
  o.push(badge(XR, 84, 3), badge(SX[1], YT, 4), badge(XL, 88, 5), badge(XL, 169, 6), badge(SX[5], YB, 1), badge(XR, 172, 2));
  const q = particle(s), [x, y] = pipeAt(q.i, q.f);
  o.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="9" class="ml-dot" fill="${col(q.part)}"/>`);
  return o.join('');
}
