/* =========================================================================
   מנגנון: תיבת הילוכים ידנית סינכרונית, חמישה הילוכים ואחורי, שלושה גלים.
   כתוב במבנה של מנגנוני Inkworks (רישיון MIT), לאתר מוטיטק.

   משתנה ההנעה: theta = זווית גל המבוא במעלות. הגל הנגדי והגלגלים החופשיים על הגל הראשי
   מסתובבים לפי מספרי השיניים (תמיד, כי כל הגלגלים שלובים כל הזמן). הגל הראשי (וגל המוצא) נעול
   ל־theta רק כשהילוך משולב; בניטרל ובזמן החלפה הוא מסתובב לפי מהירות הנסיעה.
   מצב התיבה (הילוך, שלב ההחלפה, סל"ד, מהירות) נשמר ב־state.mech, והשלב המוצג נקבע לפיו (phaseOf).

   הנוסחאות מהסיכום באתר (97006/drivetrain):
     i = Z2/Z1 = n1/n2,  M2 = M1 · i · η,  v = 0.377 · r · n / (i · i_fd)
   ========================================================================= */
import { mod, clamp01, smooth, D2R } from 'inkworks/kit.js';

/* ---------- הגדרות (אובייקט אחד) ---------- */
export const CFG = {
  r: 0.30,          // רדיוס צמיג דינמי, מטר
  ifd: 4.0,         // העברה סופית (Final Drive)
  M1: 200,          // מומנט כניסה, ניוטון־מטר (הדוגמה בסיכום)
  eta: 0.95,        // נצילות
  idle: 800,        // סרק
  start: 3000,      // סל"ד בהתחלה
  red: 6000,        // תחילת האזור האדום
  limit: 6500,      // מגביל סל"ד
  gaugeMax: 7000,
  coast: 1.5,       // האטה בגלגול חופשי, קמ"ש בשנייה
};

/* ---------- מספרי שיניים ---------- */
// זוג קבוע (Constant mesh): גלגל גל המבוא 24 -> גלגל הגל הנגדי 36. בכל הזוגות סכום השיניים 60 (אותו מרחק בין הגלים).
export const Z = { in: 24, cs: 36, idler: 18 };
export const PAIRS = {
  1: { cs: 18, m: 42 },
  2: { cs: 25, m: 35 },
  3: { cs: 31, m: 29 },
  5: { cs: 39, m: 21 },
  R: { cs: 15, m: 33 },   // דרך גלגל ביניים של 18 שיניים: הוא הופך את הכיוון ולא משנה את היחס
};
const K0 = Z.cs / Z.in;                                // 1.5
/** יחס ההעברה של הילוך, מחושב ממספרי השיניים. */
export const ratio = (g) => (g === '4' ? 1 : g === 'N' ? 0 : K0 * PAIRS[g].m / PAIRS[g].cs);
const dirOf = (g) => (g === 'R' ? -1 : 1);
/** n = v · i · i_fd / (0.377 · r) */
export const rpmFor = (v, g) => Math.abs(v) * ratio(g) * CFG.ifd / (0.377 * CFG.r);
/** v = 0.377 · r · n / (i · i_fd), עם סימן: באחורי שלילי */
export const kmhFor = (n, g) => dirOf(g) * 0.377 * CFG.r * n / (ratio(g) * CFG.ifd);
/** סל"ד גל המוצא (לפני ההעברה הסופית) לפי מהירות הנסיעה */
const outRpm = (v) => v * CFG.ifd / (0.377 * CFG.r);

/* ---------- רכזות: איזה הילוך בכל צד ---------- */
// side +1 = השרוול זז ימינה (x חיובי), -1 = שמאלה. בבורר: +1 = השורה העליונה (1, 3, 5).
const HUBS = {
  h34: { col: 1, x: -1.1, railZ: -0.16, gears: { 3: 1, 4: -1 } },
  h12: { col: 0, x: -0.35, railZ: 0, gears: { 1: 1, 2: -1 } },
  h5R: { col: 2, x: 0.4, railZ: 0.16, gears: { 5: 1, R: -1 } },
};
const hubOf = (g) => Object.keys(HUBS).find((k) => HUBS[k].gears[g] != null);
const ORDER = ['R', 'N', '1', '2', '3', '4', '5'];

/* ---------- גאומטריה ---------- */
const MOD = 0.02;                     // "מודול" של הסצנה: רדיוס = MOD · Z / 2
const rad = (z) => MOD * z / 2;
const CY = -rad(60);                  // הגל הנגדי: 0.6 מתחת לגל הראשי
const X = { in: -1.3, 3: -0.9, 2: -0.55, 1: -0.15, R: 0.2, 5: 0.6 };
const GW = 0.12;                      // רוחב גלגל
const SLEEVE_TRAVEL = 0.075;          // מהלך השרוול עד שילוב מלא
const RAIL_Y = 0.62;
const DET_X = 0.78;                   // מקום כדורי הנעילה וסיכות הנעילה ההדדית
// גלגל הביניים: משתלב עם 15 בגל הנגדי ועם 33 בגל הראשי
const ID = (() => {
  const a = rad(PAIRS.R.cs) + rad(Z.idler), b = rad(PAIRS.R.m) + rad(Z.idler), c = -CY;
  const y = (a * a - b * b + c * c) / (2 * c);       // ביחס לגל הנגדי, כלפי מעלה
  return { y: CY + y, z: Math.sqrt(a * a - y * y) };
})();

/* ---------- צבעים ---------- */
const COL = { 1: '#dc2626', 2: '#ea580c', 3: '#ca8a04', 5: '#7c3aed', R: '#0891b2', K: '#2563eb' };
const PH = { N: '#64748b', sync: '#d97706', engage: '#2563eb', lock: '#15803d', clash: '#dc2626' };
const L = (x) => `⁦${x}⁩`;          // מספר בתוך טקסט עברי: מבודד משמאל לימין (כמו <bdi dir="ltr">)
const fmt = (x, d = 0) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const gearName = (g) => (g === 'N' ? 'ניטרל' : g === 'R' ? 'אחורי' : `הילוך ${g}`);

/* ---------- זמני השלבים (שניות אמיתיות, לא תלוי בהאטה) ---------- */
const T = { out: 0.6, select: 0.45, reach: 0.55, sync: 1.9, engage: 0.6, clash: 0.3, back: 0.9 };
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- שלב תפיסה: גלגלי שיניים שמשתלבים "שן בתוך רווח" ---------- */
// gearGeometry: מרכז השן ב־1/8 מהפסיעה, מרכז הרווח ב־5/8. ψ = כיוון מרכז A אל מרכז B (זווית בצורה).
const TC = 0.125, GC = 0.625;
const meshPhase = (psi, zA, zB, betaA) => psi + 180 - (360 / zB) * (GC - ((psi - betaA) / (360 / zA) - TC));
const psiOf = (dy, dz) => Math.atan2(dy, -dz) / D2R;

const LABELS = [[1, 2, 3, 5], [7, 8, 9, 11], [6, 7, 10, 12], [1, 2, 3, 4, 7, 11], [7, 8, 10, 11]];

