/* =========================================================================
   מנגנון: בלם אוויר בסרן אחורי של משאית. תא בלימה כפול (תא שירות + תא מקסי) על בלם תוף עם מפתח S (S־cam).
   כתוב במבנה של מנגנוני Inkworks (רישיון MIT), לאתר מוטיטק. חתך: חצי מבית התא הוסר כדי לראות פנימה.

   המשתנה היחיד: theta = זמן במחזור, במעלות. מחזור אחד = 360° = 36 שניות:
     0°–90°    שחרור בלם החניה: אוויר נכנס לתא המקסי ומכווץ את הקפיץ החזק
     90°–180°  בלימת שירות: הנהג לוחץ על הדוושה, אוויר נכנס לתא השירות
     180°–270° תקלה: הצינור של תא המקסי נקרע, הלחץ יורד והקפיץ בולם ("כשל לבלימה")
     270°–360° חניה: שני התאים ב־0 bar, הקפיץ מחזיק את הבלם

   מספרים (תא מקובל "סוג 30/30"):
     שטח הממברנה והבוכנה: 30 אינץ' רבועים ≈ 194 סמ"ר. 1 bar על 1 סמ"ר = 10 ניוטון, לכן 1 bar = 1.94 kN.
     הקפיץ החזק: 10.7 kN כשהוא מכווץ לגמרי, 8.7 kN במקום שבו הסנדלים נוגעים בתוף.
     לכן הקפיץ מכווץ לגמרי מעל כ־5.5 bar, ומתחיל לבלום מתחת לכ־4.5 bar.
   ========================================================================= */
import { mod, clamp01, smooth, D2R } from 'inkworks/kit.js';

const DEG_PER_S = 10;                      // 360° = 36 שניות
const P_TANK = 8;                          // bar, לחץ העבודה במכלים
const A_CM2 = 194;                         // סמ"ר
const KN = (A_CM2 * 10) / 1000;            // kN לכל bar (1.94)
const F_FULL = 10.7, F_C = 8.7;            // kN: הקפיץ החזק מכווץ לגמרי / במגע הסנדלים בתוף
const P_FULL = F_FULL / KN, P_START = F_C / KN;   // ≈ 5.5 bar, ≈ 4.5 bar
const F_RET = 0.5;                         // kN, הקפיץ המחזיר בתא השירות
const K_DEC = 0.25;                        // m/s² לכל kN על זרוע ההפעלה (מודל פשוט של המשאית)
const V_CRUISE = 50 / 3.6;                 // m/s
const RELEASE = 8, ON = 112, OFF = 142, BURST = 190, PARK = 285;
const psOf = (x) => 1.5 + 6.5 * x;         // לחץ הבלימה בדוושה, bar

/** הלחץ בתא המקסי (bar). */
function pMaxi(phi) {
  if (phi < RELEASE) return 0;
  const fill = (t) => P_TANK * (1 - Math.exp(-(t - RELEASE) / 9));
  if (phi < BURST) return fill(phi);
  return fill(BURST) * Math.exp(-(phi - BURST) / 10);
}
/** הלחץ בתא השירות (bar). pS = הלחץ ששסתום הרגל שולח כשהדוושה לחוצה. */
function pServ(phi, pS) {
  if (phi < ON || phi > 200) return 0;
  const up = (t) => pS * (1 - Math.exp(-(t - ON) / 2.5));
  if (phi < OFF) return up(phi);
  return up(OFF) * Math.exp(-(phi - OFF) / 2.5);
}
/** הכוחות והמהלך. u = מהלך הקפיץ החזק (0 = מכווץ, 1 = במגע), x = מהלך מוט הדחיפה (0..1), Fb = הכוח על זרוע ההפעלה (kN). */
function forces(phi, pS) {
  const pm = pMaxi(phi), ps = pServ(phi, pS);
  const air = pm * KN;
  let u, Fsp;
  if (air >= F_FULL) { u = 0; Fsp = 0; }
  else if (air > F_C) { u = (F_FULL - air) / (F_FULL - F_C); Fsp = 0; }
  else { u = 1; Fsp = F_C - air; }
  const Fs = ps * KN;
  const xs = smooth(F_RET, F_RET + 0.5, Fs);
  return { pm, ps, u, Fsp, Fs, x: Math.max(xs, u), Fb: Fsp + Math.max(0, Fs - F_RET) };
}
// מהירות המשאית ומרחק: אינטגרציה פשוטה (צעד של חצי מעלה = 0.05 שניות), לכל לחץ דוושה
const TABLES = new Map();
function table(pS) {
  const key = Math.round(pS * 20);
  let t = TABLES.get(key);
  if (t) return t;
  const p = key / 20, v = new Float32Array(722), d = new Float32Array(722);
  let vv = 0, dd = 0;
  for (let k = 0; k <= 721; k++) {
    v[k] = vv; d[k] = dd;
    const phi = k * 0.5 + 0.25;
    const { Fb } = forces(phi, p);
    const throttle = ((phi >= 25 && phi < 105) || (phi >= 150 && phi < BURST)) && Fb < 0.05;
    let a = throttle ? 1.6 * clamp01((V_CRUISE - vv) / 2.5) : 0;
    a -= K_DEC * Fb + (vv > 0 ? 0.08 : 0);
    vv = Math.max(0, vv + a * 0.05);
    dd += vv * 0.05;
  }
  t = { v, d };
  TABLES.set(key, t);
  if (TABLES.size > 160) TABLES.delete(TABLES.keys().next().value);
  return t;
}
const look = (arr, phi) => { const x = clamp01(phi / 360) * 720, i = Math.min(719, Math.floor(x)), f = x - i; return arr[i] + (arr[i + 1] - arr[i]) * f; };
const speedAt = (phi, pS) => look(table(pS).v, phi);     // m/s
const distAt = (phi, pS) => look(table(pS).d, phi);      // m
// תחומי הזמן שבהם הקפיץ בולם (להצללה בגרף)
const SPRING_SPANS = (() => {
  const a = RELEASE + 9 * Math.log(P_TANK / (P_TANK - P_START));
  const b = BURST + 10 * Math.log(P_TANK / P_START);
  return [[Math.round(b), 360], [0, Math.round(a)]];
})();
let curPS = psOf(0.54);                    // לחץ הדוושה הנוכחי (לגרף)

