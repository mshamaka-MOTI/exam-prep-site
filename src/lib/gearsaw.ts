// גרף ה"משור" של תיבה ידנית: סל"ד המנוע מול מהירות הרכב בכל הילוך (מעבדת gear-saw, 737911/drivetrain).
// v = 2π·r·n / (60·i_g·i_0) במטר לשנייה, כפול 3.6 לקמ"ש. הציור (SVG) נבנה כאן, כדי שיופיע כבר בשרת וגם בלי JavaScript.

export type Gs = {
  ratios: number[]; // יחסי ההילוכים, מהראשון
  i0: number; // יחס ההינע הסופי
  r: number; // הרדיוס הדינמי של הגלגל, במטרים
  nShift: number; // הסל"ד שבו מחליפים הילוך
  v: number; // מהירות הרכב עכשיו (קמ"ש), לנקודה הנעה
};

export const N_MAX = 7000; // קצה הגרף (קו אדום)
export const SETS: Record<number, number[]> = {
  4: [3.5, 2.1, 1.4, 1.0],
  5: [3.5, 2.1, 1.4, 1.0, 0.8],
  6: [3.6, 2.2, 1.5, 1.15, 0.92, 0.76],
};
export const START: Gs = { ratios: SETS[4], i0: 4.0, r: 0.3, nShift: 6000, v: 0 };

/** מהירות הרכב (קמ"ש) בסל"ד n, ביחס הילוך i */
export const speedKmh = (n: number, i: number, i0: number, r: number) => ((2 * Math.PI * r * n) / (60 * i * i0)) * 3.6;
/** סל"ד המנוע במהירות v (קמ"ש), ביחס הילוך i */
export const rpmAt = (v: number, i: number, i0: number, r: number) => ((v / 3.6) * 60 * i * i0) / (2 * Math.PI * r);

export type Shift = { from: number; v: number; nAfter: number; drop: number };
/** כל ההחלפות: באיזו מהירות, לאיזה סל"ד יורדים, וכמה */
export function shifts(s: Gs): Shift[] {
  const out: Shift[] = [];
  for (let k = 0; k < s.ratios.length - 1; k++) {
    const v = speedKmh(s.nShift, s.ratios[k], s.i0, s.r);
    const nAfter = s.nShift * (s.ratios[k + 1] / s.ratios[k]);
    out.push({ from: k + 1, v, nAfter, drop: s.nShift - nAfter });
  }
  return out;
}
/** המהירות הגבוהה ביותר בגרף: ההילוך האחרון עד הקו האדום */
export const vTop = (s: Gs) => speedKmh(N_MAX, s.ratios[s.ratios.length - 1], s.i0, s.r);
/** ההילוך שבו נוסעים במהירות v (מחליפים ב־nShift) */
export function gearAt(s: Gs, v: number) {
  for (let k = 0; k < s.ratios.length - 1; k++) if (v < speedKmh(s.nShift, s.ratios[k], s.i0, s.r)) return k;
  return s.ratios.length - 1;
}

// ---- ציור ----
// שימו לב: טקסט עברי מקבל direction: rtl, ולכן text-anchor="start" הוא הקצה הימני. מספרים (gs-tick, gs-drop, gs-gear) הם ltr.
export const W = 420, H = 300;
const X0 = 58, X1 = 408, Y0 = 254, Y1 = 22; // שטח הגרף
const f1 = (n: number) => n.toFixed(1);
export const vAxis = (s: Gs) => {
  const top = vTop(s);
  const step = top > 220 ? 50 : top > 120 ? 25 : 20;
  return { max: Math.ceil(top / step) * step, step };
};
const sx = (v: number, max: number) => X0 + (v / max) * (X1 - X0);
const sy = (n: number) => Y0 - (n / N_MAX) * (Y0 - Y1);
const COLORS = ['#1d4ed8', '#c2410c', '#15803d', '#6d28d9', '#b45309', '#0e7490'];
export const gearColor = (k: number) => COLORS[k % COLORS.length];

