/* =========================================================================
   מנגנון: טעינה מהירה בזרם ישר (DC) דרך מחבר CCS2, בתלת־ממד. מודל מקורי לאתר מוטיטק,
   כתוב במבנה של מנגנוני Inkworks (רישיון MIT).

   התרחיש (המשתנה היחיד theta = זמן, 12° = דקה, 360° = 30 דקות):
     0–20      מחברים את התקע: נעילה, PP ו־CP, בדיקת בידוד, תקשורת בין הרכב לעמדה.
     20–40     המגענים נסגרים והזרם עולה.
     40–Ttaper הספק מרבי: מוגבל ע"י העמדה (350 kW), הכבל (500 A) או הרכב (260 kW).
     Ttaper–Tstop הסוללה מתמלאת, והרכב מבקש פחות זרם.
     Tstop–360 80%: הזרם נעצר, המגענים נפתחים, התקע משתחרר.
   מה יוצא מזה: סוללה 400 V: הכבל מגביל, 500 A, כ־184–204 kW. סוללה 800 V: הרכב מגביל, 260 kW, כ־350–325 A.
   גבולות העמדה (500 A, 350 kW): דרגה HPC350 של CharIN. השאר לדוגמה בלבד: בכל רכב ובכל עמדה הם שונים.
   ========================================================================= */
import { D2R, mod } from 'inkworks/kit.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const E_KWH = 80, I_MAX = 500, P_CH = 350, P_CAR = 260, SOC0 = 0.1, SOC_END = 0.8, DPM = 12;
const HOME_A = 16;                                // שקע ביתי בישראל
const vnomOf = (x) => 400 + 400 * x;

/** טבלת הטעינה לכל 0.25°: מצב טעינה, מתח, זרם, הספק, אנרגיה, ומי מגביל. */
function makeTable(Vn) {
  const rows = [];
  let soc = SOC0, kwh = 0, tStop = 360, tTaper = null, pPeak = 0;
  const pcar = (s) => P_CAR * (s < 0.5 ? 1 : clamp(1 - ((s - 0.5) / 0.3) * 0.72, 0.28, 1));
  for (let i = 0; i <= 1441; i++) {
    const t = i * 0.25, dtm = 0.25 / DPM;
    const V = Vn * (0.9 + 0.2 * soc);
    let P = 0, lim = '';
    if (t >= 20 && soc < SOC_END) {
      const ramp = clamp((t - 20) / 20);
      const pCable = (I_MAX * V) / 1000, pc = pcar(soc);
      const m = Math.min(P_CH, pCable, pc);
      lim = m === P_CH ? 'העמדה (350 kW)' : m === pCable ? 'הכבל (500 A)' : 'הרכב (מצב הסוללה)';
      P = m * ramp;
    }
    if (soc >= SOC_END && tStop === 360) tStop = Math.min(t, 345);
    if (t > 40) { if (P > pPeak) pPeak = P; if (tTaper == null && P < 0.96 * pPeak) tTaper = t; }
    const I = (P * 1000) / V, car = pcar(soc);
    soc = Math.min(1, soc + (P * dtm) / 60 / E_KWH);
    kwh += (P * dtm) / 60;
    rows.push({ t, soc, V, P, I, kwh, lim, car });
  }
  tTaper = Math.max(60, Math.min(tTaper ?? tStop - 40, tStop - 20));
  const peak = (k) => Math.round(Math.max(...rows.map((r) => r[k])));
  return { rows, tStop, tTaper, maxI: peak('I'), maxP: peak('P') };
}
let curV = vnomOf(0), T = makeTable(curV);
const rowAt = (phi) => T.rows[Math.round(mod(phi, 360) * 4)];

const C = { plug: '#7b8494', start: '#d98e04', max: '#e5482f', taper: '#2f7de1', done: '#16a34a',
  I: '#e5482f', P: '#d98e04', soc: '#16a34a', dcp: '#dc2626', dcm: '#1f2937', pe: '#65a30d', sig: '#7c3aed', ac: '#94a3b8', cool: '#38bdf8', hv: '#f97316' };