/* ---------- גאומטריה (יחידות סצנה) ---------- */
// תוף: ציר הגלגל = Z. הפתח של התוף כלפי המצלמה (+Z); הדופן החיצונית של התוף הוסרה (חתך)
const R_DI = 0.55, R_DO = 0.6;             // התוף: רדיוס פנימי וחיצוני
const GAP = 0.01;                          // מרווח בין הרפידה לתוף (מוגדל כדי שיראו אותו)
const R_LO = R_DI - GAP, R_LI = 0.495;     // הרפידה
const AX = 0.09, AY = -0.4;                // פיני העיגון של הסנדלים (בתחתית)
const YC = 0.34;                           // מרכז המפתח (S־cam), למעלה
const RR = 0.04;                           // גלגלת בקצה הסנדל
const R0 = 0.035, RB = 0.035;              // פרופיל המפתח: r = R0 + RB·זווית (ספירלה כפולה, צורת S)
const PSI_REST = 0.6;                      // זווית המפתח במצב משוחרר
const R_REST = R0 + RB * PSI_REST;
const LEVER = YC - AY;                     // מרחק הגלגלת מפין העיגון
const L_ARM = 0.3;                         // אורך זרוע המגבר
// זווית המגע: מסובבים את הסנדל סביב פין העיגון עד שהרפידה נוגעת בתוף
const DELTA_C = (() => {
  const pts = Array.from({ length: 41 }, (_, k) => { const a = (112 + 136 * k / 40) * D2R; return [R_LO * Math.cos(a), R_LO * Math.sin(a)]; });
  const maxR = (d) => Math.max(...pts.map(([x, y]) => { const dx = x + AX, dy = y - AY, c = Math.cos(d), s = Math.sin(d); return Math.hypot(-AX + dx * c - dy * s, AY + dx * s + dy * c); }));
  let lo = 0, hi = 0.2;
  for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (maxR(m) < R_DI) lo = m; else hi = m; }
  return lo;
})();
const PSI_C = (DELTA_C * LEVER) / RB;      // סיבוב המפתח עד המגע
const S_C = L_ARM * Math.sin(PSI_C);       // מהלך מוט הדחיפה עד המגע
// התא: ציר X, מעל ומימין לתוף, באותו מישור של המגבר
const ZC = -0.78, YCH = YC + L_ARM;
const X_F = 0.42, X_D = 0.64, X_W = 0.72, X_W2 = 0.78, X_P0 = 0.98, X_R = 1.48;
const R_S = 0.26, R_SP = 0.27, R_PL = 0.16;
const PORT_S = (X_D + X_W) / 2, PORT_M = X_W2 + 0.08;
const VIS = 0.12;                          // סיבוב הגלגל מואט פי 8 כדי שיראו אותו (בלי הבהוב)

const C = { fill: '#0d9488', serv: '#2563eb', fail: '#dc2626', park: '#7c3aed', maxi: '#dc2626', speed: '#475569', spring: '#d98e04', lining: '#8a7560', hot: '#ea580c' };

const LABELS = [[1, 2, 4, 6, 8], [1, 3, 4, 12, 14], [9, 10, 6], [11, 7, 13]];

