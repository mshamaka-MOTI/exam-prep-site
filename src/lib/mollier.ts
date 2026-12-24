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
  return { part: g.part, h, p, x: sx(h), y: sy(p) };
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
  const left: string[] = [], right: string[] = [];
  for (let T = -26; T <= 101; T += 1) {
    left.push(`${f1(sx(hf(T)))} ${f1(sy(pSat(T)))}`);
    right.unshift(`${f1(sx(hg(T)))} ${f1(sy(pSat(T)))}`);
  }
  o.push(`<path d="M${left.join('L')}L${right.join('L')}" class="ml-dome"/>`);
  o.push(`<text x="${f1(sx(176))}" y="${f1(sy(25))}" class="ml-reg" text-anchor="middle">נוזל</text>`);
  o.push(`<text x="${f1(sx(332))}" y="${f1(sy(6.4))}" class="ml-reg" text-anchor="middle">תערובת</text>`);
  o.push(`<text x="${f1(sx(332))}" y="${f1(sy(6.4) + 17)}" class="ml-reg" text-anchor="middle">נוזל + גז</text>`);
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
  // שמות הרכיבים ליד הקטעים
  const lab = (x: number, y: number, k: Part, anchor: string) => `<text x="${f1(x)}" y="${f1(y)}" class="ml-part${s.sel && s.sel !== k ? ' dim' : ''}" fill="${PARTS[k].color}" text-anchor="${anchor}">${PARTS[k].name}</text>`;
  o.push(lab((sx(p3.h) + sx(p5.h)) / 2, sy(p3.p) - 9, 'cond', 'middle'));
  o.push(lab((sx(p6.h) + sx(p2.h)) / 2, sy(p6.p) + 20, 'evap', 'middle'));
  o.push(lab(sx(p5.h) - 7, (sy(p5.p) + sy(p6.p)) / 2 - 8, 'valve', 'start'));
  o.push(`<text x="${f1(sx(p5.h) - 7)}" y="${f1((sy(p5.p) + sy(p6.p)) / 2 + 9)}" class="ml-part${s.sel && s.sel !== 'valve' ? ' dim' : ''}" fill="${PARTS.valve.color}" text-anchor="start">(הפלת לחץ)</text>`);
  const cm = compAt([p2.h, p2.p], [p3.h, p3.p], 0.5);
  o.push(lab(sx(cm[0]) + 8, sy(cm[1]) + 5, 'comp', 'end'));
  // לחץ גבוה / נמוך
  o.push(`<text x="${f1(sx(c.pts[4].h) - 26)}" y="${f1(sy(c.ph) - 9)}" class="ml-side hi" text-anchor="start">לחץ גבוה</text>`);
  o.push(`<text x="${f1(sx(p1.h) - 40)}" y="${f1(sy(c.pl) - 8)}" class="ml-side lo" text-anchor="middle">לחץ נמוך</text>`);
  // הנקודות
  for (const p of c.pts) {
    const x = sx(p.h), y = sy(p.p);
    const dx = p.n === 1 ? 0 : p.n === 2 ? 12 : p.n === 3 ? 12 : p.n === 4 ? 0 : p.n === 5 ? -12 : -12;
    const dy = p.n === 1 || p.n === 2 || p.n === 6 ? 19 : -9;
    o.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="4.5" class="ml-pt"/>`);
    o.push(`<text x="${f1(x + dx)}" y="${f1(y + dy)}" class="ml-n" text-anchor="middle">${p.n}</text>`);
  }
  // החלקיק הנע
  const q = particle(s);
  o.push(`<circle cx="${f1(q.x)}" cy="${f1(q.y)}" r="8" class="ml-dot" fill="${PARTS[q.part].color}"/>`);
  return o.join('');
}