export function draw(s: Gs) {
  const { max, step } = vAxis(s);
  const sh = shifts(s);
  const o: string[] = [];
  o.push(`<rect x="0" y="0" width="${W}" height="${H}" class="gs-bg"/>`);
  // תחום המומנט הגבוה (לדוגמה)
  o.push(`<rect x="${X0}" y="${f1(sy(4500))}" width="${X1 - X0}" height="${f1(sy(2500) - sy(4500))}" class="gs-band"/>`);
  // רשת וצירים
  for (let n = 0; n <= N_MAX; n += 1000) {
    o.push(`<line x1="${X0}" y1="${f1(sy(n))}" x2="${X1}" y2="${f1(sy(n))}" class="gs-grid"/>`);
    o.push(`<text x="${X0 - 5}" y="${f1(sy(n) + 5)}" class="gs-tick" text-anchor="end">${n / 1000}</text>`);
  }
  for (let v = 0; v <= max; v += step) {
    o.push(`<line x1="${f1(sx(v, max))}" y1="${Y0}" x2="${f1(sx(v, max))}" y2="${Y1}" class="gs-grid"/>`);
    o.push(v === max ? `<text x="${X1 + 10}" y="${Y0 + 18}" class="gs-tick" text-anchor="end">${v}</text>` : `<text x="${f1(sx(v, max))}" y="${Y0 + 18}" class="gs-tick" text-anchor="middle">${v}</text>`);
  }
  o.push(`<path d="M${X0} ${Y1 - 6}V${Y0}H${X1 + 6}" class="gs-axis"/>`);
  o.push(`<text x="6" y="${Y1 - 8}" class="gs-ax" text-anchor="end">סל"ד ×1000</text>`);
  o.push(`<text x="${X1}" y="${H - 6}" class="gs-ax" text-anchor="start">מהירות הרכב (קמ"ש)</text>`);
  // קו ההחלפה והקו האדום
  o.push(`<line x1="${X0}" y1="${f1(sy(s.nShift))}" x2="${X1}" y2="${f1(sy(s.nShift))}" class="gs-shift"/>`);
  // הקו המלא של כל הילוך (דק), עד הקו האדום
  s.ratios.forEach((i, k) => {
    const v = Math.min(speedKmh(N_MAX, i, s.i0, s.r), max);
    o.push(`<line x1="${X0}" y1="${Y0}" x2="${f1(sx(v, max))}" y2="${f1(sy(rpmAt(v, i, s.i0, s.r)))}" class="gs-ray" stroke="${gearColor(k)}"/>`);
  });
  // המשור עצמו: עולים בכל הילוך עד nShift, ויורדים אנכית
  let d = `M${X0} ${Y0}`;
  s.ratios.forEach((i, k) => {
    const vEnd = k < sh.length ? sh[k].v : Math.min(vTop(s), max);
    const nEnd = k < sh.length ? s.nShift : rpmAt(vEnd, i, s.i0, s.r);
    d += `L${f1(sx(vEnd, max))} ${f1(sy(nEnd))}`;
    if (k < sh.length) d += `L${f1(sx(vEnd, max))} ${f1(sy(sh[k].nAfter))}`;
  });
  o.push(`<path d="${d}" class="gs-saw"/>`);
  // מספרי ההילוכים וחיצי הירידה
  s.ratios.forEach((i, k) => {
    const vA = k === 0 ? 0 : sh[k - 1].v;
    const vB = k < sh.length ? sh[k].v : Math.min(vTop(s), max);
    // המספר בתוך ה"שן" (מתחת לקו, מימין), כדי שלא יסתיר את הנקודה הנעה
    const vm = vA + (vB - vA) * (k === 0 ? 0.36 : 0.62);
    const nm = rpmAt(vm, i, s.i0, s.r);
    const cx = sx(vm, max) + 9, cy = Math.min(sy(nm) + 16, Y0 - 12);
    o.push(`<circle cx="${f1(cx)}" cy="${f1(cy)}" r="10" fill="${gearColor(k)}" class="gs-gear-c"/>`);
    o.push(`<text x="${f1(cx)}" y="${f1(cy + 5)}" class="gs-gear on-dark" text-anchor="middle">${k + 1}</text>`);
  });
  // הירידה בסל"ד: מתחת לנקודה שאליה צונחים. כשההחלפות צפופות, רק חלק מהמספרים (כולם בטבלה)
  let lastX = -99;
  sh.forEach((x, k) => {
    const X = sx(x.v, max);
    if (X - lastX >= 46) {
      o.push(`<text x="${f1(X)}" y="${f1(sy(x.nAfter) + 18)}" class="gs-drop" text-anchor="middle">−${Math.round(x.drop / 10) * 10}</text>`);
      lastX = X;
    }
    if (k === 0) o.push(`<text x="${f1(Math.max(X - 4, X0 + 52))}" y="${f1(sy(s.nShift) - 7)}" class="gs-sm" text-anchor="start">החלפה</text>`);
  });
  o.push(`<text x="${X1 - 4}" y="${f1(sy(2500) - 7)}" class="gs-band-t" text-anchor="start">תחום מומנט גבוה</text>`);
  // הנקודה הנעה: הרכב עכשיו
  const g = gearAt(s, s.v);
  const n = rpmAt(s.v, s.ratios[g], s.i0, s.r);
  o.push(`<line x1="${f1(sx(s.v, max))}" y1="${Y0}" x2="${f1(sx(s.v, max))}" y2="${f1(sy(n))}" class="gs-now-l"/>`);
  o.push(`<circle cx="${f1(sx(s.v, max))}" cy="${f1(sy(n))}" r="7" class="gs-now" fill="${gearColor(g)}"/>`);
  return o.join('');
}