export default {
  id: 'airbrake3d',
  meta: {
    pageTitle: 'בלמי אוויר בתלת־ממד: תא בלימה כפול',
    fig: 'איור 04',
    caption: 'תא בלימה כפול על בלם תוף עם מפתח S · חתך · מחזור של 36 שניות',
    title: 'למה משאית <em>נבלמת לבד</em> כשהאוויר בורח',
    lede: 'בתא השירות לחץ האוויר בולם. בתא המקסי זה הפוך: האוויר מחזיק קפיץ חזק מכווץ, וכשהלחץ נעלם, הקפיץ בולם.',
    titleBlock: { title: 'תא בלימה כפול', dwg: 'AB-737001', scale: 'ללא קנה מידה' },
    alt: 'מודל תלת־ממדי בחתך של תא בלימה כפול במשאית: תא שירות עם ממברנה, מוט דחיפה וקפיץ מחזיר, ותא מקסי עם בוכנה וקפיץ חזק. מוט הדחיפה מסובב את המגבר ואת המפתח (S־cam), שפותח את הסנדלים בתוף הבלם',
    layout: 'sheet',
  },
  strings: {
    prevAria: 'חזרה למצב הקודם', nextAria: 'מעבר למצב הבא', stepping: 'עובר מצב',
    prev: 'מצב קודם', next: 'מצב הבא',
    time: 'זמן במחזור',
    valueText: (phase, deg) => `${phase}, ${Math.round(deg / DEG_PER_S)} שניות`,
    chartAria: 'גרף הלחץ בתא המקסי, הלחץ בתא השירות ומהירות המשאית לאורך המחזור. גררו כדי לזוז בזמן',
  },
  cycle: 360,
  start: 60,
  phases: [
    { name: 'שחרור בלם החניה', nick: 'הקפיץ מתכווץ', list: 'שחרור החניה', short: 'שחרור', key: 'מילוי המקסי', color: C.fill,
      text: 'המכלים מלאים (כ־8 bar). הנהג דוחף את ידית המקסי, ואוויר נכנס לתא המקסי. הלחץ דוחף את הבוכנה אחורה ומכווץ את הקפיץ החזק. מתחת לכ־4.5 bar הקפיץ עדיין בולם, ומעל כ־5.5 bar הוא מכווץ לגמרי. הבלם משוחרר, והמשאית יוצאת לדרך.' },
    { name: 'בלימת שירות', nick: 'הנהג לוחץ על הדוושה', list: 'בלימת שירות', short: 'שירות', key: 'אוויר לתא השירות', color: C.serv,
      text: 'הנהג לוחץ על דוושת הבלם, ושסתום הרגל שולח אוויר לתא השירות. הלחץ דוחף את הממברנה, היא דוחפת את זרוע ההפעלה, וזו מסובבת את המגבר (Slack Adjuster) ואת המפתח (S־cam). המפתח פותח את הסנדלים אל התוף. בשחרור הדוושה האוויר יוצא, והקפיץ המחזיר מחזיר את הממברנה. תא המקסי נשאר כל הזמן בלחץ.' },
    { name: 'תקלה: הצינור נקרע', nick: 'הקפיץ בולם', list: 'תקלה', short: 'תקלה', key: 'כשל לבלימה', color: C.fail,
      text: 'הצינור של תא המקסי נקרע, והאוויר בורח החוצה. הלחץ בתא יורד, והקפיץ החזק מתפשט: הוא דוחף את הבוכנה ואת מוט הקפיץ, שדוחף את הממברנה של תא השירות ואת זרוע ההפעלה. הבלם נבלם בלי שהנהג נגע בדוושה, והמשאית נעצרת. זה עיקרון "כשל לבלימה" (Fail-safe): תקלה באוויר לא משאירה את המשאית בלי בלמים. שסתום ההגנה סוגר את המעגל שנקרע, וכך שאר המעגלים לא מתרוקנים.' },
    { name: 'חניה: הקפיץ מחזיק', nick: 'שני התאים ב־0 bar', list: 'חניה', short: 'חניה', key: '0 bar', color: C.park,
      text: 'שני התאים בלי לחץ (0 bar), והקפיץ ממשיך לבלום. ככה בדיוק עובד בלם החניה: כשהנהג מושך את ידית המקסי, האוויר יוצא מתא המקסי והקפיץ בולם. כדי לגרור משאית בלי אוויר מכווצים את הקפיץ ביד עם בורג השחרור, ורק אחרי שחוסמים את הגלגלים, כי אז אין לה בלם חניה.' },
  ],
  instances: { count: 1, label: 'גלגל', short: 'גלגל', offset: [0] },
  driver: {
    inputLabel: 'לחץ בלימה בדוושה',
    inputHint: 'כמה חזק הנהג לוחץ על דוושת הבלם: שסתום הרגל שולח לתא השירות לחץ בין 1.5 ל־8 bar. לחץ גבוה יותר נותן כוח גדול יותר על זרוע ההפעלה (F = p · A), והמשאית מאטה יותר.',
    input: 0.54,
    start: psOf(0.54),
    target: (x) => psOf(x),
    inputFormat: (x) => `${psOf(x).toFixed(1)} bar`,
    inertia: 4,
    degPerSec: () => DEG_PER_S,
  },
  speeds: [4, 2, 1],
  speed: 1,
  gauge: { max: 80, minor: 5, major: 20, tick: (v) => v, label: 'קמ"ש', unit: 'קמ"ש',
    value: (s) => speedAt(mod(s.theta, 360), s.rate) * 3.6, readout: (v) => Math.round(v) },
  chart: {
    label: 'לחץ בתאים ומהירות',
    aria: 'גרף הלחץ בתא המקסי, הלחץ בתא השירות ומהירות המשאית לאורך המחזור. גררו כדי לזוז בזמן',
    note: 'גררו על הגרף כדי לזוז בזמן. הלחצים בסולם של 0 עד 10 bar, והמהירות בסולם של 0 עד 80 קמ"ש. בתחום המקווקו האדום הקפיץ החזק בולם.',
    lift: {
      range: [0, 1],
      tick: 60,
      tickLabel: (d) => `${Math.round(d / DEG_PER_S)}`,
      labelAt: 300,
      first: { label: 'זמן (שניות)' },
      shade: { color: C.fail, label: 'הקפיץ בולם', spans: SPRING_SPANS },
      curves: [
        { label: 'לחץ במקסי', color: C.maxi, dash: [], f: (t) => pMaxi(mod(t, 360)) / 10, labelAt: 50 },
        { label: 'לחץ בשירות', color: C.serv, dash: [7, 4], f: (t) => pServ(mod(t, 360), curPS) / 10, labelAt: 150 },
        { label: 'מהירות', color: C.speed, dash: [2, 3], f: (t) => (speedAt(mod(t, 360), curPS) * 3.6) / 80, labelAt: 205 },
      ],
    },
  },
  layers: [{ key: 'cut', label: 'חתך', on: true }, { key: 'flow', label: 'זרימת אוויר', on: true }],
  view: { target: [0.45, 0.4, -0.3], dir: [2.6, 1.7, 7], radius: 1.2, radiusCompact: 1.05, radiusFigure: 1.15, minDist: 1.2, maxDist: 20,
    box: [[-0.62, -0.62, -0.9], [1.62, 1.45, 0.34]] },
  // התוויות שמוצגות בטלפון: בכל שלב רק אלה שמדברים עליהן. לוח התוויות קורא את הרשימה בכל ציור
  get compactCallouts() { const s = globalThis.__sheet; return LABELS[s ? s.api.phaseOf(s.state.phi[s.state.focus]) : 0]; },
  keyStates: [
    { at: 60, label: 'הקפיץ מכווץ' },
    { at: 132, label: 'בלימת שירות' },
    { at: 230, label: 'הקפיץ בולם' },
    { at: 315, label: 'חניה' },
  ],
  formula: ({ phi, s }) => {
    const f = forces(phi, s.rate);
    let html;
    if (f.ps > 0.05) html = `F = p · A = ${f.ps.toFixed(1)} bar · ${A_CM2} cm² = ${f.Fs.toFixed(1)} kN <bdi>(תא השירות)</bdi>`;
    else if (f.Fsp > 0) html = `F = F<sub>s</sub> − p · A = ${F_C} kN − ${f.pm.toFixed(1)} bar · ${A_CM2} cm² = ${f.Fsp.toFixed(1)} kN <bdi>(הקפיץ בולם)</bdi>`;
    else html = `p · A = ${f.pm.toFixed(1)} bar · ${A_CM2} cm² = ${(f.pm * KN).toFixed(1)} kN <bdi>${f.u > 0 ? '(הקפיץ באמצע הדרך)' : `> ${F_FULL} kN (הקפיץ מכווץ)`}</bdi>`;
    return { ...f, html: `<span dir="ltr" class="formula">${html}</span>` };
  },

  build(kit, { state }) {
    const { THREE, part, ghost, toon, M, markLine, axialMark, stream, flash, springGeometry, scene, lineMat } = kit;
    const root = new THREE.Group();
    scene.add(root);
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const DS = THREE.DoubleSide;
    const shell = toon('#c3ccd8', { side: DS });
    const rubber = toon('#7c8798', { side: DS });
    const liningMat = toon(C.lining);
    const LIN = new THREE.Color(C.lining), HOT = new THREE.Color(C.hot);
    const zCyl = (r, len, seg = 32, open = false) => new THREE.CylinderGeometry(r, r, len, seg, 1, open).rotateX(Math.PI / 2);
    const xCylG = (r, len, seg = 32) => new THREE.CylinderGeometry(r, r, len, seg).rotateZ(Math.PI / 2);
    // מוט לאורך +X מ־0 עד 1 (לשינוי אורך עם scale.x)
    const xRod = (r, seg = 14) => new THREE.CylinderGeometry(r, r, 1, seg).rotateZ(-Math.PI / 2).translate(0.5, 0, 0);
    const extrude = (shape, depth) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -depth / 2);
    function sector(r0, r1, a0, a1, seg = 28) {
      const s = new THREE.Shape();
      for (let k = 0; k <= seg; k++) { const a = (a0 + ((a1 - a0) * k) / seg) * D2R; k ? s.lineTo(r1 * Math.cos(a), r1 * Math.sin(a)) : s.moveTo(r1 * Math.cos(a), r1 * Math.sin(a)); }
      for (let k = seg; k >= 0; k--) { const a = (a0 + ((a1 - a0) * k) / seg) * D2R; s.lineTo(r0 * Math.cos(a), r0 * Math.sin(a)); }
      return s;
    }
    // חצי משטח סיבוב סביב ציר X (החצי האחורי, z < 0). front = החצי הקדמי, שמוצג כשהחתך כבוי
    const halfLathe = (pts, front = false, seg = 36) => new THREE.LatheGeometry(pts.map(([r, x]) => new THREE.Vector2(r, x)), seg, front ? -Math.PI / 2 : Math.PI / 2, Math.PI).rotateZ(-Math.PI / 2);

    /* ---------- תוף וגלגל (מסתובבים) ---------- */
    const wheel = new THREE.Group();
    root.add(wheel);
    wheel.add(part(zCyl(R_DO, 0.4, 72, true), toon('#9aa6b6', { side: DS }), { edges: 40, outline: false }));
    wheel.add(part(zCyl(R_DI, 0.4, 72, true), toon('#b8c2cf', { side: DS }), { edges: false, outline: false }));
    const ringF = new THREE.RingGeometry(R_DI, R_DO, 72); ringF.translate(0, 0, 0.2);
    wheel.add(part(ringF, toon('#9aa6b6', { side: DS }), { edges: false, outline: false }));
    // סימן סיבוב: פס אדום על שפת התוף ולאורך ההיקף שלו (נראה גם מהצד)
    const dm = markLine(R_DO - R_DI + 0.02, R_DI - 0.01, { normal: 'z', width: 0.1, depth: 0.02 }); dm.position.z = 0.2; wheel.add(dm);
    const dm2 = axialMark(R_DO, 0.4, { width: 0.1 }); dm2.rotation.y = Math.PI / 2; wheel.add(dm2);
    const hub = part(zCyl(0.2, 0.04, 40), M.steel);
    hub.position.z = 0.23;
    wheel.add(hub);
    const cap = part(zCyl(0.09, 0.1, 32), M.dark);
    cap.position.z = 0.29;
    wheel.add(cap);
    for (let k = 0; k < 10; k++) {
      const st = part(zCyl(0.016, 0.09, 10), M.alloy, { edges: false });
      st.position.set(0.155 * Math.cos((k * Math.PI) / 5), 0.155 * Math.sin((k * Math.PI) / 5), 0.28);
      wheel.add(st);
    }

    /* ---------- חלקים קבועים: צלחת, צינור הסרן, פיני עיגון, תושבת ---------- */
    const back = part(zCyl(0.565, 0.012, 64), M.dark, { edges: 40 });
    back.position.z = -0.215;
    root.add(back);
    const axle = part(zCyl(0.12, 0.8, 32), M.dark, { edges: 40 });
    axle.position.z = -0.62;
    root.add(axle);
    for (const sx of [-1, 1]) { const pin = part(zCyl(0.03, 0.4, 16), M.steel, { edges: 40 }); pin.position.set(sx * AX, AY, 0); root.add(pin); }
    const bush = part(zCyl(0.05, 0.05, 20), M.dark);
    bush.position.set(0, YC, -0.24);
    root.add(bush);
    const brA = part(new THREE.BoxGeometry(0.36, 0.06, 0.18), M.dark);
    brA.position.set(0.23, 0.14, ZC);
    root.add(brA);
    const brB = part(new THREE.BoxGeometry(0.03, 0.46, 0.22), M.dark);
    brB.position.set(X_F - 0.02, 0.355, ZC);
    root.add(brB);

    /* ---------- סנדלים ורפידות ---------- */
    const webPts = () => {
      const pts = [[-(R_REST + RR), YC + 0.01]];
      for (let k = 0; k <= 16; k++) { const a = (106 + (148 * k) / 16) * D2R; pts.push([0.48 * Math.cos(a), 0.48 * Math.sin(a)]); }
      pts.push([-AX, AY - 0.05], [-AX + 0.05, AY]);
      for (let k = 0; k <= 16; k++) { const a = (244 - (128 * k) / 16) * D2R; pts.push([0.38 * Math.cos(a), 0.38 * Math.sin(a)]); }
      pts.push([-(R_REST + RR) + 0.045, YC - 0.035]);
      return pts;
    };
    function makeShoe(side) {
      const A = [side * AX, AY];
      const g = new THREE.Group();
      g.position.set(A[0], A[1], 0);
      root.add(g);
      const sh = new THREE.Shape();
      webPts().forEach(([x, y], k) => { const px = (side < 0 ? x : -x) - A[0], py = y - A[1]; k ? sh.lineTo(px, py) : sh.moveTo(px, py); });
      g.add(part(extrude(sh, 0.035), M.steel, { edges: 40 }));
      const [a0, a1] = side < 0 ? [106, 254] : [-74, 74];
      g.add(part(extrude(sector(0.48, R_LI, a0, a1), 0.36).translate(-A[0], -A[1], 0), M.steel, { edges: 40 }));
      const [b0, b1] = side < 0 ? [112, 248] : [-68, 68];
      g.add(part(extrude(sector(R_LI, R_LO, b0, b1), 0.34).translate(-A[0], -A[1], 0), liningMat, { edges: 40 }));
      const roller = part(zCyl(RR, 0.3, 24), M.alloy, { edges: 40 });
      roller.position.set(side * (R_REST + RR) - A[0], YC - A[1], 0);
      g.add(roller);
      return g;
    }
    const shoeL = makeShoe(-1), shoeR = makeShoe(1);
    // קפיץ מחזיר בין הסנדלים (מתחת למפתח)
    const shoeSpring = part(springGeometry(0.02, 11, 0.005).rotateZ(-Math.PI / 2), M.dark, { edges: false });
    shoeSpring.position.z = 0.04;
    root.add(shoeSpring);
    const SPR_L = new THREE.Vector3(-0.3, 0.2, 0), SPR_R = new THREE.Vector3(0.3, 0.2, 0);

    /* ---------- המפתח (S־cam) וגל המפתח ---------- */
    const cam = new THREE.Group();
    cam.position.set(0, YC, 0);
    root.add(cam);
    const camShape = new THREE.Shape();
    for (let lobe = 0; lobe < 2; lobe++) for (let k = 0; k <= 40; k++) {
      const t = (k / 40) * Math.PI * 0.998, a = lobe * Math.PI + t, r = R0 + RB * (Math.PI - t);
      lobe || k ? camShape.lineTo(r * Math.cos(a), r * Math.sin(a)) : camShape.moveTo(r * Math.cos(a), r * Math.sin(a));
    }
    cam.add(part(extrude(camShape, 0.3), toon('#dde3ec'), { edges: 40 }));
    const shaft = part(zCyl(0.03, 0.6, 16), M.steel, { edges: 40 });
    shaft.position.z = (ZC + 0.035 - 0.15) / 2;
    shaft.scale.z = (0.15 + ZC + 0.035) / -0.6;
    cam.add(shaft);

    /* ---------- המגבר (Slack Adjuster) ---------- */
    const slack = new THREE.Group();
    slack.position.set(0, YC, ZC);
    root.add(slack);
    slack.add(part(zCyl(0.075, 0.07, 28), M.dark));
    slack.add(part(new THREE.BoxGeometry(0.06, L_ARM, 0.045).translate(0, L_ARM / 2, 0), M.steel));
    const worm = part(xCylG(0.022, 0.07, 6), M.alloy);
    worm.position.set(0.07, 0.02, 0);
    slack.add(worm);
    for (const z of [-0.032, 0.032]) { const pl = part(new THREE.BoxGeometry(0.07, 0.075, 0.012), M.steel); pl.position.set(0, L_ARM, z); slack.add(pl); }
    const pinC = part(zCyl(0.012, 0.09, 12), M.alloy, { edges: false });
    pinC.position.set(0, L_ARM, 0);
    slack.add(pinC);

    /* ---------- התא הכפול (בחתך) ---------- */
    const ch = new THREE.Group();
    ch.position.set(0, YCH, ZC);
    root.add(ch);
    const cutGroup = new THREE.Group();   // החצאים הקדמיים: מוצגים רק כשהחתך כבוי
    ch.add(cutGroup);
    const housing = (pts, mat) => { ch.add(part(halfLathe(pts), mat, { edges: 40, outline: false })); cutGroup.add(part(halfLathe(pts, true), mat, { edges: 40, outline: false })); };
    housing([[0.035, X_F], [R_S - 0.05, X_F], [R_S - 0.012, X_F + 0.012], [R_S, X_F + 0.05], [R_S, X_W]], shell);
    housing([[R_SP, X_W2], [R_SP, X_R - 0.07], [R_SP - 0.02, X_R - 0.02], [R_SP - 0.07, X_R], [0.04, X_R + 0.005]], shell);
    // הדופן האמצעית (יציקה): גוף מלא, עם פני חתך מקווקווים
    housing([[0.03, X_W], [R_SP, X_W], [R_SP, X_W2], [0.03, X_W2], [0.03, X_W]], toon('#b4bfcd', { side: DS }));
    const hatch = [];
    for (const sy of [1, -1]) {
      for (let k = -12; k <= 12; k++) {
        const x0 = X_W + k * 0.022, pts = [];
        // קווים ב־45° בתוך המלבן [X_W..X_W2] × [0.03..R_SP]
        const y0 = 0.03, y1 = R_SP;
        const a = Math.max(X_W, x0 + 0), b = Math.min(X_W2, x0 + (y1 - y0));
        if (b <= a) continue;
        pts.push(V3(a, sy * (y0 + (a - x0)), 0.001), V3(b, sy * (y0 + (b - x0)), 0.001));
        hatch.push(...pts);
      }
    }
    const capMat = toon('#d5dce6', { side: DS });
    for (const sy of [1, -1]) {
      const cs = new THREE.Shape();
      cs.moveTo(X_W, sy * 0.03); cs.lineTo(X_W2, sy * 0.03); cs.lineTo(X_W2, sy * R_SP); cs.lineTo(X_W, sy * R_SP); cs.closePath();
      ch.add(new THREE.Mesh(new THREE.ShapeGeometry(cs), capMat));
    }
    const hatchLines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(hatch), lineMat);
    ch.add(hatchLines);
    // טבעת ההידוק בין שני החצאים של תא השירות
    const band = new THREE.TorusGeometry(R_S + 0.012, 0.02, 10, 40, Math.PI).rotateZ(-Math.PI / 2).rotateY(Math.PI / 2);
    const bandM = part(band, M.dark, { edges: false, outline: false });
    bandM.position.x = X_D;
    ch.add(bandM);
    const bandF = part(band.clone().rotateX(Math.PI), M.dark, { edges: false, outline: false });
    bandF.position.x = X_D;
    cutGroup.add(bandF);
    // פתחי האוויר (11 = שירות, 12 = מקסי)
    for (const [x, r] of [[PORT_S, R_S], [PORT_M, R_SP]]) {
      const pt = part(new THREE.CylinderGeometry(0.022, 0.022, 0.07, 14), M.alloy);
      pt.position.set(x, r + 0.03, 0);
      ch.add(pt);
    }
    // ממברנה (חצי): חרוט קטום בין השפה (קבועה) לצלחת (זזה)
    const diaGeo = new THREE.CylinderGeometry(R_S - 0.01, R_PL, 1, 36, 1, true, Math.PI / 2, Math.PI).translate(0, -0.5, 0).rotateZ(-Math.PI / 2);
    const dia = new THREE.Mesh(diaGeo, rubber);
    dia.position.x = X_D;
    ch.add(dia);
    const diaRim = new THREE.Mesh(new THREE.RingGeometry(R_PL, R_S - 0.01, 36, 1, -Math.PI / 2, Math.PI).rotateY(Math.PI / 2), rubber);
    ch.add(diaRim);
    // צלחת הדחיפה וזרוע ההפעלה (מוט הדחיפה)
    const plate = part(xCylG(R_PL, 0.02, 40), M.steel);
    ch.add(plate);
    const pushrod = part(xRod(0.02), M.alloy, { edges: false });
    root.add(pushrod);
    // הקפיץ המחזיר (בין הצלחת לדופן הקדמית)
    const retSpring = part(springGeometry(0.09, 4, 0.008).rotateZ(Math.PI / 2), M.dark, { edges: false });
    ch.add(retSpring);
    // תא המקסי: בוכנה, קפיץ חזק, מוט הקפיץ, בורג השחרור
    const piston = new THREE.Group();
    ch.add(piston);
    piston.add(part(xCylG(R_SP - 0.012, 0.04, 40), M.steel));
    const seal = new THREE.Mesh(new THREE.TorusGeometry(R_SP - 0.014, 0.008, 6, 40).rotateY(Math.PI / 2), rubber);
    piston.add(seal);
    const bigSpring = part(springGeometry(0.19, 7, 0.018).rotateZ(-Math.PI / 2), toon(C.spring), { edges: false });
    ch.add(bigSpring);
    const springRod = part(xRod(0.025), M.alloy, { edges: false });
    ch.add(springRod);
    const bolt = part(xRod(0.016), M.dark, { edges: false });
    bolt.position.x = X_P0 + 0.04;
    bolt.scale.x = X_R + 0.06 - bolt.position.x;
    ch.add(bolt);
    const boltHead = part(xCylG(0.04, 0.035, 6), M.dark);
    boltHead.position.x = X_R + 0.075;
    ch.add(boltHead);
    // האוויר בתאים (חצי גליל שקוף, הצבע לפי הלחץ)
    const airGeo = (r) => new THREE.CylinderGeometry(r, r, 1, 36, 1, false, Math.PI / 2, Math.PI).translate(0, 0.5, 0).rotateZ(-Math.PI / 2);
    const airMat = (hex) => new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0, depthWrite: false, side: DS });
    const airS = new THREE.Mesh(airGeo(R_S - 0.015), airMat(C.serv));
    const airM = new THREE.Mesh(airGeo(R_SP - 0.015), airMat(C.maxi));
    airS.renderOrder = airM.renderOrder = 2;
    ch.add(airS, airM);
    // airGeo נבנה לאורך +X (מ־0 עד 1): אוויר השירות מהדופן אחורה אל הממברנה (scale שלילי), אוויר המקסי מהדופן אל הבוכנה
    airS.position.x = X_W; airM.position.x = X_W2;

    /* ---------- שסתום רגל וידית מקסי, וקו האספקה מהמכל ---------- */
    // שני השסתומים: גוף גלילי עם טבעת בצבע המעגל שלו (כחול: שירות, אדום: מקסי)
    const valveMat = toon('#b4bfcd');
    const yCyl = (r, h, seg = 28) => new THREE.CylinderGeometry(r, r, h, seg);
    const FX = 0.42, HX = 1.32, VY = 1.2;
    const valve = (x, r, ring) => {
      const body = part(yCyl(r, 0.12), valveMat);
      body.position.set(x, VY, ZC);
      const band = part(yCyl(r + 0.004, 0.024), toon(ring), { edges: false });
      band.position.set(x, VY - 0.03, ZC);
      root.add(body, band);
    };
    valve(FX, 0.058, C.serv);
    valve(HX, 0.052, C.maxi);
    // שסתום רגל: הגוף מתחת לרצפה, הדוושה על ציר מעליה, ובוכנה קצרה ביניהן
    const floor = part(new THREE.BoxGeometry(0.36, 0.016, 0.18), toon('#8b95a5'));
    floor.position.set(FX + 0.01, VY + 0.068, ZC);
    root.add(floor);
    const HINGE = V3(FX + 0.15, VY + 0.092, ZC);
    const hinge = part(new THREE.CylinderGeometry(0.015, 0.015, 0.15, 14).rotateX(Math.PI / 2), M.dark);
    hinge.position.copy(HINGE);
    const hingeFoot = part(new THREE.BoxGeometry(0.036, 0.02, 0.15), M.dark);
    hingeFoot.position.set(HINGE.x, HINGE.y - 0.014, ZC);
    root.add(hinge, hingeFoot);
    const PEDAL_L = 0.3;
    const pedal = new THREE.Group();
    pedal.position.copy(HINGE);
    root.add(pedal);
    pedal.add(part(new THREE.BoxGeometry(PEDAL_L, 0.024, 0.14).translate(-PEDAL_L / 2, 0.012, 0), toon('#3f4a5a')));
    for (let k = 0; k < 5; k++) {
      const rib = part(new THREE.BoxGeometry(0.016, 0.009, 0.12), toon('#1f2733'), { edges: false });
      rib.position.set(-0.09 - k * 0.045, 0.028, 0);
      pedal.add(rib);
    }
    const plunger = part(yCyl(0.013, 1, 12).translate(0, 0.5, 0), M.steel, { edges: false });
    plunger.position.set(FX, VY + 0.06, ZC);
    root.add(plunger);
    // ידית מקסי: כיפה על הגוף, מוט עבה וידית אדומה עם תפס
    const dome = part(new THREE.CylinderGeometry(0.062, 0.062, 0.1, 28, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2), toon('#5b6676'));
    dome.position.set(HX, VY + 0.06, ZC);
    root.add(dome);
    const lever = new THREE.Group();
    lever.position.set(HX, VY + 0.07, ZC);
    root.add(lever);
    lever.add(part(new THREE.CylinderGeometry(0.012, 0.015, 0.2, 12).translate(0, 0.1, 0), M.steel, { edges: false }));
    const latch = part(yCyl(0.02, 0.03, 16), M.dark, { edges: false });
    latch.position.y = 0.165;
    lever.add(latch);
    const knob = part(new THREE.SphereGeometry(0.042, 20, 14), toon(C.maxi), { edges: false });
    knob.position.y = 0.215;
    lever.add(knob);
    // מכל האוויר (כ־8 bar) מאחורי השסתומים, וצינור אספקה קצר לכל אחד מהם
    const tube = (pts, col, r = 0.018) => part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, r, 8), toon(col), { edges: false });
    const ZT = ZC - 0.14, YT = VY + 0.005, TX0 = 0.62, TX1 = 1.12, RT = 0.07;
    const tankMat = toon('#93a4b8');
    const tankBody = part(xCylG(RT, TX1 - TX0, 32), tankMat);
    tankBody.position.set((TX0 + TX1) / 2, YT, ZT);
    root.add(tankBody);
    for (const x of [TX0, TX1]) {
      const cap = part(new THREE.SphereGeometry(RT, 24, 14), tankMat, { edges: false });
      cap.scale.x = 0.45;
      cap.position.set(x, YT, ZT);
      root.add(cap);
    }
    root.add(tube([V3(TX0 - 0.03, YT, ZT), V3(FX + 0.03, YT, ZT + 0.02), V3(FX, YT, ZC - 0.03)], '#94a3b8', 0.013));
    root.add(tube([V3(TX1 + 0.03, YT, ZT), V3(HX - 0.03, YT, ZT + 0.02), V3(HX, YT, ZC - 0.03)], '#94a3b8', 0.013));

    /* ---------- צינורות: שירות (כחול) ומקסי (אדום), נקרע בתקלה ---------- */
    const P_SERV = [V3(0.42, 1.16, ZC), V3(0.45, 1.05, ZC), V3(0.6, 0.99, ZC), V3(PORT_S, YCH + R_S + 0.065, ZC)];
    root.add(tube(P_SERV, C.serv));
    const BREAK = V3(1.1, 1.03, ZC);
    const P_MA = [V3(PORT_M, YCH + R_SP + 0.065, ZC), V3(0.95, 1.0, ZC), BREAK];
    root.add(tube(P_MA, C.maxi));
    const VALVE_M = V3(1.32, 1.16, ZC);
    const hoseB = new THREE.Group();
    hoseB.position.copy(VALVE_M);
    root.add(hoseB);
    hoseB.add(tube([BREAK, V3(1.25, 1.07, ZC), VALVE_M].map((p) => p.clone().sub(VALVE_M)), C.maxi));
    const burst = flash();
    burst.position.copy(BREAK);
    root.add(burst);

    /* ---------- זרימת אוויר ---------- */
    const flow = new THREE.Group();
    root.add(flow);
    const inS = V3(PORT_S, YCH + 0.05, ZC), inM = V3(PORT_M, YCH + 0.05, ZC);
    const sServ = stream([...P_SERV, inS], new THREE.Color(C.serv), { count: 16, size: 6, parent: flow });
    const sMaxi = stream([VALVE_M, V3(1.25, 1.07, ZC), BREAK, ...P_MA.slice(0, 2).reverse(), inM], new THREE.Color(C.maxi), { count: 18, size: 6, parent: flow });
    const sLeak = stream([inM, ...P_MA, V3(1.16, 1.12, ZC + 0.12), V3(1.22, 1.24, ZC + 0.3)], new THREE.Color(C.maxi), { count: 22, size: 7, parent: flow });

    /* ---------- pose ---------- */
    const cur = { s: 0, u: 0, psi: 0, delta: 0, f: forces(mod(state.theta, 360), state.rate) };
    let lastTheta = state.theta, lastPhi = mod(state.theta, 360), wheelAng = 0;
    const tmp = new THREE.Vector3();
    function pose(theta, dt, s) {
      curPS = s.rate;
      const step = Math.abs(theta - lastTheta) < 180 ? theta - lastTheta : 0;
      lastTheta = theta;
      const phi = mod(theta, 360);
      const f = forces(phi, s.rate);
      cur.f = f;
      // הגלגל: לפי המרחק שהמשאית עברה
      let dd = 0;
      if (step !== 0 && Math.abs(phi - lastPhi) < 180) dd = distAt(phi, s.rate) - distAt(lastPhi, s.rate);
      lastPhi = phi;
      wheelAng -= (dd / 0.5) * VIS;
      wheel.rotation.z = wheelAng;

      // מוט הדחיפה, המגבר, המפתח והסנדלים
      const stroke = f.x * S_C;
      const psi = Math.asin(Math.min(1, stroke / L_ARM));
      cur.s = stroke; cur.psi = psi; cur.u = f.u;
      slack.rotation.z = psi;
      cam.rotation.z = PSI_REST + psi;
      const delta = (RB * psi) / LEVER;
      cur.delta = delta;
      shoeL.rotation.z = delta;
      shoeR.rotation.z = -delta;
      // קפיץ הסנדלים: בין שתי נקודות שזזות עם הסנדלים
      const pL = SPR_L.clone().sub(V3(-AX, AY, 0)).applyAxisAngle(new THREE.Vector3(0, 0, 1), delta).add(V3(-AX, AY, 0));
      const pR = SPR_R.clone().sub(V3(AX, AY, 0)).applyAxisAngle(new THREE.Vector3(0, 0, 1), -delta).add(V3(AX, AY, 0));
      shoeSpring.position.set(pL.x, pL.y, 0.04);
      shoeSpring.rotation.z = Math.atan2(pR.y - pL.y, pR.x - pL.x);
      shoeSpring.scale.set(pR.distanceTo(pL), 1, 1);
      // חום ברפידות: לפי הכוח, רק כשהסנדלים נוגעים בתוף
      const touch = f.x > 0.999 ? clamp01(f.Fb / 12) : 0;
      liningMat.color.copy(LIN).lerp(HOT, touch * 0.85);

      // תא השירות: צלחת, ממברנה, קפיץ מחזיר, מוט דחיפה
      const xPlate = X_D - stroke;
      plate.position.x = xPlate - 0.012;
      dia.scale.x = Math.max(0.002, stroke);
      diaRim.position.x = xPlate - 0.001;
      diaRim.visible = stroke < 0.004;
      retSpring.position.x = xPlate - 0.022;
      retSpring.scale.x = Math.max(0.02, xPlate - 0.022 - (X_F + 0.012));
      const cx = -L_ARM * Math.sin(psi), cy = YC + L_ARM * Math.cos(psi);
      const ex = xPlate - 0.022, ey = YCH;
      pushrod.position.set(cx, cy, ZC);
      pushrod.rotation.z = Math.atan2(ey - cy, ex - cx);
      pushrod.scale.x = Math.hypot(ex - cx, ey - cy);

      // תא המקסי: בוכנה, קפיץ חזק, מוט הקפיץ
      const uT = f.u * S_C;
      const xPist = X_P0 - uT;
      piston.position.x = xPist + 0.02;
      bigSpring.position.x = xPist + 0.04;
      bigSpring.scale.x = X_R - 0.03 - (xPist + 0.04);
      const tip = X_D + 0.004 - uT;
      springRod.position.x = tip;
      springRod.scale.x = xPist - tip;

      // האוויר בתאים: אורך לפי המקום של הממברנה / הבוכנה, שקיפות לפי הלחץ
      airS.scale.x = -(X_W - xPlate);
      airS.material.opacity = f.ps > 0.05 ? 0.1 + 0.3 * clamp01(f.ps / 8) : 0;
      airM.scale.x = xPist - X_W2;
      airM.material.opacity = f.pm > 0.05 ? 0.08 + 0.3 * clamp01(f.pm / 8) : 0;

      // הדוושה והידית
      const press = smooth(ON - 3, ON, phi) * (1 - smooth(OFF, OFF + 3, phi));
      const pa = 0.38 - 0.22 * press;
      pedal.rotation.z = -pa;
      plunger.scale.y = HINGE.y + (HINGE.x - FX) * Math.tan(pa) - plunger.position.y;
      const drive = smooth(RELEASE - 4, RELEASE, phi) * (1 - smooth(PARK, PARK + 4, phi));
      lever.rotation.z = 0.55 - 1.1 * drive;

      // הצינור נקרע: הקצה מתנפנף, הבזק, ואוויר בורח
      const broken = phi >= BURST ? smooth(BURST, BURST + 4, phi) : 0;
      const wob = phi >= BURST ? Math.sin((phi - BURST) * 1.3) * Math.exp(-(phi - BURST) / 14) : 0;
      hoseB.rotation.z = 0.42 * broken + 0.12 * wob;
      const bump = phi >= BURST ? smooth(BURST, BURST + 1.2, phi) * (1 - smooth(BURST + 2.5, BURST + 12, phi)) : 0;
      burst.scale.setScalar(Math.max(0.001, 0.32 * bump));
      burst.material.opacity = clamp01(bump * 1.3);

      // זרמי האוויר: הכיוון והעוצמה לפי שינוי הלחץ
      const dps = pServ(phi + 0.5, s.rate) - pServ(Math.max(0, phi - 0.5), s.rate);
      sServ.mat.opacity = clamp01(Math.abs(dps) * 1.2);
      sServ.advance(step * Math.sign(dps) * 0.035);
      const dpm = pMaxi(Math.min(359.9, phi + 0.5)) - pMaxi(Math.max(0, phi - 0.5));
      const filling = phi < BURST && dpm > 0;
      sMaxi.mat.opacity = filling ? clamp01(dpm * 1.5) : 0;
      sMaxi.advance(step * 0.035);
      sLeak.mat.opacity = phi >= BURST ? clamp01(-dpm * 1.6) : 0;
      sLeak.advance(step * 0.04);
    }

    const cutAll = [cutGroup];
    cutGroup.visible = false;
    return {
      root,
      pose,
      setLayer(key, on) {
        if (key === 'cut') cutAll.forEach((g) => { g.visible = !on; });
        if (key === 'flow') flow.visible = on;
      },
      callouts: [
        { n: 1, name: 'תא בלם שירות', short: 'תא שירות', at: (v) => v.set(0.53, YCH + R_S, ZC) },
        { n: 2, name: 'תא מקסי (תא קפיץ)', short: 'תא מקסי', at: (v) => v.set(1.3, YCH + R_SP, ZC) },
        { n: 3, name: 'ממברנה', at: (v) => v.set(X_D - cur.s * 0.5, YCH + 0.21, ZC) },
        { n: 4, name: 'זרוע הפעלה (מוט דחיפה)', short: 'מוט דחיפה', at: (v) => v.set((X_F - L_ARM * Math.sin(cur.psi)) / 2, YCH - 0.01, ZC + 0.02) },
        { n: 5, name: 'קפיץ מחזיר', at: (v) => v.set(X_F + (X_D - cur.s - X_F) * 0.5, YCH - 0.09, ZC + 0.05) },
        { n: 6, name: 'קפיץ חזק (קפיץ הבלימה)', short: 'קפיץ חזק', at: (v) => v.set(1.25, YCH - 0.19, ZC + 0.1) },
        { n: 7, name: 'בורג שחרור', at: (v) => v.set(X_R + 0.08, YCH, ZC) },
        { n: 8, name: 'מגבר (Slack Adjuster)', short: 'מגבר', at: (v) => v.set(-Math.sin(cur.psi) * 0.18, YC + Math.cos(cur.psi) * 0.18, ZC + 0.03) },
        { n: 9, name: 'מפתח (S־cam)', short: 'מפתח S', at: (v) => v.set(0, YC + 0.06, 0.15) },
        { n: 10, name: 'סנדל ורפידה', at: (v) => { tmp.set(-0.52 + AX, -AY, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), cur.delta); return v.set(tmp.x - AX, tmp.y + AY, 0.17); } },
        { n: 11, name: 'תוף הבלם', at: (v) => v.set(0.424, -0.396, 0.2) },
        { n: 12, name: 'שסתום רגל (דוושה)', short: 'שסתום רגל', at: (v) => pedal.localToWorld(v.set(-0.2, 0.03, 0)) },
        { n: 14, name: 'מכל אוויר', at: (v) => v.set(0.87, YT + RT, ZT) },
        { n: 13, name: 'ידית מקסי', at: (v) => lever.localToWorld(v.set(0, 0.215, 0)) },
      ],
      readouts: [
        { label: 'מצב', value: ({ phase }) => ['שחרור בלם החניה', 'בלימת שירות', 'תקלה: הצינור נקרע', 'חניה'][phase] },
        { label: 'לחץ בתא המקסי', value: ({ phi }) => { const p = pMaxi(phi); return p < P_START ? { text: `${p.toFixed(1)} bar`, cls: 'hot' } : `${p.toFixed(1)} bar`; } },
        { label: 'לחץ בתא השירות', value: ({ phi, s }) => `${pServ(phi, s.rate).toFixed(1)} bar` },
        { label: 'הקפיץ החזק', value: ({ phi, s }) => { const f = forces(phi, s.rate); return f.Fsp > 0 ? { text: `בולם: ${f.Fsp.toFixed(1)} kN`, cls: 'hot' } : f.u > 0 ? 'זז (בין 4.5 ל־5.5 bar)' : { text: 'מכווץ, לא בולם', cls: 'on' }; } },
        { label: 'כוח על זרוע ההפעלה', value: ({ phi, s }) => `${forces(phi, s.rate).Fb.toFixed(1)} kN` },
        { label: 'מהירות', value: ({ phi, s }) => `${Math.round(speedAt(phi, s.rate) * 3.6)} קמ"ש` },
      ],
    };
  },
};

export { pMaxi, pServ, forces, speedAt, P_FULL, P_START, S_C, PSI_C, DELTA_C, SPRING_SPANS };
