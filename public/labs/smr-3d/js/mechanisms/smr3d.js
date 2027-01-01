/* =========================================================================
   מנגנון: הפעלת סוללת מתח גבוה, ממסרי SMR וטעינה מוקדמת, בתלת־ממד. מודל מקורי לאתר מוטיטק,
   כתוב במבנה של מנגנוני Inkworks (רישיון MIT).

   סוללה 360 V, קבלי המהפך 1 mF, נגד טעינה מוקדמת R (מחוון, 5–100 Ω, ברירת מחדל 40 Ω).
   באמת כל ההפעלה לוקחת כמה עשיריות שנייה. כאן היא מואטת ל־30 שניות (theta, 360°):
     0–40     כבוי: כל הממסרים פתוחים, הקבלים ריקים.
     40–90    נסגר ממסר המינוס (SMR-N, ב־40°).
     90–220   נסגר ממסר הטעינה המוקדמת (ב־90°): זרם קטן דרך הנגד, הקבלים נטענים לאט.
     220–290  המתח בקבלים קרוב למתח הסוללה: נסגר ממסר הפלוס (ב־220°), וממסר הטעינה המוקדמת נפתח (ב־255°).
     290–360  READY: הזרם לנסיעה עובר רק דרך שני הממסרים הראשיים.
   בתרחיש הטעינה המוקדמת תמיד נמשכת 130° (4.33τ). הזמן האמיתי, שתלוי בנגד, מוצג בגרף.
   הערכים לדוגמה בלבד.
   ========================================================================= */
import { mod } from 'inkworks/kit.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const VB = 360, CAP = 0.001, R_BAD = 0.05, R_LOOP = 0.5, I_DRIVE = 120;   // R_LOOP: מגעים, כבלים ופסים כשהממסר הראשי נסגר
const B = [0, 40, 90, 220, 290];
const T_N = 40, T_PRE = 90, T_P = 220, T_PRE_OFF = 255, TAU_DEG = 30;   // 1τ = 30° בתרחיש
const fmt = (x, d = 1) => x.toFixed(d).replace(/\.0+$/, '');
let curR = 40;

const phaseIdx = (phi) => (phi < 40 ? 0 : phi < 90 ? 1 : phi < 220 ? 2 : phi < 290 ? 3 : 4);
const nOn = (phi) => phi >= T_N;
const preOn = (phi) => phi >= T_PRE && phi < T_PRE_OFF;
const pOn = (phi) => phi >= T_P;
/** מתח הקבלים: טעינה מעריכית דרך הנגד, ואחרי סגירת ממסר הפלוס שווה למתח הסוללה. */
const vCap = (phi) => (phi < T_PRE ? 0 : pOn(phi) ? VB : VB * (1 - Math.exp(-(phi - T_PRE) / TAU_DEG)));
/** הזרם מהסוללה (A). */
function current(phi, R = curR) {
  if (!nOn(phi) || phi < T_PRE) return 0;
  if (!pOn(phi)) return (VB - vCap(phi)) / R;
  if (phi < 290) {
    // ברגע סגירת הפלוס נשאר הפרש קטן: זרם קצר שדועך מהר
    const dv = VB * Math.exp(-(T_P - T_PRE) / TAU_DEG);
    return (dv / R_LOOP) * Math.exp(-(phi - T_P) / 1.5);
  }
  return I_DRIVE * clamp((phi - 290) / 20);
}
const tauMs = (R = curR) => R * CAP * 1000;
/* הגרף בזמן אמיתי (ms, 0 = סגירת ממסר הטעינה המוקדמת). בטעינה המוקדמת 30° בתרחיש הם τ אחד, ולכן הקצב תלוי בנגד.
   בשאר השלבים 1° = 1 ms (לדוגמה). הנסיעה (מ־290°) לא בסולם הזמן: היא מצוירת בחלון נפרד. */