/* שני גרפים זה מעל זה עם סולם אמיתי: זרם (A) מול גבול הכבל, והספק (kW) מול גבול העמדה וגבול הרכב */
function drawLimits(ctx, W, H, s) {
  const SANS = '"IBM Plex Sans Hebrew", "Segoe UI", Arial, sans-serif', MONO = '"IBM Plex Mono", Consolas, monospace', INK = 'rgba(22,27,38,.85)';
  const L = 54, Rt = 8, top = 6, bot = 34, gap = 17, h = (H - top - bot - gap) / 2, n = T.rows.length - 2;
  const X = (t) => L + (W - L - Rt) * t / 360;
  const text = (t, x, y, { al = 'center', c = INK, f = `600 12px ${SANS}`, dir = 'rtl' } = {}) => {
    ctx.font = f; ctx.textAlign = al; ctx.direction = dir; ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(248,249,251,.95)'; ctx.setLineDash([]);
    ctx.strokeText(t, x, y); ctx.fillStyle = c; ctx.fillText(t, x, y);
  };
  const line = (x0, y0, x1, y1, c, w = 1, dash = []) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.setLineDash(dash); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.setLineDash([]); };
  ctx.clearRect(0, 0, W, H); ctx.textBaseline = 'middle';
  const panel = (y0, max, key, color, dark, unit, peak, limits) => {
    const Y = (v) => y0 + h - h * v / max;
    for (let m = 0; m <= 30; m += 5) line(X(m * DPM), y0, X(m * DPM), y0 + h, 'rgba(22,27,38,.10)');
    line(L, Y(0), W - Rt, Y(0), 'rgba(22,27,38,.5)');
    text('0', L - 5, Y(0), { al: 'right', f: `600 12px ${MONO}`, dir: 'ltr' });
    text(`${limits[0][0]} ${unit}`, L - 5, Y(limits[0][0]), { al: 'right', f: `600 12px ${MONO}`, dir: 'ltr' });
    for (const [v, name, dy] of limits) { line(L, Y(v), W - Rt, Y(v), '#475569', 1.4, [5, 4]); text(name, W - Rt - 2, Y(v) + dy, { al: 'right', c: '#334155' }); }
    if (key === 'P') {
      // גבול הרכב לא קבוע: הוא יורד כשהסוללה מתמלאת
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.4; ctx.setLineDash([5, 4]); ctx.beginPath();
      for (let t = 0; t < T.tStop; t += 1) { const q = T.rows[t * 4]; t ? ctx.lineTo(X(t), Y(q.car)) : ctx.moveTo(X(t), Y(q.car)); }
      ctx.stroke(); ctx.setLineDash([]); text('גבול הרכב', X(T.tTaper + 32), Y(P_CAR) + 3, { al: 'left', c: '#334155' });
    }
    ctx.strokeStyle = color; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; ctx.beginPath();
    for (let k = 0; k <= n; k += 2) { const r = T.rows[k]; k ? ctx.lineTo(X(r.t), Y(r[key])) : ctx.moveTo(X(r.t), Y(r[key])); }
    ctx.stroke();
    text(`${key === 'I' ? 'זרם' : 'הספק'} \u2066${peak} ${unit}\u2069`, X(48), Y(peak) + 10, { al: 'left', c: dark, f: `700 12px ${SANS}` });
  };
  panel(top, 540, 'I', C.I, '#b42318', 'A', T.maxI, [[I_MAX, 'גבול הכבל', 9]]);
  panel(top + h + gap, 378, 'P', C.P, '#8a5a00', 'kW', T.maxP, [[P_CH, 'גבול העמדה', -8]]);
  // ציר הזמן בדקות, ומתחתיו מצב הטעינה באותו רגע
  const y1 = top + 2 * h + gap;
  for (const m of [0, 10, 20, 30]) {
    const al = m === 30 ? 'right' : 'center', r = T.rows[m * DPM * 4];
    text(String(m), X(m * DPM), y1 + 9, { al, f: `600 12px ${MONO}`, dir: 'ltr' }); text(`${Math.round(r.soc * 100)}%`, X(m * DPM), y1 + 24, { al, c: '#166534', f: `600 12px ${MONO}`, dir: 'ltr' });
  }
  text('דקות', X(5 * DPM), y1 + 9); text('טעינה', X(5 * DPM), y1 + 24, { c: '#166534' });
  const x = X(mod(s.theta, 360));
  line(x, top, x, y1, '#161b26', 1.6); ctx.fillStyle = '#161b26'; ctx.beginPath(); ctx.moveTo(x - 5, top - 5); ctx.lineTo(x + 5, top - 5); ctx.lineTo(x, top + 2); ctx.fill();
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.direction = 'inherit';
}