export default {
  id: 'gearbox3d',
  meta: {
    pageTitle: 'תיבת הילוכים סינכרונית בתלת־ממד',
    fig: 'איור 07',
    caption: 'תיבה ידנית · שלושה גלים · 5 הילוכים ואחורי · מסנכרנים',
    title: 'איך <em>הסינכרון</em> משווה מהירויות לפני השילוב',
    lede: 'כל הגלגלים שלובים כל הזמן. שילוב הילוך הוא נעילת גלגל אחד אל הגל הראשי, אחרי שטבעת הסינכרון השוותה את המהירויות.',
    titleBlock: { title: 'תיבת הילוכים ידנית', dwg: 'GBX-5R-97006', scale: 'ללא קנה מידה' },
    alt: 'מודל תלת־ממדי של תיבת הילוכים ידנית: שלושה גלים (גל מבוא, גל נגדי וגל ראשי, שהקצה שלו הוא גל המוצא), חמישה זוגות גלגלי שיניים בצבעים, גלגל ביניים לאחור, שלוש רכזות סינכרון עם שרוולים, מזלגות ומוטות הילוכים',
    layout: 'sheet',
  },
  strings: {
    prev: 'הורדת הילוך', next: 'העלאת הילוך', prevAria: 'הורדת הילוך אחד', nextAria: 'העלאת הילוך אחד',
    time: 'זווית גל המבוא',
    stepping: 'מחליף הילוך',
    valueText: (phase, deg) => `${phase}, גל המבוא ${Math.round(deg)}°`,
  },
  cycle: 360,
  start: 0,
  phases: [
    { name: 'ניטרל', nick: 'אף גלגל לא נעול', list: 'ניטרל', short: 'N', key: 'ניטרל', color: PH.N,
      text: 'השרוולים באמצע, ואף גלגל לא נעול לגל הראשי. גל המבוא מסובב את הגל הנגדי ואת כל הגלגלים החופשיים, אבל הם מסתובבים על מסבים סביב הגל הראשי ולא מעבירים כוח. המנוע חוזר לסרק, והרכב מתגלגל ומאט.' },
    { name: 'סינכרון', nick: 'החיכוך משווה מהירויות', list: 'סינכרון', short: 'סינכרון', key: 'סינכרון', color: PH.sync,
      text: 'המזלג דוחף את השרוול, והשרוול לוחץ את טבעת הסינכרון אל המשטח הקוני של הגלגל. החיכוך מאיץ או מאט את הגלגל (ואיתו את גל המבוא, כי המצמד לחוץ) עד שהוא מסתובב כמו הגל הראשי. עד אז שיני הטבעת חוסמות את השרוול.' },
    { name: 'שילוב', nick: 'השיניים מחליקות פנימה', list: 'שילוב', short: 'שילוב', key: 'שילוב', color: PH.engage,
      text: 'המהירויות שוות, והטבעת מפסיקה לחסום. השיניים הפנימיות של השרוול מחליקות על שיני השילוב של הגלגל, ומעכשיו הגלגל נעול לגל הראשי דרך הרכזת.' },
    { name: 'נעול', nick: 'הכוח עובר', list: 'נעול', short: 'נעול', key: 'נעול', color: PH.lock,
      text: 'הכוח עובר מגל המבוא לגל הנגדי, דרך הזוג של ההילוך המשולב, אל השרוול, הרכזת והגל הראשי. בהילוך 4 השרוול נועל את גל המבוא ישר לגל הראשי, ואף זוג לא מעביר מומנט. כדור הנעילה (Detent) מחזיק את המוט במקום, כדי שההילוך לא יקפוץ החוצה.' },
    { name: 'חריקה', nick: 'הסינכרון לא השווה מהירויות', list: 'חריקה', short: 'חריקה', key: 'חריקה', color: PH.clash,
      text: 'השרוול הגיע לשיני השילוב כשהגלגל מסתובב במהירות אחרת. השיניים נתקלות זו בזו, נשמעת חריקה, וההילוך לא נכנס. כך מרגישה טבעת סינכרון שחוקה: היא כבר לא מצליחה להשוות מהירויות.' },
  ],
  instances: { count: 1, label: 'תיבת הילוכים', short: 'תיבה', offset: [0] },
  driver: {
    inputLabel: 'דוושת גז',
    inputHint: 'קובעת לאיזה סל"ד המנוע שואף. בהילוך משולב הסל"ד קובע את מהירות הנסיעה. בהחלפת הילוך המהירות נשמרת, והסל"ד קופץ.',
    input: (CFG.start - CFG.idle) / (CFG.limit - CFG.idle),
    start: CFG.start,
    target: (x) => CFG.idle + x * (CFG.limit - CFG.idle),
    inputFormat: (x) => `${fmt(Math.round((CFG.idle + x * (CFG.limit - CFG.idle)) / 50) * 50)} סל"ד`,
    inertia: 0,                       // את הסל"ד מנהל המנגנון (state.mech.rpm)
    degPerSec: (rpm) => rpm * 6,
  },
  speeds: [200, 100, 50],
  speed: 100,
  layers: [{ key: 'path', label: 'מסלול הכוח', on: true }, { key: 'case', label: 'בית התיבה', on: true }],
  view: { target: [-0.3, -0.12, 0], dir: [1.5, 1.25, 6], radius: 1.4, radiusCompact: 1.95, radiusFigure: 1.15, minDist: 0.8, maxDist: 24,
    box: [[-1.9, -1.0, -0.5], [1.25, 0.85, 0.5]] },
  // התוויות שמוצגות בטלפון: בכל שלב רק אלה שמדברים עליהן. לוח התוויות קורא את הרשימה בכל ציור
  get compactCallouts() { const s = globalThis.__sheet; return LABELS[s ? this.phaseOf(s.state) : 0]; },

  // גרף המסור (בגיליון המלא בלבד): סל"ד מול מהירות בכל הילוך, n = v · i · i_fd / (0.377 · r)
  chart: {
    figure: false,
    label: 'גרף המסור: סל"ד מנוע מול מהירות נסיעה',
    aria: 'גרף של סל"ד המנוע מול מהירות הנסיעה בכל הילוך. בכל העלאת הילוך המהירות נשמרת והסל"ד יורד לקו של ההילוך הבא',
    note: 'כל קו הוא הילוך אחד. בהעלאת הילוך הנקודה יורדת ישר למטה לקו הבא: המהירות נשמרת והסל"ד יורד. מעל 6,000 סל"ד (מקווקו אדום) הורדת הילוך נחסמת.',
    key: ['1', '2', '3', '4', '5'].map((g) => ({ label: g === '4' ? '4 (ישיר)' : `הילוך ${g}`, color: COL[g] || '#475569', dash: g === '4' })),
    draw(ctx, W, H, s) {
      const m = s.mech, VMAX = 240, NMAX = CFG.gaugeMax;
      const padL = 40, padR = 10, padT = 8, padB = 20;
      const X = (v) => padL + (W - padL - padR) * v / VMAX, Y = (n) => H - padB - (H - padB - padT) * n / NMAX;
      ctx.clearRect(0, 0, W, H);
      ctx.direction = 'ltr';
      ctx.font = '600 12px "IBM Plex Mono", Consolas, monospace';
      // האזור האדום: קווקוו אלכסוני
      ctx.save(); ctx.beginPath(); ctx.rect(X(0), Y(NMAX), X(VMAX) - X(0), Y(CFG.red) - Y(NMAX)); ctx.clip();
      ctx.fillStyle = 'rgba(220,38,38,.08)'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(220,38,38,.45)'; ctx.lineWidth = 1;
      for (let x = -H; x < W; x += 6) { ctx.beginPath(); ctx.moveTo(x, Y(CFG.red)); ctx.lineTo(x + 30, Y(NMAX)); ctx.stroke(); }
      ctx.restore();
      // צירים ושנתות
      ctx.strokeStyle = 'rgba(22,27,38,.15)'; ctx.fillStyle = 'rgba(22,27,38,.8)'; ctx.textBaseline = 'middle';
      for (let n = 0; n <= NMAX; n += 1000) { ctx.beginPath(); ctx.moveTo(X(0), Y(n)); ctx.lineTo(X(VMAX), Y(n)); ctx.stroke(); ctx.textAlign = 'right'; ctx.fillText(`${n / 1000}k`, X(0) - 4, Y(n)); }
      for (let v = 0; v <= VMAX; v += W < 520 ? 40 : 20) { ctx.textAlign = 'center'; ctx.fillText(String(v), X(v), H - padB + 10); }
      ctx.textAlign = 'right'; ctx.fillText('km/h', X(VMAX), Y(0) - 9);
      // קו לכל הילוך, מהסרק עד המגביל
      for (const g of ['1', '2', '3', '4', '5']) {
        const c = COL[g] || '#475569', v0 = kmhFor(CFG.idle, g), v1 = kmhFor(CFG.limit, g);
        const act = m.stage === 'locked' && m.gear === g;
        ctx.strokeStyle = c; ctx.lineWidth = act ? 3.4 : 1.8; ctx.globalAlpha = act ? 1 : 0.6; ctx.setLineDash(g === '4' ? [5, 3] : []);
        ctx.beginPath(); ctx.moveTo(X(v0), Y(CFG.idle)); ctx.lineTo(X(Math.min(v1, VMAX)), Y(Math.min(CFG.limit, rpmFor(VMAX, g)))); ctx.stroke();
        ctx.setLineDash([]); ctx.globalAlpha = 1;
        ctx.fillStyle = c; ctx.font = '700 13px "IBM Plex Mono", Consolas, monospace'; ctx.textAlign = 'center';
        ctx.fillText(g, X(Math.min(v1, VMAX - 4)) + 7, Y(CFG.limit) - 1);
        ctx.font = '600 12px "IBM Plex Mono", Consolas, monospace';
      }
      // הנקודה של עכשיו
      const x = X(Math.min(Math.abs(m.v), VMAX)), y = Y(Math.min(m.rpm, NMAX));
      ctx.fillStyle = '#f8f9fb'; ctx.strokeStyle = '#161b26'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(x, y, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    },
  },

  phaseOf: (s) => ({ neutral: 0, out: 0, select: 0, reach: 1, sync: 1, engage: 2, locked: 3, clash: 4, back: 4 })[s.mech.stage] ?? 0,
  step(dir, s) {
    const m = s.mech;
    if (!m.api) return;
    const cur = m.stage === 'locked' || m.stage === 'neutral' ? m.gear : m.to;
    const k = ORDER.indexOf(cur) + (dir > 0 ? 1 : -1);
    if (k >= 0 && k < ORDER.length) m.api.shift(ORDER[k]);
  },
  formula: ({ s }) => {
    const m = s.mech, g = m.stage === 'locked' ? m.gear : 'N';
    if (g === 'N') {
      const t = m.to && m.to !== 'N' ? m.to : null;
      if (!t) return { html: `<span dir="ltr" class="formula">i = — · n = ${fmt(Math.round(m.rpm / 10) * 10)} <bdi>סל"ד</bdi> · v = ${fmt(Math.abs(m.v))} <bdi>קמ"ש (גלגול חופשי)</bdi></span>` };
      return { html: `<span dir="ltr" class="formula">n = v · i · i<sub>fd</sub> / (0.377 · r) = ${fmt(Math.abs(m.v))} · ${fmt(ratio(t), 2)} · ${CFG.ifd.toFixed(1)} / (0.377 · ${CFG.r.toFixed(2)}) = ${fmt(rpmFor(m.v, t))} <bdi>סל"ד</bdi></span>` };
    }
    const i = ratio(g);
    const iTxt = g === '4' ? 'i = 1.00 <bdi>(ישיר)</bdi>' : g === 'R'
      ? `i = (${Z.cs}/${Z.in}) · (${PAIRS.R.m}/${PAIRS.R.cs}) = ${fmt(i, 2)}`
      : `i = (${Z.cs}/${Z.in}) · (${PAIRS[g].m}/${PAIRS[g].cs}) = ${fmt(i, 2)}`;
    return { html: `<span dir="ltr" class="formula">${iTxt} · v = 0.377 · ${CFG.r.toFixed(2)} · ${fmt(Math.round(m.rpm / 10) * 10)} / (${fmt(i, 2)} · ${CFG.ifd.toFixed(1)}) = ${fmt(Math.abs(m.v))} <bdi>קמ"ש</bdi></span>` };
  },

  /* ---------- הלוח של התיבה: מד משולב, בורר H, סטטוס ומדי הסינכרון ---------- */
  panel() {
    const cols = [23, 75, 127], rows = [22, 63, 104];
    const btn = (g, c, r, lab, aria) => `<button type="button" class="gb-pos" data-g="${g}" style="grid-column:${c + 1};grid-row:${r + 1}" aria-label="${aria}" aria-pressed="false">${lab}</button>`;
    // קשת המד: 0..7000 סל"ד על 240°
    const A0 = -210, A1 = 30, cx = 100, cy = 92;
    const pt = (v, r) => { const a = (A0 + (A1 - A0) * v / CFG.gaugeMax) * D2R; return [(cx + r * Math.cos(a)).toFixed(1), (cy + r * Math.sin(a)).toFixed(1)]; };
    let ticks = '';
    for (let v = 0; v <= CFG.gaugeMax; v += 500) {
      const major = v % 1000 === 0, [x0, y0] = pt(v, major ? 64 : 69), [x1, y1] = pt(v, 76);
      ticks += `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${v >= CFG.red ? '#dc2626' : '#161b26'}" stroke-width="${major ? 1.6 : 0.8}"/>`;
      // המספרים מחוץ לקשת, כדי שלא יתנגשו בקריאת המהירות ובתיבת ההילוך שבמרכז המד
      if (major) { const [tx, ty] = pt(v, 87); ticks += `<text x="${tx}" y="${ty}" text-anchor="middle" dominant-baseline="central">${v / 1000}</text>`; }
    }
    const [r0x, r0y] = pt(CFG.red, 73), [r1x, r1y] = pt(CFG.gaugeMax, 73);
    const [a0x, a0y] = pt(0, 77), [a1x, a1y] = pt(CFG.gaugeMax, 77);
    return `
    <div class="gb" dir="rtl">
      <div class="gb-inst" role="group" aria-label="מד משולב: סל&quot;ד מנוע, מהירות נסיעה והילוך">
        <svg class="gb-gauge" viewBox="0 0 200 150" aria-hidden="true" dir="ltr">
          <path d="M${a0x} ${a0y} A77 77 0 1 1 ${a1x} ${a1y}" fill="none" stroke="rgba(22,27,38,.5)" stroke-width="1"/>
          <path d="M${r0x} ${r0y} A73 73 0 0 1 ${r1x} ${r1y}" fill="none" stroke="#dc2626" stroke-width="6" stroke-dasharray="3 1.5"/>
          ${ticks}
          <text x="${cx}" y="58" text-anchor="middle" class="gb-unit">×1000 rpm</text>
          <g id="gbNeedle"><line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - 70}" stroke="#dc2626" stroke-width="2.4" stroke-linecap="round"/></g>
          <circle cx="${cx}" cy="${cy}" r="5" fill="#f8f9fb" stroke="#161b26" stroke-width="1.3"/>
        </svg>
        <div class="gb-read">
          <div class="gb-kmh"><b id="gbKmh" dir="ltr">0</b><span>קמ"ש</span><em id="gbBack" hidden>אחורה</em></div>
          <div class="gb-gear" id="gbGear" dir="ltr" aria-label="הילוך">N</div>
        </div>
        <div class="gb-rpm"><bdi dir="ltr" id="gbRpm">0</bdi> סל"ד</div>
      </div>
      <div class="gb-h" role="group" aria-label="בורר הילוכים בתבנית H. אפשר גם להקיש 1 עד 5, R לאחורי ו־N לניטרל">
        <div class="gb-gate" dir="ltr">
          <svg viewBox="0 0 150 126" aria-hidden="true">
            ${cols.map((x) => `<line x1="${x}" y1="${rows[0]}" x2="${x}" y2="${rows[2]}"/>`).join('')}
            <line x1="${cols[0]}" y1="${rows[1]}" x2="${cols[2]}" y2="${rows[1]}"/>
            <circle id="gbKnob" cx="${cols[1]}" cy="${rows[1]}" r="10"/>
          </svg>
          ${btn('1', 0, 0, '1', 'הילוך 1')}${btn('3', 1, 0, '3', 'הילוך 3')}${btn('5', 2, 0, '5', 'הילוך 5')}
          ${btn('N', 1, 1, 'N', 'ניטרל')}
          ${btn('2', 0, 2, '2', 'הילוך 2')}${btn('4', 1, 2, '4', 'הילוך 4')}${btn('R', 2, 2, 'R', 'אחורי')}
        </div>
      </div>
      <div class="gb-side">
        <p class="gb-status" id="gbStatus" aria-live="polite"></p>
        <div class="gb-sync" aria-label="מהירויות בסינכרון">
          <div><span>גלגל ההילוך <small>(צד המנוע)</small></span><i><b id="gbBarG"></b></i><bdi dir="ltr" id="gbSyncG">0</bdi></div>
          <div><span>גל ראשי <small>(צד הגלגלים)</small></span><i><b id="gbBarM"></b></i><bdi dir="ltr" id="gbSyncM">0</bdi></div>
        </div>
        <div class="gb-acts">
          <button type="button" class="act motion-btn" id="gbClash">שילוב בלי סינכרון</button>
          <button type="button" class="act motion-btn" id="gbClose" aria-pressed="false">הצג את הסינכרון מקרוב</button>
        </div>
      </div>
    </div>`;
  },

  build(kit, api) {
    const { THREE, part, ghost, toon, M, stream, scene, markLine, axialMark, MARK_HEX, MARK_ON_RED, gearGeometry, springGeometry, flash, camera, controls } = kit;
    const root = new THREE.Group();
    scene.add(root);
    const S = api.state;
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const xCylG = (r, len, seg = 28) => new THREE.CylinderGeometry(r, r, len, seg).rotateZ(Math.PI / 2);
    const pale = (hex) => new THREE.Color(hex).lerp(new THREE.Color('#f1f5f9'), 0.62);

    /* ---------- מצב התיבה ---------- */
    const m = S.mech;
    Object.assign(m, {
      gear: '3', stage: 'locked', to: null, t: 0, rpm: CFG.start, v: kmhFor(CFG.start, '3'),
      sleeve: { h34: 1, h12: 0, h5R: 0 }, plane: HUBS.h34.col, from: null, rpm0: 0,
      main: 0, mainOff: 0, msg: '', msgCls: '', msgT: 0, closeup: false, clashFx: 0,
    });

    /* ---------- תווית על גלגל (סימן שאינו צבע) ---------- */
    function label(text, hex) {
      const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64;
      const x = cv.getContext('2d');
      x.fillStyle = hex; x.beginPath(); if (x.roundRect) x.roundRect(4, 6, 120, 52, 14); else x.rect(4, 6, 120, 52); x.fill();
      x.fillStyle = '#fff'; x.font = '700 36px "IBM Plex Sans Hebrew", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.direction = /[֐-׿]/.test(text) ? 'rtl' : 'ltr';
      x.fillText(text, 64, 34);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
      sp.scale.set(text.length > 2 ? 0.26 : 0.16, text.length > 2 ? 0.13 : 0.08, 1);
      sp.renderOrder = 8;
      return sp;
    }

    /* ---------- גלגל שיניים עם צבע פעיל / חיוור ---------- */
    const pairs = {};       // key -> { mats: [{mesh, on, off}], label }
    function gear(z, hex, key, depth = GW) {
      const g = part(gearGeometry(rad(z), z, depth, 0.07, 0.024), toon(hex), { edges: 40 });
      const on = g.children[0].material, off = toon(pale(hex));
      (pairs[key] ||= { mats: [] }).mats.push({ mesh: g.children[0], on, off });
      return g;
    }
    function dogRing(side) {      // שיני שילוב בצד הגלגל שפונה אל הרכזת
      const g = part(gearGeometry(0.115, 18, 0.03, 0.065, 0.02), M.dark, { edges: 40 });
      g.position.x = side * (GW / 2 + 0.015);
      return g;
    }
    function cone(side) {         // המשטח הקוני שעליו נלחצת טבעת הסינכרון
      const c = part(new THREE.CylinderGeometry(0.095, 0.11, 0.03, 32, 1).rotateZ(side * Math.PI / 2), M.steel, { edges: 50 });
      c.position.x = side * (GW / 2 + 0.045);
      return c;
    }

    /* ---------- סימני סיבוב ---------- */
    // פס דרך כל עובי הגלגל ועד קצה השן: נראה משני הצדדים וגם על ההיקף (מהצד). מחוץ לשיני השילוב. על גלגל אדום, כתום או צהוב הפס כהה
    const ON_RED = { 1: 1, 2: 1, 3: 1 };
    const gearMark = (z, key, r0 = 0.13, width = 0.07) => markLine(rad(z) + 0.004 - r0, r0, { width, depth: GW + 0.012, color: ON_RED[key] ? MARK_ON_RED : MARK_HEX });

    /* ---------- גלים ---------- */
    const inputG = new THREE.Group(); root.add(inputG);
    const inShaft = part(xCylG(0.06, 0.7), M.steel, { edges: 40 }); inShaft.position.x = -1.62; inputG.add(inShaft);
    const inMark = axialMark(0.06, 0.45, { width: 0.07 }); inMark.position.x = -1.68; inputG.add(inMark);
    const inGear = gear(Z.in, COL.K, 'K'); inGear.position.x = X.in; inputG.add(inGear);
    const inDog = dogRing(1); inDog.position.x += X.in; inputG.add(inDog);
    const inCone = cone(1); inCone.position.x += X.in; inputG.add(inCone);
    inputG.add(gearMark(Z.in, 'K', 0.125, 0.06).translateX(X.in));

    const counter = new THREE.Group(); counter.position.y = CY; root.add(counter);
    const csShaft = part(xCylG(0.06, 2.15), M.steel, { edges: 40 }); csShaft.position.x = -0.35; counter.add(csShaft);
    counter.add(gear(Z.cs, COL.K, 'K').translateX(X.in));
    counter.add(gearMark(Z.cs, 'K', 0.08, 0.08).translateX(X.in));
    for (const g of ['1', '2', '3', '5', 'R']) counter.add(gear(PAIRS[g].cs, COL[g], g).translateX(X[g]));

    const mainG = new THREE.Group(); root.add(mainG);          // גל ראשי + רכזות + שרוולים + גל מוצא
    const mShaft = part(xCylG(0.055, 2.35), M.steel, { edges: 40 }); mShaft.position.x = -0.03; mainG.add(mShaft);
    const flange = part(xCylG(0.17, 0.05, 36), M.dark, { edges: 40 }); flange.position.x = 1.17; mainG.add(flange);
    const outMark = markLine(0.13, 0.03, { width: 0.07, depth: 0.062 }); outMark.position.x = 1.17; mainG.add(outMark);

    // גלגלים חופשיים על הגל הראשי (על מסבים), כל אחד עם שיני שילוב וקונוס לכיוון הרכזת שלו
    const free = {};
    for (const g of ['1', '2', '3', '5', 'R']) {
      const grp = new THREE.Group(); grp.position.x = X[g]; root.add(grp);
      grp.add(gear(PAIRS[g].m, COL[g], g));
      const side = Math.sign(HUBS[hubOf(g)].x - X[g]);
      grp.add(dogRing(side), cone(side));
      grp.add(gearMark(PAIRS[g].m, g, 0.13, g === '5' ? 0.05 : 0.07));
      free[g] = grp;
      const lb = label(g, COL[g]); lb.position.set(X[g], rad(PAIRS[g].m) + 0.1, 0.05); root.add(lb);
      pairs[g].label = lb;
    }
    const kLabel = label('קבוע', COL.K); kLabel.position.set(X.in, rad(Z.in) + 0.08, 0.05); root.add(kLabel);
    const label4 = label('4 ישיר', '#161b26'); label4.position.set(HUBS.h34.x, 0.27, 0.05); root.add(label4);

    // גלגל ביניים לאחור
    const idler = gear(Z.idler, COL.R, 'R'); idler.position.set(X.R, ID.y, ID.z); root.add(idler);
    idler.add(gearMark(Z.idler, 'R', 0.045, 0.05));
    const idAxle = part(xCylG(0.03, 0.2), M.steel); idAxle.position.set(X.R, ID.y, ID.z); root.add(idAxle);

    // רכזות, טבעות סינכרון ושרוולים
    const hubs = {};
    for (const [k, H] of Object.entries(HUBS)) {
      const hub = part(gearGeometry(0.105, 18, 0.09, 0.055, 0.015), M.alloy, { edges: 40 }); hub.position.x = H.x; mainG.add(hub);
      const sh = new THREE.Shape(); sh.absarc(0, 0, 0.145, 0, Math.PI * 2, false);
      const hole = new THREE.Path(); hole.absarc(0, 0, 0.108, 0, Math.PI * 2, true); sh.holes.push(hole);
      const sGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.11, bevelEnabled: false, curveSegments: 36 }).rotateY(Math.PI / 2).translate(-0.055, 0, 0);
      const sleeve = part(sGeo, toon('#94a3b8'), { edges: 50 });
      const groove = new THREE.Mesh(new THREE.TorusGeometry(0.146, 0.008, 6, 40).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#161b26' }));
      sleeve.add(groove);
      const sG = new THREE.Group(); sG.position.x = H.x; sG.add(sleeve); mainG.add(sG);
      // שתי טבעות סינכרון (פליז), אחת לכל צד. הן מסתובבות כמעט עם הרכזת ונלחצות לקונוס
      const rings = {};
      for (const side of [-1, 1]) {
        const r = part(new THREE.CylinderGeometry(0.112, 0.124, 0.022, 32, 1, true).rotateZ(-side * Math.PI / 2), toon('#d4a73a', { side: THREE.DoubleSide }), { edges: 50 });
        r.position.x = H.x + side * 0.088; mainG.add(r);
        rings[side] = r;
      }
      hubs[k] = { hub, sleeve: sG, rings };
    }

    // מוטות הילוכים, מזלגות, כדורי נעילה וסיכות נעילה הדדית
    const rails = {};
    for (const [k, H] of Object.entries(HUBS)) {
      const grp = new THREE.Group(); root.add(grp);
      const rail = part(xCylG(0.024, 2.3), M.steel, { edges: 40 }); rail.position.set(-0.3, RAIL_Y, H.railZ); grp.add(rail);
      for (const d of [-1, 0, 1]) {   // חריצי הנעילה במוט
        const n = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.006, 6, 20).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#161b26' }));
        n.position.set(DET_X - d * SLEEVE_TRAVEL, RAIL_Y, H.railZ); grp.add(n);
      }
      const forkMat = toon('#f59e0b');
      const arm = part(new THREE.BoxGeometry(0.03, RAIL_Y - 0.2, 0.05).translate(0, (RAIL_Y + 0.2) / 2, 0), forkMat); arm.position.set(H.x, 0, H.railZ); grp.add(arm);
      const bridge = part(new THREE.BoxGeometry(0.03, 0.04, Math.abs(H.railZ) + 0.05), forkMat); bridge.position.set(H.x, 0.2, H.railZ / 2); grp.add(bridge);
      const yoke = part(new THREE.TorusGeometry(0.155, 0.014, 8, 30, Math.PI).rotateY(Math.PI / 2), forkMat, { edges: false }); yoke.position.set(H.x, 0, 0); grp.add(yoke);
      const ball = part(new THREE.SphereGeometry(0.022, 14, 10), M.steel, { edges: false }); ball.position.set(DET_X, RAIL_Y + 0.045, H.railZ); root.add(ball);
      const spring = new THREE.Mesh(springGeometry(0.018, 5, 0.004), M.dark); spring.position.set(DET_X, RAIL_Y + 0.065, H.railZ); spring.scale.y = 0.14; root.add(spring);
      rails[k] = { grp, ball, spring };
    }
    const pins = [-0.08, 0.08].map((z) => { const p = part(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 12).rotateX(Math.PI / 2), M.alloy, { edges: false }); p.position.set(DET_X, RAIL_Y, z); root.add(p); return p; });

    // בית התיבה (קווים נסתרים)
    const casing = ghost(new THREE.BoxGeometry(2.75, 1.95, 1.0));
    casing.position.set(-0.3, -0.08, 0);
    root.add(casing);

    /* ---------- מסלול הכוח: קו כהה נע ---------- */
    const INK = new THREE.Color('#161b26');
    const pathPts = (g) => {
      const head = [V3(-1.95, 0, 0), V3(X.in, 0, 0)];
      const tail = (x) => [V3(x, 0, 0), V3(1.25, 0, 0)];
      if (g === '4') return [V3(-1.95, 0, 0), V3(X.in, 0, 0), V3(HUBS.h34.x, 0, 0), V3(1.25, 0, 0)];
      const via = [V3(X.in, -rad(Z.in), 0), V3(X.in, CY, 0), V3(X[g], CY, 0)];
      const up = g === 'R'
        ? [V3(X.R, ID.y, ID.z), V3(X.R, -rad(PAIRS.R.m) * 0.5, 0)]
        : [V3(X[g], CY + rad(PAIRS[g].cs), 0)];
      return [...head, ...via, ...up, V3(X[g], 0, 0), ...tail(HUBS[hubOf(g)].x).slice(0, 1), V3(1.25, 0, 0)];
    };
    const streams = {};
    for (const g of ['1', '2', '3', '4', '5', 'R']) {
      const st = stream(pathPts(g), INK, { count: 110, size: 4, parent: root });
      st.mat.depthTest = false; st.points.renderOrder = 7;
      streams[g] = st;
    }
    let pathOn = true;

    /* ---------- זוויות: מספרי השיניים קובעים הכול ---------- */
    const beta = {};
    beta.cs = meshPhase(-90, Z.in, Z.cs, 0);
    for (const g of ['1', '2', '3', '5']) beta[g] = meshPhase(90, PAIRS[g].cs, PAIRS[g].m, beta.cs);
    const psiCI = psiOf(ID.y - CY, ID.z), psiIM = psiOf(-ID.y, -ID.z);
    beta.id = meshPhase(psiCI, PAIRS.R.cs, Z.idler, beta.cs);
    beta.R = meshPhase(psiIM, Z.idler, PAIRS.R.m, beta.id);
    const angles = (th) => ({
      in: th,
      cs: beta.cs - th * Z.in / Z.cs,
      1: beta[1] + th / ratio('1'), 2: beta[2] + th / ratio('2'), 3: beta[3] + th / ratio('3'), 5: beta[5] + th / ratio('5'),
      id: beta.id + th * (Z.in / Z.cs) * (PAIRS.R.cs / Z.idler),
      R: beta.R - th / ratio('R'),
    });
    const lockedMain = (th, g) => (g === '4' ? th : g === 'R' ? -th / ratio('R') : th / ratio(g));

    /* ---------- DOM של הלוח ---------- */
    const $ = (id) => document.getElementById(id);
    const posBtns = [...document.querySelectorAll('.gb-pos')];
    const knob = $('gbKnob');
    const drive = $('drive');
    const setAccel = (rpm) => { if (!drive) return; drive.value = String(Math.round(clamp01((rpm - CFG.idle) / (CFG.limit - CFG.idle)) * 100)); drive.dispatchEvent(new Event('input')); };

    function say(msg, cls = '', secs = 0) { m.msg = msg; m.msgCls = cls; m.msgT = secs; }

    /* ---------- החלפת הילוך ---------- */
    const busy = () => !(m.stage === 'locked' || m.stage === 'neutral');
    function check(g) {
      if (g === 'N') return '';
      if (g === 'R' && m.v > 3) return 'כדי לשלב אחורי צריך לעצור. בהילוך אחורי אין סינכרון בהרבה תיבות, והוא נועד לשילוב בעמידה.';
      if (g !== 'R' && m.v < -3) return 'הרכב נוסע אחורה. עצרו לפני שמשלבים הילוך קדימה.';
      const n = rpmFor(m.v, g);
      if (n > CFG.red) return `הורדה ל${gearName(g)} תעלה את המנוע ל־${L(fmt(Math.round(n / 10) * 10))} סל"ד, מעבר לקו האדום (${L('6,000')}). ההחלפה נחסמה: האטו קודם.`;
      return '';
    }
    function lockTo(g) {
      m.gear = g; m.stage = g === 'N' ? 'neutral' : 'locked'; m.to = null; m.t = 0;
      if (g !== 'N') {
        let n = rpmFor(m.v, g);
        if (n < CFG.idle) { n = CFG.idle; m.v = kmhFor(n, g); }   // מתחת לסרק: המצמד מחליק עד שהרכב תופס מהירות
        m.rpm = n;
        m.mainOff = m.main - lockedMain(S.theta, g);
      }
    }
    function shift(g, { noSync = false } = {}) {
      if (busy()) { say('רגע, ההחלפה הקודמת עוד לא הסתיימה.', 'warn', 2); return false; }
      if (g === m.gear && !noSync) return false;
      const err = noSync ? '' : check(g);
      if (err) { say(err, 'warn', 5); return false; }
      m.from = m.gear; m.to = g; m.noSync = noSync; m.rpm0 = m.rpm;
      m.toHub = g === 'N' ? null : hubOf(g);
      m.fromHub = m.gear === 'N' ? null : hubOf(m.gear);
      say('');
      if (reduced() && !noSync) {            // "פחות תנועה": קופצים ישר למצב הסופי
        for (const k in m.sleeve) m.sleeve[k] = 0;
        if (m.toHub) { m.sleeve[m.toHub] = HUBS[m.toHub].gears[g]; m.plane = HUBS[m.toHub].col; }
        lockTo(g);
        return true;
      }
      m.stage = m.fromHub ? 'out' : (g === 'N' ? 'neutral' : 'select'); m.t = 0;
      if (m.stage === 'neutral') lockTo('N');
      return true;
    }
    function noSyncShift() {
      if (busy()) { say('רגע, ההחלפה הקודמת עוד לא הסתיימה.', 'warn', 2); return; }
      const g = m.gear === 'N' || m.gear === 'R' ? '1' : m.gear === '5' ? '4' : String(+m.gear + 1);
      shift(g, { noSync: true });
    }
    function command(cmd) {          // מצבי המפתח בשיעור: קפיצה ישירה למצב
      const presets = { N: ['N', CFG.idle, 0], 1: ['1', 3000], 4: ['4', 3000], R: ['R', 1500] };
      const [g, rpm, v] = presets[cmd] || [];
      if (!g) return;
      for (const k in m.sleeve) m.sleeve[k] = 0;
      if (g !== 'N') { m.sleeve[hubOf(g)] = HUBS[hubOf(g)].gears[g]; m.plane = HUBS[hubOf(g)].col; } else m.plane = 1;
      m.v = g === 'N' ? v : kmhFor(rpm, g); m.rpm = rpm;
      lockTo(g);
      m.rpm = rpm;
      setAccel(rpm);
      say('');
    }
    m.api = { shift, command, noSyncShift };

    posBtns.forEach((b) => b.addEventListener('click', () => shift(b.dataset.g)));
    $('gbClash')?.addEventListener('click', noSyncShift);
    addEventListener('keydown', (e) => {
      if (e.target.closest?.('input, textarea')) return;
      const k = e.key.toUpperCase();
      const g = k === '0' ? 'N' : k;
      if (['1', '2', '3', '4', '5', 'R', 'N'].includes(g) && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); shift(g); }
    });

    /* ---------- מבט קרוב על הסינכרון ---------- */
    const home = { target: new THREE.Vector3(), pos: new THREE.Vector3() };
    let camGoal = null;
    const closeBtn = $('gbClose');
    function hubInFocus() { return m.toHub || (m.gear !== 'N' ? hubOf(m.gear) : 'h12'); }
    function setClose(on) {
      m.closeup = on;
      closeBtn?.setAttribute('aria-pressed', String(on));
      if (closeBtn) closeBtn.textContent = on ? 'חזרה למבט הכללי' : 'הצג את הסינכרון מקרוב';
      if (on) {
        home.target.copy(controls.target); home.pos.copy(camera.position);
        const x = HUBS[hubInFocus()].x;
        camGoal = { target: V3(x, 0.02, 0), pos: V3(x + 0.55, 0.42, 1.35) };
      } else camGoal = { target: home.target.clone(), pos: home.pos.clone() };
    }
    closeBtn?.addEventListener('click', () => setClose(!m.closeup));

    /* ---------- סימולציה: סל"ד, מהירות ושלבי ההחלפה ---------- */
    let lastTheta = S.theta;
    const clashFlash = flash(0.001); root.add(clashFlash);
    function sim(dt) {
      const target = api.state.input * (CFG.limit - CFG.idle) + CFG.idle;
      const ease = (k) => 1 - Math.exp(-dt * k);
      const coast = () => { const dv = CFG.coast * dt; m.v = Math.abs(m.v) <= dv ? 0 : m.v - Math.sign(m.v) * dv; };
      m.t += dt;
      // בזמן ההחלפה (שניות ספורות) מהירות הנסיעה נשמרת; רק בניטרל הרכב מתגלגל ומאט
      switch (m.stage) {
        case 'locked': {
          const i = ratio(m.gear);
          m.rpm += (target - m.rpm) * ease(0.08 + 0.12 * i);
          m.rpm = Math.min(Math.max(m.rpm, CFG.idle), CFG.limit);
          m.v = kmhFor(m.rpm, m.gear);
          break;
        }
        case 'neutral':
          m.rpm += (CFG.idle - m.rpm) * ease(1.5); coast();
          break;
        case 'out': {
          const h = m.fromHub, side = HUBS[h].gears[m.from];
          m.sleeve[h] = side * (1 - smooth(0, 1, m.t / T.out));
          m.rpm += (CFG.idle - m.rpm) * ease(0.6);
          if (m.t >= T.out) { m.sleeve[h] = 0; m.t = 0; if (m.to === 'N') lockTo('N'); else m.stage = 'select'; }
          break;
        }
        case 'select': {
          const c0 = m.fromHub ? HUBS[m.fromHub].col : 1, c1 = HUBS[m.toHub].col;
          m.plane = c0 + (c1 - c0) * smooth(0, 1, m.t / T.select);
          m.rpm += (CFG.idle - m.rpm) * ease(0.6);
          if (m.t >= T.select) { m.t = 0; m.stage = m.noSync ? 'clash' : 'reach'; m.rpm0 = m.rpm; }
          break;
        }
        case 'reach': {
          m.sleeve[m.toHub] = HUBS[m.toHub].gears[m.to] * 0.5 * smooth(0, 1, m.t / T.reach);
         
          if (m.t >= T.reach) { m.t = 0; m.stage = 'sync'; m.rpm0 = m.rpm; }
          break;
        }
        case 'sync': {
         
          const goal = rpmFor(m.v, m.to);   // בעמידה החיכוך עוצר את גל המבוא (המצמד לחוץ)
          m.rpm = m.rpm0 + (goal - m.rpm0) * smooth(0, 1, m.t / T.sync);
          if (m.t >= T.sync) { m.rpm = goal; m.t = 0; m.stage = 'engage'; }
          break;
        }
        case 'engage': {
          m.sleeve[m.toHub] = HUBS[m.toHub].gears[m.to] * (0.5 + 0.5 * smooth(0, 1, m.t / T.engage));
          m.rpm = rpmFor(m.v, m.to);
          if (m.t >= T.engage) lockTo(m.to);
          break;
        }
        case 'clash': {
          // בלי סינכרון: השרוול רץ ישר אל שיני השילוב, בזמן שהגלגל מסתובב במהירות אחרת
          m.sleeve[m.toHub] = HUBS[m.toHub].gears[m.to] * 0.8 * smooth(0, 1, m.t / T.clash);
         
          if (m.t >= T.clash) { m.t = 0; m.stage = 'back'; m.clashFx = 1; say('חריקה: הסינכרון לא השווה מהירויות. כך מרגישה טבעת סינכרון שחוקה: ההילוך חורק ולא נכנס.', 'hot', 6); }
          break;
        }
        case 'back': {
          const k = m.t / T.back, side = HUBS[m.toHub].gears[m.to];
          m.sleeve[m.toHub] = side * (0.8 * (1 - smooth(0.2, 1, k)) + 0.03 * Math.sin(m.t * 70) * (1 - k));
          m.rpm += (CFG.idle - m.rpm) * ease(0.6);
          if (m.t >= T.back) { m.sleeve[m.toHub] = 0; lockTo('N'); }
          break;
        }
      }
      if (m.msgT > 0) { m.msgT -= dt; if (m.msgT <= 0) m.msg = ''; }
    }

    /* ---------- ציור הלוח ---------- */
    const ui = { kmh: $('gbKmh'), back: $('gbBack'), gear: $('gbGear'), rpm: $('gbRpm'), needle: $('gbNeedle'), status: $('gbStatus'),
      barG: $('gbBarG'), barM: $('gbBarM'), syncG: $('gbSyncG'), syncM: $('gbSyncM') };
    const setText = (el, t) => { if (el && el.textContent !== t) el.textContent = t; };
    const STAGE_TXT = {
      neutral: () => 'ניטרל: אף גלגל לא נעול לגל הראשי.',
      out: () => `המזלג מושך את השרוול החוצה מ${gearName(m.from)} (המצמד לחוץ).`,
      select: () => 'ניטרל: הידית עוברת בין המסלולים. סיכות הנעילה ההדדית נועלות את שני המוטות האחרים.',
      reach: () => `סינכרון: השרוול לוחץ את הטבעת אל הקונוס של ${gearName(m.to)}.`,
      sync: () => `סינכרון: החיכוך משווה את מהירות הגלגל למהירות הגל הראשי.`,
      engage: () => 'שילוב: המהירויות שוות, והשיניים של השרוול מחליקות על שיני השילוב.',
      locked: () => `נעול: ${gearName(m.gear)}${m.gear === '4' ? ' (ישיר: גל המבוא נעול לגל הראשי)' : ''}.`,
      clash: () => 'שילוב בלי סינכרון: השרוול רץ אל שיני השילוב...',
      back: () => 'חריקה: הסינכרון לא השווה מהירויות.',
    };
    function drawUi() {
      const shown = m.stage === 'locked' ? m.gear : 'N';
      setText(ui.kmh, fmt(Math.abs(m.v)));
      if (ui.back) ui.back.hidden = !(m.v < -0.3);
      setText(ui.gear, shown);
      ui.gear?.classList.toggle('busy', busy());
      setText(ui.rpm, fmt(Math.round(m.rpm / 10) * 10));
      const a = -120 + 240 * clamp01(m.rpm / CFG.gaugeMax);
      ui.needle?.setAttribute('transform', `rotate(${a.toFixed(1)} 100 92)`);
      ui.rpm?.parentElement.classList.toggle('red', m.rpm >= CFG.red);
      const txt = m.msg || STAGE_TXT[m.stage]();
      setText(ui.status, txt);
      if (ui.status) ui.status.className = 'gb-status ' + (m.msg ? m.msgCls : m.stage === 'back' ? 'hot' : '');
      // שני מדי הסינכרון: גלגל ההילוך (צד המנוע) מול הגל הראשי (צד הגלגלים), באותן יחידות (סל"ד)
      const g = m.to && m.to !== 'N' ? m.to : m.gear !== 'N' ? m.gear : null;
      const nG = g ? m.rpm / ratio(g) * (g === 'R' ? -1 : 1) : 0;
      const nM = outRpm(m.v);
      const scale = Math.max(800, Math.abs(nG), Math.abs(nM)) * 1.1;
      if (ui.barG) ui.barG.style.width = `${(100 * Math.abs(nG) / scale).toFixed(1)}%`;
      if (ui.barM) ui.barM.style.width = `${(100 * Math.abs(nM) / scale).toFixed(1)}%`;
      setText(ui.syncG, g ? fmt(Math.round(Math.abs(nG))) : '—');
      setText(ui.syncM, fmt(Math.round(Math.abs(nM))));
      // הבורר: הידית לפי המוט שזז, והכפתור הלחוץ לפי ההילוך
      const cols = [23, 75, 127], rows = [22, 63, 104];
      const hub = m.toHub || (m.gear !== 'N' ? hubOf(m.gear) : null) || m.fromHub;
      const off = hub ? m.sleeve[hub] : 0;
      const cx = m.plane <= 1 ? cols[0] + (cols[1] - cols[0]) * m.plane : cols[1] + (cols[2] - cols[1]) * (m.plane - 1);
      knob?.setAttribute('cx', cx.toFixed(1));
      knob?.setAttribute('cy', (rows[1] - off * (rows[1] - rows[0])).toFixed(1));
      knob?.classList.toggle('hot', m.stage === 'back');
      posBtns.forEach((b) => {
        const on = b.dataset.g === shown && !busy();
        if (b.getAttribute('aria-pressed') !== String(on)) b.setAttribute('aria-pressed', String(on));
      });
    }

    /* ---------- pose ---------- */
    function pose(theta, dt, s) {
      sim(dt);
      s.rate = m.rpm;                                 // גל המבוא מסתובב בסל"ד המנוע (המשתנה היחיד שמסובב את הגלים)
      const a = angles(theta);
      inputG.rotation.x = a.in * D2R;
      counter.rotation.x = a.cs * D2R;
      for (const g of ['1', '2', '3', '5', 'R']) free[g].rotation.x = a[g] * D2R;
      idler.rotation.x = a.id * D2R;
      // הגל הראשי: נעול ל־theta כשהילוך משולב; אחרת לפי מהירות הנסיעה
      if (m.stage === 'locked') m.main = lockedMain(theta, m.gear) + m.mainOff;
      else if (s.playing) m.main += outRpm(m.v) * 6 * dt / s.slow;
      mainG.rotation.x = m.main * D2R;
      // שרוולים, מזלגות ומוטות זזים יחד; טבעת הסינכרון נלחצת רק בחצי הראשון של המהלך
      for (const [k, H] of Object.entries(HUBS)) {
        const o = m.sleeve[k];
        hubs[k].sleeve.position.x = H.x + o * SLEEVE_TRAVEL;
        for (const side of [-1, 1]) {
          const push = side === Math.sign(o) ? Math.min(Math.abs(o), 0.5) * 2 : 0;
          const r = hubs[k].rings[side];
          r.position.x = H.x + side * (0.088 + 0.012 * push);
        }
        rails[k].grp.position.x = o * SLEEVE_TRAVEL;
        const lift = 0.016 * Math.sin(Math.PI * clamp01(Math.abs(o)));
        rails[k].ball.position.y = RAIL_Y + 0.045 + lift;
        rails[k].spring.position.y = RAIL_Y + 0.065 + lift;
        rails[k].spring.scale.y = 0.14 - lift;
      }
      // נעילה הדדית: כשמוט אחד זז, הסיכות נדחפות לחריצים של שני האחרים
      const moved = (k) => Math.abs(m.sleeve[k]) > 0.02;
      pins[0].position.z = -0.08 + (moved('h34') ? 0.016 : moved('h12') || moved('h5R') ? -0.016 : 0);
      pins[1].position.z = 0.08 + (moved('h5R') ? -0.016 : moved('h12') || moved('h34') ? 0.016 : 0);
      // הדגשה: הזוג שמעביר כוח בצבע מלא, השאר חיוורים
      const act = m.stage === 'locked' ? m.gear : null;
      for (const [key, p] of Object.entries(pairs)) {
        const on = act && act !== '4' && (key === act || key === 'K');
        p.mats.forEach((x) => { x.mesh.material = on ? x.on : x.off; });
        if (p.label) p.label.material.opacity = on ? 1 : 0.55;
      }
      kLabel.material.opacity = act && act !== '4' ? 1 : 0.55;
      label4.material.opacity = act === '4' ? 1 : 0.35;
      // מסלול הכוח
      const dTh = theta - lastTheta; lastTheta = theta;
      for (const [g, st] of Object.entries(streams)) {
        const vis = pathOn && act === g;
        st.mat.opacity = vis ? 0.95 : 0;
        if (vis) st.advance(Math.abs(dTh) / 1800);
      }
      // חריקה: הבזק בשיני השילוב
      if (m.clashFx > 0) {
        m.clashFx = Math.max(0, m.clashFx - dt * 1.4);
        const H = HUBS[m.toHub || 'h12'];
        clashFlash.position.set(H.x + (H.gears[m.to] || 1) * 0.12, 0.13, 0.05);
        clashFlash.scale.setScalar(0.001 + 0.42 * Math.sin(Math.PI * m.clashFx) * (0.8 + 0.2 * Math.sin(m.t * 60)));
      } else clashFlash.scale.setScalar(0.001);
      // מעבר מצלמה במבט הקרוב
      if (camGoal) {
        const k = 1 - Math.exp(-dt * 4);
        controls.target.lerp(camGoal.target, k); camera.position.lerp(camGoal.pos, k);
        if (controls.target.distanceTo(camGoal.target) < 0.003 && camera.position.distanceTo(camGoal.pos) < 0.003) camGoal = null;
      }
      drawUi();
    }

    return {
      root,
      pose,
      command,
      setLayer(key, on) {
        if (key === 'path') pathOn = on;
        if (key === 'case') casing.visible = on;
      },
      callouts: [
        { n: 1, name: 'גל מבוא', at: (v) => v.set(-1.78, 0.06, 0) },
        { n: 2, name: 'גל נגדי', at: (v) => v.set(-0.72, CY + 0.06, 0) },
        { n: 3, name: 'גל ראשי', at: (v) => v.set(-0.72, 0.055, 0) },
        { n: 4, name: 'גל מוצא: המשך הגל הראשי', short: 'גל מוצא', at: (v) => v.set(1.17, 0.17, 0) },
        { n: 5, name: 'גלגל ביניים לאחור', short: 'גלגל ביניים', at: (v) => v.set(X.R, ID.y - 0.1, ID.z + 0.1) },
        { n: 6, name: 'רכזת סינכרון', at: (v) => v.set(HUBS.h12.x - 0.03, 0.105, 0.03) },
        { n: 7, name: 'שרוול', at: (v) => v.set(HUBS.h12.x + m.sleeve.h12 * SLEEVE_TRAVEL, -0.12, 0.08) },
        { n: 8, name: 'טבעת סינכרון', at: (v) => v.set(HUBS.h12.x + 0.09, -0.11, 0.04) },
        { n: 9, name: 'משטח קוני', at: (v) => v.set(X[1] - GW / 2 - 0.045, -0.1, 0.03) },
        { n: 10, name: 'שיני שילוב', at: (v) => v.set(X[2] + GW / 2 + 0.015, 0.11, 0.02) },
        { n: 11, name: 'מזלג הילוכים', short: 'מזלג', at: (v) => v.set(HUBS.h12.x + m.sleeve.h12 * SLEEVE_TRAVEL, 0.4, 0) },
        { n: 12, name: 'מוט הילוכים', at: (v) => v.set(0.6 + m.sleeve.h12 * SLEEVE_TRAVEL, RAIL_Y, 0) },
      ],
      readouts: [
        { label: 'הילוך', value: ({ s }) => (busy() ? { text: `מחליף ל${gearName(s.mech.to)}`, cls: 'hot' } : gearName(s.mech.stage === 'locked' ? s.mech.gear : 'N')) },
        { label: 'יחס העברה i', value: ({ s }) => (s.mech.stage === 'locked' ? L(fmt(ratio(s.mech.gear), 2)) + (s.mech.gear === '4' ? ' (ישיר)' : '') : '—') },
        { label: 'סל"ד כניסה n1', value: ({ s }) => L(fmt(Math.round(s.mech.rpm / 10) * 10)) },
        { label: 'סל"ד יציאה n2 = n1 / i', value: ({ s }) => (s.mech.stage === 'locked' ? L(fmt(Math.round(s.mech.rpm / ratio(s.mech.gear) / 10) * 10)) : '—') },
        { label: 'מומנט יציאה M2 = M1 · i · η', value: ({ s }) => (s.mech.stage === 'locked' ? L(`${fmt(CFG.M1 * ratio(s.mech.gear) * CFG.eta)} N·m`) : { text: 'אין (המצמד לחוץ או ניטרל)' }) },
        { label: 'מהירות', value: ({ s }) => (s.mech.v < -0.3 ? { text: `אחורה ${L(fmt(-s.mech.v))} קמ"ש`, cls: 'hot' } : `${L(fmt(s.mech.v))} קמ"ש`) },
        { label: 'כיוון סיבוב היציאה', value: ({ s }) => (s.mech.stage !== 'locked' ? '—' : s.mech.gear === 'R' ? { text: 'הפוך למנוע (אחורה)', cls: 'hot' } : { text: 'כמו המנוע (קדימה)', cls: 'on' }) },
        { label: 'הזוג שמעביר כוח', value: ({ s }) => { const g = s.mech.stage === 'locked' ? s.mech.gear : null; return !g ? '—' : g === '4' ? { text: 'אף זוג: גל המבוא נעול לגל הראשי', cls: 'on' } : g === 'R' ? `${L(`${PAIRS.R.cs} → ${Z.idler} → ${PAIRS.R.m}`)} (עם גלגל ביניים)` : L(`${PAIRS[g].cs} → ${PAIRS[g].m}`); } },
      ],
    };
  },
};