const msOf = (phi, R = curR) => (phi <= T_PRE ? phi - T_PRE : phi <= T_P ? ((phi - T_PRE) / TAU_DEG) * tauMs(R) : msOf(T_P, R) + (phi - T_P));
function drawRealTime(ctx, W, H, s) {
  const SANS = '"IBM Plex Sans Hebrew", "Segoe UI", Arial, sans-serif', MONO = '"IBM Plex Mono", Consolas, monospace';
  const INK = 'rgba(22,27,38,.85)', T0 = -100, T1 = 600, VMAX = 400, IMAX = 160;   // 200 V ו־80 A באותו גובה: שני הסולמות על אותם קווי רשת
  const L = 46, Rt = 46, top = 20, bot = 18, dw = Math.max(44, W * 0.14), x1 = W - Rt - dw - 10, d0 = W - Rt - dw, d1 = W - Rt;
  const X = (ms) => L + (x1 - L) * (ms - T0) / (T1 - T0), XD = (phi) => d0 + dw * (phi - 290) / 70;
  const Y = (f) => H - bot - (H - bot - top) * f;
  const text = (t, x, y, { al = 'center', c = INK, f = `600 12px ${SANS}`, dir = 'rtl' } = {}) => {
    ctx.font = f; ctx.textAlign = al; ctx.direction = dir; ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(248,249,251,.95)'; ctx.setLineDash([]);
    ctx.strokeText(t, x, y); ctx.fillStyle = c; ctx.fillText(t, x, y);
  };
  const line = (x0, y0, xx, yy, c, w = 1, dash = []) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.setLineDash(dash); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(xx, yy); ctx.stroke(); ctx.setLineDash([]); };
  ctx.clearRect(0, 0, W, H); ctx.textBaseline = 'middle';
  // רשת: מתח משמאל, זרם מימין
  for (const v of [0, 200, 400]) {
    line(L, Y(v / VMAX), x1, Y(v / VMAX), 'rgba(22,27,38,.18)'); line(d0, Y(v / VMAX), d1, Y(v / VMAX), 'rgba(22,27,38,.18)');
    text(`${v} V`, L - 5, Y(v / VMAX), { al: 'right', c: '#8a5a00', f: `600 12px ${MONO}`, dir: 'ltr' });
    text(`${v * IMAX / VMAX} A`, d1 + 5, Y(v / VMAX), { al: 'left', c: '#b42318', f: `600 12px ${MONO}`, dir: 'ltr' });
  }
  for (const ms of W < 520 ? [0, 200, 400] : [0, 100, 200, 300, 400, 500]) { line(X(ms), Y(0), X(ms), Y(0) + 4, INK); text(ms ? String(ms) : '0', X(ms), H - bot / 2 + 1, { f: `600 12px ${MONO}`, dir: 'ltr' }); }
  text('ms', x1, H - bot / 2 + 1, { al: 'right', f: `600 12px ${MONO}`, dir: 'ltr' });
  text('נסיעה', (d0 + d1) / 2, H - bot / 2 + 1);
  // הפסקה בציר הזמן לפני חלון הנסיעה
  for (const k of [0, 5]) line(x1 + k, Y(0) + 4, x1 + k + 5, Y(0) - 4, INK, 1.4);
  const tP = msOf(T_P);
  line(X(0), Y(0), X(0), top - 2, 'rgba(22,27,38,.45)', 1, [2, 3]); line(X(tP), Y(0), X(tP), top - 2, 'rgba(22,27,38,.45)', 1, [2, 3]);
  // העקומות: קו רציף למתח, מקווקו לזרם. אחרי READY הערכים נשארים עד סוף הציר
  const curve = (f, c, dash) => {
    ctx.strokeStyle = c; ctx.lineWidth = 2.4; ctx.setLineDash(dash); ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(X(T0), Y(0));
    for (let p = 0; p < 290; p += 0.5) { const x = X(msOf(p)), y = Y(f(p)); if (p === T_PRE) ctx.lineTo(x, Y(f(p - 0.5))); ctx.lineTo(x, y); }
    ctx.lineTo(x1, Y(f(289.9))); ctx.moveTo(d0, Y(f(290)));
    for (let p = 290; p <= 360; p += 2) ctx.lineTo(XD(p), Y(f(Math.min(p, 359.9))));
    ctx.stroke(); ctx.setLineDash([]);
  };
  curve((p) => vCap(p) / VMAX, C.V, []);
  curve((p) => current(p) / IMAX, C.I, [6, 4]);
  text('טעינה', X(0) - 3, 8, { al: 'right' });
  text('פלוס', X(tP) + 3, 8, { al: 'left' });
  const peak = VB / curR;
  text(`זרם, שיא \u2066${fmt(peak)} A\u2069`, X(0) + 26, Math.min(Y(peak / IMAX), Y(0.14)) - 1 - (peak > 40 ? -8 : 2), { al: 'left', c: '#b42318', f: `700 12px ${SANS}` });
  text(W < 520 ? 'מתח הקבלים' : 'מתח הקבלים, עד \u2066360 V\u2069', x1 - 3, Y(0.9) + 12, { al: 'right', c: '#8a5a00', f: `700 12px ${SANS}` });
  // הסמן
  const phi = mod(s.theta, 360), x = phi >= 290 ? XD(phi) : X(msOf(phi));
  line(x, top, x, Y(0), '#161b26', 1.6);
  ctx.fillStyle = '#161b26'; ctx.beginPath(); ctx.moveTo(x - 5, top - 1); ctx.lineTo(x + 5, top - 1); ctx.lineTo(x, top + 6); ctx.fill();
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.direction = 'inherit';
}