export default {
  id: 'dccharge3d',
  meta: {
    pageTitle: 'טעינה מהירה בזרם ישר (CCS2) בתלת־ממד',
    fig: 'איור 08',
    caption: 'טעינת DC מהירה במחבר CCS2 · עמדה של 350 kW ו־500 A · 30 דקות מוצגות ב־30 שניות',
    title: 'כמה <em>זרם</em> נכנס לרכב בטעינה מהירה',
    lede: 'בטעינה מהירה המטען נמצא בעמדה, והזרם הישר נכנס ישר לסוללה דרך שני הפינים הגדולים של מחבר CCS2. הרכב מנהל את הטעינה: הוא מבקש מהעמדה כל רגע את הזרם שהסוללה יכולה לקבל.',
    titleBlock: { title: 'טעינת DC במחבר CCS2', dwg: 'EV-DC-737919', scale: 'ללא קנה מידה' },
    alt: 'מודל תלת־ממדי של טעינה מהירה: ארון מיישרים שמקבל זרם חילופין מהרשת, עמדת טעינה עם כבל בקירור נוזל, תקע CCS2 בשקע הרכב, יחידת ניתוק עם מגענים וסוללת מתח גבוה ברצפת הרכב, הגדלה של פני מחבר CCS2 עם תשעת המגעים, וחתך של הכבל לצד כבל של שקע ביתי',
    layout: 'sheet',
  },
  strings: {
    prevAria: 'חזרה לשלב הקודם', nextAria: 'מעבר לשלב הבא', stepping: 'עובר שלב',
    prev: 'שלב קודם', next: 'שלב הבא',
    time: 'זמן',
    valueText: (phase, deg) => `${phase}, דקה ${Math.round(deg / DPM)}`,
  },
  cycle: 360,
  start: 120,
  bounds: () => [0, 20, 40, T.tTaper, T.tStop],
  phases: [
    { name: 'חיבור ובדיקות', nick: 'עוד אין זרם', list: 'חיבור', short: 'חיבור', key: 'נעילה ותקשורת', color: C.plug,
      text: 'מכניסים את התקע. פין PP מודיע לרכב שתקע מחובר, והרכב נועל אותו. דרך פין CP העמדה והרכב מתחילים לדבר (בטעינת DC התקשורת דיגיטלית, על גבי קו ה־CP). העמדה בודקת את הבידוד של הכבל ושל הרכב. רק אחרי שהכול תקין עוברים לשלב הבא. בפיני ה־AC העליונים (L1, L2, L3, N) לא משתמשים בטעינת DC, ובתקע של עמדת DC הם בדרך כלל חסרים.' },
    { name: 'פתיחת הזרם', nick: 'המגענים נסגרים', list: 'פתיחה', short: 'פתיחה', key: 'הזרם עולה', color: C.start,
      text: 'הרכב סוגר את המגענים שמחברים את הסוללה לשקע, ומבקש מהעמדה זרם. העמדה מעלה את הזרם בהדרגה. בארון שליד העמדה מודולי מיישר הופכים את זרם החילופין מהרשת (400 V AC) לזרם ישר במתח של הסוללה.' },
    { name: 'הספק מרבי', nick: 'הגבול: עמדה, כבל או רכב', list: 'מרבי', short: 'מרבי', key: 'I = P ÷ V', color: C.max,
      text: 'הטעינה בהספק הכי גבוה. משהו תמיד מגביל: העמדה (350 kW), הכבל (500 A) או הרכב (260 kW בדוגמה). בסוללה של 400 V הכבל מגביל: 500 A × 400 V זה רק כ־200 kW. בסוללה של 800 V הכבל היה מאפשר כ־400 kW, ולכן הרכב מגביל: 260 kW, בזרם של כ־350 A בלבד. הזרם עובר בכבל עבה בקירור נוזל: נוזל קירור זורם סביב המוליכים ומוציא את החום.' },
    { name: 'הזרם יורד', nick: 'הסוללה מתמלאת', list: 'יורד', short: 'יורד', key: 'מעל 50%', color: C.taper,
      text: 'ככל שהסוללה מתמלאת, מערכת ניהול הסוללה (BMS) מבקשת פחות זרם, כדי לא להעמיס על התאים ולא לחמם אותם. לכן 10%–50% נטען מהר, ו־80%–100% לאט מאוד. זה דומה לטעינה בזרם קבוע ואחר כך במתח קבוע (CC-CV).' },
    { name: 'סיום', nick: '80%', list: 'סיום', short: 'סיום', key: 'המגענים נפתחים', color: C.done,
      text: 'הגענו ל־80%. הרכב מבקש זרם אפס, העמדה מורידה את הזרם, ורק אז המגענים נפתחים. אף פעם לא מנתקים מגעים תחת זרם גבוה: תיווצר קשת חשמלית. התקע משתחרר מהנעילה, ואפשר להוציא אותו.' },
  ],
  instances: { count: 1, label: 'טעינה', short: 'טעינה', offset: [0] },
  driver: {
    inputLabel: 'מתח הסוללה',
    inputHint: 'רוב הרכבים עם סוללה של כ־400 V. ברכבים חדשים יש 800 V. ב־400 V הכבל מגביל (500 A, כ־200 kW). ב־800 V מגביל הרכב: הזרם יורד לכ־350 A, ההספק עולה לכ־260 kW, והטעינה קצרה יותר.',
    input: 0,
    start: vnomOf(0),
    target: (x) => vnomOf(x),
    inputFormat: (x) => `${Math.round(vnomOf(x) / 50) * 50} V`,
    inertia: 4,
    degPerSec: () => 12,
  },
  speeds: [4, 2, 1],
  speed: 1,
  gauge: { max: 500, red: 450, minor: 25, major: 100, tick: (v) => v, label: 'A זרם DC', unit: 'A',
    value: (s) => rowAt(s.phi[0]).I, readout: (v) => Math.round(v) },
  chart: {
    label: 'זרם, הספק ומצב טעינה',
    aria: 'שני גרפים לאורך 30 דקות: למעלה הזרם, עם הגבול של הכבל, 500 אמפר. למטה ההספק, עם הגבול של העמדה, 350 קילוואט, ושל הרכב, 260 קילוואט. בסוללה של 400 וולט הזרם נוגע בגבול הכבל, ובסוללה של 800 וולט ההספק נוגע בגבול הרכב',
    note: 'למעלה הזרם, למטה ההספק. הקווים המקווקווים הם הגבולות. הקו המלא נוגע באחד מהם, והוא זה שמגביל. ב־400 V הזרם נוגע בגבול הכבל: 500 A, וההספק רק כ־200 kW. העבירו את המחוון ל־800 V: הזרם יורד לכ־350 A וההספק עולה ל־260 kW, גבול הרכב. הטעינה נגמרת כ־3 דקות מוקדם יותר. כשהסוללה מתמלאת, הרכב מוריד את הגבול שלו, והזרם יורד. כדי לזוז בזמן השתמשו במחוון הזמן.',
    key: [{ label: 'זרם', color: C.I }, { label: 'הספק', color: C.P }, { label: 'גבול', color: '#475569', dash: true }],
    draw: drawLimits,
  },
  layers: [{ key: 'zoom', label: 'הגדלות', on: true }, { key: 'body', label: 'גוף הרכב', on: true }, { key: 'flow', label: 'זרימה', on: true }],
  view: { target: [-0.9, 0.85, 0.2], dir: [1.2, 1.1, 7], radius: 1.75, radiusCompact: 2.3, radiusFigure: 1.45, minDist: 3, maxDist: 25,
    box: [[-3.3, 0, -0.8], [1.4, 2.4, 1.2]] },
  compactCallouts: [1, 3, 5, 9],
  keyStates: [
    { at: 10, label: 'חיבור ובדיקות' },
    { at: 30, label: 'המגענים נסגרים' },
    { at: 100, label: 'הספק מרבי' },
    { at: 250, label: 'הזרם יורד' },
  ],
  formula: ({ s }) => {
    const r = rowAt(s.phi[0]);
    const k = Math.round(r.I / HOME_A);
    return { html: `<span dir="ltr" class="formula">I = P ÷ V = ${Math.round(r.P * 1000).toLocaleString('en-US')} W ÷ ${Math.round(r.V)} V = ${Math.round(r.I)} A <bdi>${r.I > 1 ? `(פי ${k} משקע ביתי של ${HOME_A} A)` : '(אין זרם)'}</bdi></span>` };
  },

  build(kit) {
    const { THREE, part, ghost, toon, M, stream, scene, inkRing, ghostLine, lineMat } = kit;
    const root = new THREE.Group();
    scene.add(root);
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const zCyl = (r, len, seg = 32) => new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2);
    const tube = (pts, r, mat, seg = 32) => part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 10), mat, { edges: false });

    /* ---------- הרכב ---------- */
    const body = new THREE.Group();
    root.add(body);
    const prof = [[-1.3, 0.25], [1.3, 0.25], [1.34, 0.52], [1.0, 0.64], [0.45, 0.68], [0.1, 1.0], [-0.65, 1.0], [-1.1, 0.72], [-1.34, 0.64], [-1.34, 0.25]];
    const shape = new THREE.Shape(prof.map(([x, y]) => new THREE.Vector2(x, y)));
    const shell = new THREE.ExtrudeGeometry(shape, { depth: 1.0, bevelEnabled: false });
    shell.translate(0, 0, -0.5);
    body.add(ghost(shell, 20));
    for (const x of [-0.85, 0.85]) for (const z of [-0.44, 0.44]) {
      const w = part(zCyl(0.22, 0.16, 32), M.rubber); w.position.set(x, 0.22, z); root.add(w);
      const h = part(zCyl(0.12, 0.17, 24), M.alloy); h.position.set(x, 0.22, z); root.add(h);
    }
    // סוללה ברצפה: מארז ו־8 מודולים
    const pack = part(new THREE.BoxGeometry(1.6, 0.1, 0.74), M.dark);
    pack.position.set(0, 0.28, 0);
    root.add(pack);
    const modMats = [];
    for (let k = 0; k < 8; k++) {
      const mat = toon('#cbd5e1');
      const m = part(new THREE.BoxGeometry(0.34, 0.05, 0.3), mat, { edges: 20 });
      m.position.set(-0.6 + (k % 4) * 0.4, 0.355, k < 4 ? -0.17 : 0.17);
      root.add(m);
      modMats.push(mat);
    }
    // יחידת ניתוק: מגענים ונתיך
    const jb = part(new THREE.BoxGeometry(0.26, 0.12, 0.22), toon('#9aa6b6'));
    jb.position.set(-0.95, 0.36, 0.18);
    root.add(jb);
    const ctMat = [toon('#64748b'), toon('#64748b')];
    ctMat.forEach((mat, k) => { const c = part(new THREE.BoxGeometry(0.06, 0.05, 0.06), mat); c.position.set(-1.0 + k * 0.1, 0.445, 0.18); root.add(c); });
    // שקע הטעינה בצד הרכב, וכבלי מתח גבוה כתומים אל יחידת הניתוק
    const INLET = V3(-1.05, 0.6, 0.5);
    const inlet = part(zCyl(0.085, 0.04, 32), M.dark);
    inlet.position.copy(INLET);
    root.add(inlet);
    const hvMat = toon(C.hv);
    root.add(tube([V3(-1.07, 0.56, 0.47), V3(-1.1, 0.45, 0.35), V3(-1.02, 0.4, 0.22)], 0.018, hvMat));
    root.add(tube([V3(-1.03, 0.56, 0.47), V3(-1.0, 0.47, 0.35), V3(-0.94, 0.4, 0.22)], 0.018, hvMat));
    root.add(tube([V3(-0.82, 0.36, 0.18), V3(-0.75, 0.33, 0.1)], 0.02, hvMat));

    /* ---------- עמדה, ארון מיישרים, כבל ותקע ---------- */
    const disp = part(new THREE.BoxGeometry(0.42, 1.5, 0.3), toon('#e2e8f0'));
    disp.position.set(-2.15, 0.75, 0.55);
    root.add(disp);
    const screenMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.2), screenMat);
    screen.position.set(-2.15, 1.25, 0.705);
    root.add(screen);
    const cab = part(new THREE.BoxGeometry(0.7, 1.3, 0.6), toon('#cbd5e1'));
    cab.position.set(-3.0, 0.65, -0.3);
    root.add(cab);
    for (let k = 0; k < 4; k++) { const f = part(new THREE.BoxGeometry(0.5, 0.18, 0.02), M.dark, { outline: false }); f.position.set(-3.0, 0.35 + k * 0.25, 0.005); root.add(f); }
    const ground = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V3(-3.6, 0, 0.8), V3(1.5, 0, 0.8)]), lineMat);
    root.add(ground);
    root.add(tube([V3(-3.0, 0.02, 0.05), V3(-2.6, 0.02, 0.4), V3(-2.2, 0.02, 0.55)], 0.03, M.rubber));      // DC מהארון לעמדה (מתחת לקרקע)
    const CABLE = [V3(-1.95, 0.95, 0.6), V3(-1.75, 0.3, 0.95), V3(-1.45, 0.18, 1.0), V3(-1.2, 0.35, 0.85), V3(-1.08, 0.55, 0.68), V3(-1.05, 0.6, 0.6)];
    root.add(tube(CABLE, 0.035, toon('#334155'), 48));
    const plug = new THREE.Group();
    plug.position.set(-1.05, 0.6, 0.6);
    root.add(plug);
    plug.add(part(zCyl(0.085, 0.07, 32), toon('#475569')));
    const handle = part(new THREE.BoxGeometry(0.08, 0.2, 0.1), toon('#475569'));
    handle.position.set(-0.02, -0.08, 0.08);
    handle.rotation.x = -0.5;
    plug.add(handle);

    /* ---------- הגדלה 1: פני שקע CCS2 שברכב, במבט מלפנים ---------- */
    const zoom = new THREE.Group();
    root.add(zoom);
    const Z1 = V3(-0.2, 1.75, 0.4);
    const face = new THREE.Group();
    face.position.copy(Z1);
    zoom.add(face);
    const disk = (r, x, y, z, mat, d = 0.02) => { const m = part(zCyl(r, d, 40), mat, { edges: 50 }); m.position.set(x, y, z); face.add(m); return m; };
    // החלק העליון (Type 2): עיגול עם חלק עליון ישר; החלק התחתון: שני פינים גדולים ל־DC
    const top = new THREE.Shape();
    top.absarc(0, 0.06, 0.3, Math.PI * 0.275, Math.PI * 0.725, true);   // הקו הישר מעל PP ו־CP, כמו ב־handshake-ac/js/parts.js
    const topGeo = new THREE.ExtrudeGeometry(top, { depth: 0.03, bevelEnabled: false, curveSegments: 40 });
    topGeo.translate(0, 0, -0.03);
    face.add(part(topGeo, toon('#1f2937'), { edges: 40 }));
    const dcShape = new THREE.Shape();
    dcShape.absarc(-0.13, -0.42, 0.13, Math.PI / 2, Math.PI * 1.5, false);
    dcShape.absarc(0.13, -0.42, 0.13, Math.PI * 1.5, Math.PI / 2, false);
    const dcGeo = new THREE.ExtrudeGeometry(dcShape, { depth: 0.03, bevelEnabled: false, curveSegments: 24 });
    dcGeo.translate(0, 0, -0.03);
    face.add(part(dcGeo, toon('#1f2937'), { edges: 40 }));
    const pinMat = (hex) => toon(hex);
    const acMat = pinMat(C.ac), dcpMat = pinMat(C.dcp), dcmMat = pinMat('#475569'), peMat = pinMat(C.pe), sigMat = pinMat(C.sig);
    // השקע שברכב, במבט מלפנים. DC+ מתחת ל־N ו־DC− מתחת ל־L1 (שרטוטי הפינים של Phoenix Contact לשקעי CCS2, 1720095 ו־1211220; וכך גם ב־handshake-dc)
    const PINS = {
      PP: [-0.08, 0.22, 0.035, sigMat], CP: [0.08, 0.22, 0.035, sigMat],
      L1: [-0.18, 0.06, 0.05, acMat], PE: [0, 0.06, 0.05, peMat], N: [0.18, 0.06, 0.05, acMat],
      L2: [-0.1, -0.1, 0.05, acMat], L3: [0.1, -0.1, 0.05, acMat],
      'DC−': [-0.13, -0.42, 0.08, dcmMat], 'DC+': [0.13, -0.42, 0.08, dcpMat],
    };
    for (const [, [x, y, r, mat]] of Object.entries(PINS)) disk(r, x, y, 0.005, mat);
    for (const x of [-0.13, 0.13]) disk(0.095, x, -0.42, -0.002, toon('#e2e8f0'));   // טבעת בהירה, כדי שהפין השחור ייראה על הרקע הכהה
    const r1 = inkRing(0.62, 0, ghostLine, 64); r1.rotation.x = Math.PI / 2; r1.position.set(Z1.x, Z1.y - 0.12, Z1.z); r1.computeLineDistances(); zoom.add(r1);
    const lead1 = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V3(-1.02, 0.68, 0.6), V3(Z1.x - 0.4, Z1.y - 0.55, Z1.z)]), ghostLine);
    lead1.computeLineDistances();
    zoom.add(lead1);

    /* ---------- הגדלה 2: חתך הכבל, ולידו כבל של שקע ביתי באותו קנה מידה ---------- */
    const Z2 = V3(-2.55, 2.05, 0.5);
    const cut = new THREE.Group();
    cut.position.copy(Z2);
    zoom.add(cut);
    const cdisk = (g, r, x, y, z, mat) => { const m = part(zCyl(r, 0.02, 40), mat, { edges: 50 }); m.position.set(x, y, z); g.add(m); return m; };
    cdisk(cut, 0.26, 0, 0, -0.02, toon('#334155'));
    const coolMats = [];
    for (const x of [-0.11, 0.11]) {
      const cm = toon(C.cool); coolMats.push(cm);
      cdisk(cut, 0.095, x, 0.04, 0, cm);
      cdisk(cut, 0.065, x, 0.04, 0.012, M.copper);
    }
    cdisk(cut, 0.04, 0, -0.13, 0, peMat);
    [[-0.19, -0.08], [0.19, -0.08], [-0.15, 0.17], [0.15, 0.17]].forEach(([x, y]) => cdisk(cut, 0.02, x, y, 0, sigMat));
    const home = new THREE.Group();
    home.position.set(Z2.x + 0.48, Z2.y - 0.12, Z2.z);
    zoom.add(home);
    cdisk(home, 0.05, 0, 0, -0.02, toon('#e5e7eb'));
    [[-0.018, 0.01, '#92400e'], [0.018, 0.01, '#1d4ed8'], [0, -0.02, C.pe]].forEach(([x, y, c]) => cdisk(home, 0.013, x, y, 0, toon(c)));
    const r2 = inkRing(0.42, 0, ghostLine, 64); r2.rotation.x = Math.PI / 2; r2.position.set(Z2.x + 0.15, Z2.y, Z2.z); r2.computeLineDistances(); zoom.add(r2);
    const lead2 = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V3(-1.75, 0.32, 0.95), V3(Z2.x + 0.2, Z2.y - 0.42, Z2.z)]), ghostLine);
    lead2.computeLineDistances();
    zoom.add(lead2);

    /* ---------- זרימות ---------- */
    const flow = new THREE.Group();
    root.add(flow);
    const acS = stream([V3(-3.55, 0.02, 0.7), V3(-3.3, 0.02, 0.2), V3(-3.0, 0.3, -0.05)], new THREE.Color('#64748b'), { count: 10, size: 5, parent: flow });
    const dcS = stream([V3(-2.7, 0.03, 0.05), V3(-2.3, 0.04, 0.5), V3(-2.05, 0.6, 0.6), ...CABLE.slice(1), V3(-1.05, 0.5, 0.45), V3(-0.98, 0.42, 0.22), V3(-0.7, 0.36, 0.1), V3(0.4, 0.36, 0)], new THREE.Color(C.hv), { count: 40, size: 5, parent: flow });
    const coolS = stream([V3(-2.1, 1.1, 0.72), ...CABLE.slice(0, 5)], new THREE.Color(C.cool), { count: 16, size: 4, parent: flow });

    /* ---------- pose ---------- */
    let last = null;
    const GREY = new THREE.Color('#cbd5e1'), LOW = new THREE.Color('#f59e0b'), FULL = new THREE.Color('#16a34a');
    const COOL = new THREE.Color(C.cool), WARM = new THREE.Color('#f97316');
    const OFFC = new THREE.Color('#64748b'), ONC = new THREE.Color('#16a34a');
    const AC_ON = new THREE.Color(C.ac), AC_DIM = new THREE.Color('#e2e8f0'), DCP = new THREE.Color(C.dcp), DCM = new THREE.Color('#111827'), DC_OFF = new THREE.Color('#9ca3af');
    function pose(theta, dt, state) {
      if (state && Math.abs(state.rate - curV) > 20) { curV = state.rate; T = makeTable(curV); }
      const phi = mod(theta, 360), r = rowAt(phi);
      const step = last == null || Math.abs(theta - last) > 180 ? 0 : theta - last;
      last = theta;
      const on = r.I > 1, closed = phi > 20 && phi < T.tStop + 6;
      modMats.forEach((m, k) => { const f = clamp(r.soc * 8 - k); m.color.copy(GREY).lerp(r.soc < 0.3 ? LOW : FULL, f); });
      ctMat.forEach((m) => m.color.copy(closed ? ONC : OFFC));
      acMat.color.copy(AC_DIM);                         // פיני AC לא בשימוש בטעינת DC
      dcpMat.color.copy(on ? DCP : DC_OFF);
      dcmMat.color.copy(on ? DCM : DC_OFF);
      const heat = clamp(r.I / I_MAX);
      coolMats.forEach((m) => m.color.copy(COOL).lerp(WARM, heat * 0.55));
      screenMat.color.set(on ? '#14532d' : phi < 20 ? '#1e3a8a' : '#0f172a');
      const k = Math.abs(step);
      acS.advance(k * 0.004 * (on ? 1 : 0.1)); acS.mat.opacity = on ? 0.9 : 0.25;
      dcS.advance(k * 0.0004 * r.I / 100); dcS.mat.opacity = on ? 0.95 : 0;
      coolS.advance(k * 0.004); coolS.mat.opacity = on ? 0.9 : 0.3;
    }

    const at = (g, x, y, z = 0.03) => (v) => g.localToWorld(v.set(x, y, z));
    return {
      root,
      pose,
      setLayer(key, on) {
        if (key === 'zoom') zoom.visible = on;
        if (key === 'body') body.visible = on;
        if (key === 'flow') flow.visible = on;
      },
      callouts: [
        { n: 1, name: 'ארון מיישרים: AC מהרשת ← DC', at: (v) => v.set(-3.0, 1.1, 0.0) },
        { n: 2, name: 'עמדת טעינה', at: (v) => v.set(-2.15, 1.25, 0.72) },
        { n: 3, name: 'כבל בקירור נוזל', at: (v) => v.set(-1.45, 0.2, 1.02) },
        { n: 4, name: 'תקע ושקע CCS2', at: (v) => v.set(-1.05, 0.62, 0.66) },
        { n: 5, name: 'סוללת מתח גבוה', at: (v) => v.set(0.3, 0.38, 0.17) },
        { n: 6, name: 'יחידת ניתוק: מגענים ונתיך', at: (v) => v.set(-0.95, 0.47, 0.18) },
        { n: 7, name: 'CP ו־PP: תקשורת וזיהוי תקע', at: at(face, 0, 0.22) },
        { n: 8, name: 'PE: הארקה', at: at(face, 0, 0.06) },
        { n: 9, name: '\u2066DC−\u2069 (שחור) ו־\u2066DC+\u2069 (אדום)', at: at(face, 0, -0.42) },
        { n: 10, name: 'L1, L2, L3, N: רק לטעינת AC', at: at(face, -0.18, 0.06) },
        { n: 11, name: 'מוליכי נחושת ונוזל קירור', at: at(cut, 0.11, 0.04) },
        { n: 12, name: 'כבל של שקע ביתי 16 A (אותו קנה מידה)', at: at(home, 0, 0.05) },
      ],
      readouts: [
        { label: 'זמן', value: ({ phi }) => `דקה ${Math.round(phi / DPM)} מתוך 30` },
        { label: 'מצב טעינה', value: ({ phi }) => `${Math.round(rowAt(phi).soc * 100)}%` },
        { label: 'מתח הסוללה', value: ({ phi }) => `${Math.round(rowAt(phi).V)} V` },
        { label: 'זרם', value: ({ phi }) => { const r = rowAt(phi); return { text: `${Math.round(r.I)} A`, cls: r.I > 450 ? 'hot' : '' }; } },
        { label: 'הספק', value: ({ phi }) => `${Math.round(rowAt(phi).P)} kW` },
        { label: 'מה מגביל עכשיו', value: ({ phi }) => rowAt(phi).lim || '—' },
        { label: 'נטען עד עכשיו', value: ({ phi }) => `${rowAt(phi).kwh.toFixed(1)} kWh` },
        { label: 'מגענים', value: ({ phi }) => (phi > 20 && phi < T.tStop + 6 ? { text: 'סגורים', cls: 'on' } : 'פתוחים') },
        { label: 'תקע', value: ({ phi }) => (phi < 4 ? 'מתחבר' : phi < T.tStop + 10 ? { text: 'נעול', cls: 'on' } : 'משוחרר') },
      ],
    };
  },
};

export { makeTable, rowAt, vnomOf, drawLimits };