const C = { off: '#7b8494', neg: '#2f7de1', pre: '#d98e04', main: '#e5482f', ready: '#16a34a', V: '#d98e04', I: '#e5482f', hv: '#f97316' };

export default {
  id: 'smr3d',
  meta: {
    pageTitle: 'ממסרי SMR וטעינה מוקדמת בתלת־ממד',
    fig: 'איור 11',
    caption: 'סוללה 360 V · קבלי המהפך 1 mF · נגד טעינה מוקדמת לפי המחוון · ההפעלה מואטת: באמת היא לוקחת כמה עשיריות שנייה',
    title: 'איך מחברים <em>360 וולט</em> למהפך בלי לרתך את הממסרים',
    lede: 'בתוך הסוללה יש שלושה ממסרים: מינוס, פלוס ראשי וטעינה מוקדמת עם נגד. כשלוחצים על כפתור ההתנעה הם נסגרים בסדר קבוע. עקבו אחרי מתח הקבלים במהפך ואחרי הזרם.',
    titleBlock: { title: 'ממסרי SMR', dwg: 'HV-SMR-737913', scale: 'ללא קנה מידה' },
    alt: 'מודל תלת־ממדי של סוללת מתח גבוה עם תיבת ממסרים: ממסר מינוס, ממסר פלוס ראשי, ממסר טעינה מוקדמת עם נגד, כבלים כתומים למהפך, וקבל גדול בתוך המהפך שמתמלא כשהוא נטען',
    layout: 'sheet',
  },
  strings: {
    prevAria: 'חזרה לשלב הקודם', nextAria: 'מעבר לשלב הבא', stepping: 'עובר שלב',
    prev: 'שלב קודם', next: 'שלב הבא',
    time: 'זמן',
    valueText: (phase, deg) => `${phase}, קבלים ${Math.round(vCap(deg))} וולט`,
  },
  cycle: 360,
  start: 20,
  bounds: () => B,
  phases: [
    { name: 'כבוי', nick: 'כל הממסרים פתוחים', list: 'כבוי', short: 'כבוי', key: 'הסוללה מנותקת', color: C.off,
      text: 'הרכב כבוי. שלושת הממסרים פתוחים, והסוללה מנותקת משני הצדדים. בכבלים הכתומים ובמהפך אין מתח, והקבלים במהפך ריקים. זה גם המצב אחרי תאונה או כשה־HVIL מזהה מחבר פתוח.' },
    { name: 'ממסר מינוס', nick: 'SMR-N נסגר', list: 'מינוס', short: 'מינוס', key: 'צד אחד מחובר', color: C.neg,
      text: 'לחצו על כפתור ההתנעה. מחשב הסוללה מפעיל קודם את ממסר המינוס. עדיין אין זרם: המעגל פתוח בצד הפלוס. כשממסר נסגר בלי זרם, המגעים שלו לא נשחקים.' },
    { name: 'טעינה מוקדמת', nick: 'דרך הנגד', list: 'טעינה מוקדמת', short: 'טעינה', key: 'הקבלים נטענים לאט', color: C.pre,
      text: 'נסגר ממסר הטעינה המוקדמת, שמחובר בטור לנגד. קבלים ריקים מתנהגים כמו קצר: בלי הנגד היה עובר זרם הלם של אלפי אמפרים שמרתך את המגעים. הנגד מגביל את הזרם ל־U ÷ R, והקבלים נטענים בהדרגה. אחרי בערך 3τ (τ = R·C) המתח בהם כבר 95% ממתח הסוללה.' },
    { name: 'ממסר פלוס', nick: 'SMR-P נסגר', list: 'פלוס', short: 'פלוס', key: 'בלי זרם הלם', color: C.main,
      text: 'כשמתח הקבלים קרוב למתח הסוללה, נסגר ממסר הפלוס הראשי. ההפרש קטן, ולכן הזרם בסגירה קטן וקצר מאוד. מיד אחר כך ממסר הטעינה המוקדמת נפתח: הנגד לא בנוי לזרם של נסיעה. אם המתח לא עולה בזמן (קצר במהפך או נגד שרוף), המחשב לא סוגר את הפלוס ורושם תקלה.' },
    { name: 'READY', nick: 'מוכן לנסיעה', list: 'READY', short: 'READY', key: 'שני הממסרים הראשיים', color: C.ready,
      text: 'נורית READY דולקת. הזרם לנסיעה עובר רק דרך ממסר המינוס וממסר הפלוס הראשי. כשמכבים את הרכב שניהם נפתחים, והקבלים נפרקים דרך נגד פריקה במהפך. לכן לפני עבודה מנתקים, מחכים את הזמן שהיצרן קובע, ומודדים שאין מתח.' },
  ],
  instances: { count: 1, label: 'סוללה', short: 'סוללה', offset: [0] },
  driver: {
    inputLabel: 'נגד הטעינה המוקדמת',
    inputHint: 'נגד קטן: טעינה מהירה אבל זרם התחלתי גדול. נגד גדול: זרם קטן אבל טעינה איטית. ראו בגרף: ציר הזמן אמיתי.',
    input: (40 - 5) / 95,
    start: 40,
    target: (x) => 5 + 95 * x,
    inputFormat: (x) => `${Math.round(5 + 95 * x)} Ω`,
    inertia: 20,
    degPerSec: () => 12,
  },
  speeds: [4, 2, 1],
  speed: 1,
  gauge: { max: 400, red: 380, minor: 20, major: 100, tick: (v) => v, label: 'V מתח הקבלים', unit: 'V',
    value: (s) => vCap(mod(s.phi[0], 360)), readout: (v) => Math.round(v) },
  chart: {
    label: 'מתח וזרם',
    aria: 'גרף מתח הקבלים והזרם מהסוללה בזמן אמיתי, באלפיות שנייה. כשמקטינים את הנגד, המתח עולה מהר יותר והזרם ההתחלתי גדול יותר',
    note: 'הזמן בגרף אמיתי, באלפיות שנייה (ms), ואפס הוא הרגע שבו נסגר ממסר הטעינה המוקדמת. כתום: מתח הקבלים, הסולם משמאל. אדום מקווקו: הזרם מהסוללה, הסולם מימין, אותו סולם לכל הגרף. שנו את הנגד: נגד קטן טוען מהר ובזרם גדול, נגד גדול טוען לאט ובזרם קטן. זרם הנסיעה, 120 אמפר לדוגמה, מצויר בחלון נפרד בלי סולם זמן. כדי לזוז בזמן השתמשו במחוון הזמן.',
    key: [{ label: 'מתח הקבלים', color: C.V }, { label: 'זרם', color: C.I, dash: true }],
    draw: drawRealTime,
  },
  layers: [{ key: 'box', label: 'מארזים', on: true }, { key: 'flow', label: 'זרם', on: true }],
  view: { target: [0, 0.1, 0.1], dir: [0.15, 1.1, 1.3], radius: 1.25, radiusCompact: 1.6, radiusFigure: 0.78, minDist: 0.8, maxDist: 12,
    box: [[-1.3, 0, -0.45], [1.35, 0.45, 0.65]] },
  compactCallouts: [1, 2, 3, 6],
  keyStates: [
    { at: 20, label: 'כבוי' },
    { at: 70, label: 'ממסר מינוס' },
    { at: 130, label: 'טעינה מוקדמת' },
    { at: 240, label: 'ממסר פלוס' },
    { at: 330, label: 'READY' },
  ],
  formula: ({ s }) => {
    const phi = mod(s.phi[0], 360), p = phaseIdx(phi), R = Math.round(curR);
    const lines = [
      'U<sub>cap</sub> = 0 V · I = 0',
      'I = 0 (המעגל פתוח בצד הפלוס)',
      `I = (U<sub>bat</sub> − U<sub>cap</sub>) ÷ R = (360 − ${Math.round(vCap(phi))}) ÷ ${R} = ${fmt(current(phi))} A · τ = R·C = ${R} × 1 mF = ${fmt(tauMs())} ms`,
      `ΔU = 360 − ${Math.round(vCap(Math.min(phi, T_P - 0.01)))} = ${Math.round(VB - vCap(Math.min(phi, T_P - 0.01)))} V · בלי נגד: I = 360 ÷ 0.05 = 7200 A`,
      `I = ${Math.round(current(phi))} A דרך SMR-P ו־SMR-N`,
    ];
    return { html: `<span dir="ltr" class="formula">${lines[p]}</span>` };
  },

  build(kit) {
    const { THREE, part, ghost, toon, M, stream, scene, flash } = kit;
    const root = new THREE.Group();
    scene.add(root);
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const Y = 0.2;   // גובה הכבלים והמגעים

    /* ---------- הסוללה ---------- */
    const box = new THREE.Group();
    root.add(box);
    const mods = [];
    for (let i = 0; i < 6; i++) {
      const m = part(new THREE.BoxGeometry(0.22, 0.12, 0.3), toon('#a9c7dc'), { edges: 30 });
      m.position.set(-1.15 + (i % 3) * 0.25, 0.06, i < 3 ? 0.17 : -0.17);
      root.add(m);
      mods.push(m);
    }
    const tray = ghost(new THREE.BoxGeometry(0.85, 0.22, 0.8));
    tray.position.set(-0.9, 0.11, 0);
    box.add(tray);
    const BATN = V3(-0.5, Y, -0.2), BATP = V3(-0.5, Y, 0.2);
    for (const [p, col] of [[BATN, '#1f2937'], [BATP, '#dc2626']]) {
      const post = part(new THREE.CylinderGeometry(0.025, 0.025, 0.08, 16), toon(col));
      post.position.set(p.x, p.y - 0.04, p.z);
      root.add(post);
    }

    /* ---------- תיבת הממסרים ---------- */
    const jb = ghost(new THREE.BoxGeometry(0.85, 0.32, 0.95));
    jb.position.set(-0.0, 0.16, 0.12);
    box.add(jb);

    /** ממסר: גוף (סליל) ומעליו שני מגעים קבועים וגשר נע שיורד כשהסליל מופעל. */
    function relay(x, z, colOff = '#c3ccd8') {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      root.add(g);
      const mat = toon(colOff);
      g.add(part(new THREE.BoxGeometry(0.16, 0.13, 0.12), mat, { edges: 30 }).translateY(0.075));
      for (const dx of [-0.05, 0.05]) {
        const c = part(new THREE.CylinderGeometry(0.018, 0.018, 0.05, 12), M.copper);
        c.position.set(dx, Y - 0.025 + 0.0, 0);
        g.add(c);
      }
      const bar = part(new THREE.BoxGeometry(0.15, 0.018, 0.04), M.copper, { edges: 20 });
      g.add(bar);
      const sp = flash(0.12);
      sp.position.set(0, Y + 0.01, 0);
      sp.visible = false;
      g.add(sp);
      return { g, mat, bar, sp, x, z, a: V3(x - 0.05, Y, z), b: V3(x + 0.05, Y, z) };
    }
    const smrN = relay(0.02, -0.2);
    const smrP = relay(0.05, 0.2);
    const smrPre = relay(-0.12, 0.45);
    // נגד הטעינה המוקדמת: גוף קרמי עם פסי צבע
    const resG = new THREE.Group();
    resG.position.set(0.12, Y, 0.45);
    root.add(resG);
    const resMat = toon('#ffffff');
    resG.add(part(new THREE.CylinderGeometry(0.028, 0.028, 0.12, 16).rotateZ(Math.PI / 2), resMat));
    [-0.03, 0, 0.03].forEach((dx, i) => {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0295, 0.0295, 0.01, 16).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: ['#d98e04', '#7c3aed', '#161b26'][i] }));
      band.position.x = dx;
      resG.add(band);
    });

    /* ---------- כבלים ---------- */
    const cableMat = toon(C.hv);
    const busMat = M.copper;
    function wire(pts, mat = busMat, r = 0.012) {
      const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.05);
      root.add(part(new THREE.TubeGeometry(curve, pts.length * 12, r, 8), mat, { edges: false }));
      return pts;
    }
    const INVN = V3(0.75, Y, -0.2), INVP = V3(0.75, Y, 0.2);
    const A = V3(-0.25, Y, 0.2), Bn = V3(0.32, Y, 0.2);
    const pathNeg = [INVN, V3(0.42, Y, -0.2), smrN.b, smrN.a, V3(-0.3, Y, -0.2), BATN];
    wire([BATN, V3(-0.3, Y, -0.2), smrN.a]);
    wire([smrN.b, V3(0.42, Y, -0.2), INVN], cableMat, 0.02);
    wire([BATP, A, smrP.a]);
    wire([smrP.b, Bn]);
    wire([Bn, V3(0.5, Y, 0.2), INVP], cableMat, 0.02);
    wire([A, V3(-0.25, Y, 0.45), smrPre.a]);
    wire([smrPre.b, V3(0.04, Y, 0.45)]);
    wire([V3(0.2, Y, 0.45), V3(0.32, Y, 0.45), Bn]);
    // כבלים כתומים ארוכים למהפך (המשך)
    wire([INVN, V3(0.9, Y, -0.2)], cableMat, 0.02);
    wire([INVP, V3(0.9, Y, 0.2)], cableMat, 0.02);

    /* ---------- המהפך והקבל ---------- */
    const inv = ghost(new THREE.BoxGeometry(0.5, 0.36, 0.7));
    inv.position.set(1.1, 0.18, 0);
    box.add(inv);
    const capShell = part(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 32, 1, true), M.glass, { edges: false });
    capShell.position.set(1.1, 0.16, 0);
    root.add(capShell);
    root.add(part(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 32), M.glass, { edges: 40, outline: true }).translateX(1.1).translateY(0.16));
    const fillMat = toon(C.V);
    const fill = part(new THREE.CylinderGeometry(0.115, 0.115, 1, 32).translate(0, 0.5, 0), fillMat, { edges: false, outline: false });
    fill.position.set(1.1, 0.02, 0);
    root.add(fill);
    for (const z of [-0.2, 0.2]) {
      const t = part(new THREE.CylinderGeometry(0.012, 0.012, 0.15, 8).rotateX(Math.PI / 2), M.copper);
      t.position.set(1.0, Y, z * 0.6);
      root.add(t);
    }
    wire([V3(0.9, Y, -0.2), V3(1.0, Y, -0.12)]);
    wire([V3(0.9, Y, 0.2), V3(1.0, Y, 0.12)]);
    // נורית READY
    const lampMat = new THREE.MeshBasicMaterial({ color: '#d1d5db' });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), lampMat);
    lamp.position.set(1.1, 0.42, 0.25);
    root.add(lamp);
    root.add(part(new THREE.CylinderGeometry(0.04, 0.045, 0.03, 16), M.dark).translateX(1.1).translateY(0.39).translateZ(0.25));

    /* ---------- זרימות ---------- */
    const flow = new THREE.Group();
    root.add(flow);
    const sPre = stream([BATP, A, V3(-0.25, Y, 0.45), smrPre.a, smrPre.b, V3(0.2, Y, 0.45), V3(0.32, Y, 0.45), Bn, V3(0.5, Y, 0.2), INVP, V3(1.0, Y, 0.12)].map((v) => v.clone().setY(Y + 0.03)), new THREE.Color(C.I), { count: 26, size: 5, parent: flow });
    const sMain = stream([BATP, A, smrP.a, smrP.b, Bn, V3(0.5, Y, 0.2), INVP, V3(1.0, Y, 0.12)].map((v) => v.clone().setY(Y + 0.03)), new THREE.Color(C.I), { count: 26, size: 5, parent: flow });
    const sNeg = stream([V3(1.0, Y, -0.12), ...pathNeg].map((v) => v.clone().setY(Y + 0.03)), new THREE.Color(C.neg), { count: 26, size: 5, parent: flow });

    const ON = new THREE.Color('#2f7de1'), OFF = new THREE.Color('#c3ccd8');
    const HOT = new THREE.Color('#fb923c'), CER = new THREE.Color('#ffffff');
    const LAMP_ON = new THREE.Color('#16a34a'), LAMP_OFF = new THREE.Color('#d1d5db');
    let last = null;
    function setRelay(r, on, phi, tClose) {
      r.mat.color.copy(on ? ON : OFF);
      r.bar.position.set(0, on ? Y + 0.009 : Y + 0.05, 0);
      // ניצוץ קצר רק בממסר שנסגר על זרם גדול (לא אמור לקרות; כאן לא מוצג)
      r.sp.visible = false;
    }
    function pose(theta, dt, state) {
      if (state && Number.isFinite(state.rate)) curR = Math.round(state.rate);
      const phi = mod(theta, 360), p = phaseIdx(phi);
      const step = last == null || Math.abs(theta - last) > 180 ? 0 : theta - last;
      last = theta;
      const k = Math.abs(step) || (state && state.playing ? 0 : 0);
      setRelay(smrN, nOn(phi), phi, T_N);
      setRelay(smrPre, preOn(phi), phi, T_PRE);
      setRelay(smrP, pOn(phi), phi, T_P);
      const v = vCap(phi), i = current(phi);
      fill.scale.y = Math.max(0.001, 0.27 * v / VB);
      fill.visible = v > 2;
      // הנגד מתחמם כשעובר בו זרם
      resMat.color.copy(CER).lerp(HOT, preOn(phi) ? clamp(i / 15) : 0);
      lampMat.color.copy(phi >= 260 ? LAMP_ON : LAMP_OFF);
      const sp = (amps) => (k * 0.0006 + 0.004 * (state && state.playing ? 1 : 0)) * clamp(amps / 10, 0.15, 3);
      const preI = preOn(phi) && !pOn(phi) ? i : 0;
      const mainI = pOn(phi) ? i : 0;
      sPre.advance(preI > 0.05 ? sp(preI) : 0); sPre.mat.opacity = preI > 0.05 ? 0.95 : 0;
      sMain.advance(mainI > 0.5 ? sp(mainI / 10) : 0); sMain.mat.opacity = mainI > 0.5 ? 0.95 : 0;
      const any = preI > 0.05 || mainI > 0.5;
      sNeg.advance(any ? sp(Math.max(preI, mainI / 10)) : 0); sNeg.mat.opacity = any ? 0.95 : 0;
    }

    return {
      root,
      pose,
      setLayer(key, on) {
        if (key === 'box') box.visible = on;
        if (key === 'flow') flow.visible = on;
      },
      callouts: [
        { n: 1, name: 'ממסר מינוס (SMR-N)', at: (v) => v.set(smrN.x, 0.14, smrN.z) },
        { n: 2, name: 'ממסר פלוס ראשי (SMR-P)', at: (v) => v.set(smrP.x, 0.14, smrP.z) },
        { n: 3, name: 'ממסר טעינה מוקדמת', at: (v) => v.set(smrPre.x, 0.14, smrPre.z) },
        { n: 4, name: 'נגד הטעינה המוקדמת', at: (v) => v.set(0.12, Y + 0.03, 0.45) },
        { n: 5, name: 'מודולי הסוללה (360 V)', at: (v) => v.set(-0.9, 0.12, 0.17) },
        { n: 6, name: 'הקבל במהפך', at: (v) => v.set(1.1, 0.31, 0) },
        { n: 7, name: 'כבלי מתח גבוה (כתום)', at: (v) => v.set(0.6, Y + 0.02, 0.2) },
        { n: 8, name: 'נורית READY', at: (v) => v.copy(lamp.position) },
      ],
      readouts: [
        { label: 'שלב', value: ({ phi }) => ['כבוי', 'ממסר מינוס', 'טעינה מוקדמת', 'ממסר פלוס', 'READY'][phaseIdx(phi)] },
        { label: 'SMR-N', value: ({ phi }) => (nOn(phi) ? 'סגור' : 'פתוח') },
        { label: 'טעינה מוקדמת', value: ({ phi }) => (preOn(phi) ? 'סגור' : 'פתוח') },
        { label: 'SMR-P', value: ({ phi }) => (pOn(phi) ? 'סגור' : 'פתוח') },
        { label: 'מתח הקבלים', value: ({ phi }) => `${Math.round(vCap(phi))} V` },
        { label: 'זרם', value: ({ phi }) => { const i = current(phi); return { text: `${i < 10 ? fmt(i) : Math.round(i)} A`, cls: phaseIdx(phi) === 2 && i > 20 ? 'hot' : '' }; } },
        { label: 'זרם התחלתי U÷R', value: () => `${fmt(VB / curR)} A` },
        { label: 'τ = R·C', value: () => `${fmt(tauMs())} ms (95% אחרי ${Math.round(3 * tauMs())} ms)` },
      ],
    };
  },
};

export { vCap, current, msOf, drawRealTime };
