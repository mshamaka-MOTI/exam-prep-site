/* =========================================================================
   מנגנון: ניהול טרמי ברכב חשמלי (Thermal Management) בתלת־ממד.
   כתוב במבנה של מנגנוני Inkworks (רישיון MIT), לאתר מוטיטק. מודל מקורי וסכמטי:
   הרכיבים מסודרים על לוח אחד כדי שאפשר יהיה לראות את כל הצנרת. ברכב אמיתי הסידור שונה בכל דגם.

   שלושה מעגלים:
     מעגל הקרר (Refrigerant, צנרת אלומיניום עם טבעות): מדחס, מעבה פנימי, שסתומי התפשטות,
       מחליף חום חיצוני (מעבה בקירור, מאייד במשאבת חום), מצנן הסוללה (Chiller) ומאייד.
     מעגל נוזל הקירור של הסוללה (Coolant, צנרת גומי חלקה): משאבה, גוף חימום PTC, לוח הקירור בסוללה, ה־Chiller.
     מעגל נוזל הקירור של ההנעה: משאבה, מהפך, מנוע, רדיאטור.
   שסתום ארבע־דרכי מחבר בין שני מעגלי נוזל הקירור: בנפרד, או בטור (ניצול חום שיורי).

   המשתנה היחיד: theta = זמן, במעלות. 360° = 40 שניות, ארבעה מצבים של 10 שניות:
     0°–90°    קירור הסוללה (חום או טעינה מהירה)
     90°–180°  חימום הסוללה בקור (PTC)
     180°–270° חימום התא במשאבת חום (Heat Pump)
     270°–360° חום המנוע והמהפך מחמם את הסוללה
   הערכים (טמפרטורות, הספקים, COP) לדוגמה בלבד.
   ========================================================================= */
import { mod, clamp01, smooth } from 'inkworks/kit.js';

const DEG_PER_S = 9;
const mode = (phi) => Math.min(3, Math.floor(mod(phi, 360) / 90));
const fracOf = (phi) => (mod(phi, 360) % 90) / 90;
/** עוצמת הזרימה בתוך מצב: נכנסת ויוצאת בהדרגה במעברים. */
const fadeOf = (phi) => { const l = mod(phi, 360) % 90; return smooth(1, 7, l) * (1 - smooth(85, 89.5, l)); };

// מזג האוויר: x = 0..1 מהמחוון (כמה קיצוני)
const hotAmb = (x) => 25 + 15 * x;            // 25..40°C
const coldAmb = (x) => 5 - 25 * x;            // 5..-20°C
const ambOf = (m, x) => (m === 0 ? hotAmb(x) : coldAmb(x));
const compKW = (m, x) => (m === 0 ? 2.5 + 3 * x : m === 2 ? 1.5 + 1.2 * x : 0);
const copOf = (x) => Math.max(1.4, 3.2 - 1.8 * x);
const PTC_KW = 5;
const U_BAT = 400;

/** טמפרטורת הסוללה (°C) לאורך התרחיש. */
function batteryT(phi, x) {
  const m = mode(phi), f = fracOf(phi);
  if (m === 0) return 44 + 4 * x - (13 + 4 * x) * smooth(0, 1, f);          // טעינה מהירה: מתקררת ל־31 בערך
  if (m === 1) { const a = Math.max(-10, coldAmb(x)); return a + (16 - a) * smooth(0, 1, f); }
  if (m === 2) return Math.max(-10, coldAmb(x)) + 4;
  return 6 + 10 * smooth(0, 1, f);
}
/** טמפרטורת האוויר שנכנס לתא (°C). */
function cabinT(phi, x) {
  const m = mode(phi), f = fracOf(phi);
  if (m === 0) return 12;
  if (m === 2) { const a = coldAmb(x); return a + (Math.min(42, 30 + 12 * copOf(x) / 3.2) - a) * smooth(0, 0.6, f); }
  return ambOf(m, x);
}
/** החשמל שמערכת החום לוקחת מהסוללה (kW). */
function thermalKW(phi, x) {
  const m = mode(phi), k = fadeOf(phi);
  return k * (m === 1 ? PTC_KW : m === 3 ? 0.2 : compKW(m, x) + 0.2);
}

const C = { cool: '#2f7de1', ptc: '#e5482f', hp: '#d98e04', waste: '#0d9488',
  hot: '#dc2626', warm: '#d97706', cold: '#2563eb', hv: '#f97316' };
const TEMP = { hot: 'חם', warm: 'פושר', cold: 'קר' };
const SHAPE = { hot: '▲', warm: '◆', cold: '●' };

/* ---------- הצנרת: נקודות (x, z, y) ---------- */
const Y = 0.3, UP = 0.55;
const SEG = {
  // מעגל הקרר
  R1: ['ref', [[0.82, -1.05], [0.6, -1.05], [0.6, -1.32], [-0.35, -1.32], [-0.35, -1.21]]],        // מדחס ← מעבה פנימי
  R2a: ['ref', [[-0.35, -0.79], [-0.35, -0.65], [0.4, -0.65]]],                                   // מעבה פנימי ← שסתום התפשטות 1
  R2b: ['ref', [[0.4, -0.65], [1.7, -0.65], [1.7, -0.9], [1.98, -0.9]]],                           // ← מחליף חום חיצוני
  R3a: ['ref', [[1.98, -0.2], [1.55, -0.2]]],                                                     // יציאה מהמחליף החיצוני
  R3b: ['ref', [[1.55, -0.2], [1.4, -0.2], [1.4, -0.4], [1.25, -0.4]]],                            // ← שסתום התפשטות 2
  R3c: ['ref', [[1.25, -0.4], [-0.15, -0.4]]],                                                    // ← דרך ה־Chiller
  R4: ['ref', [[-0.15, -0.4, Y], [-0.15, -0.4, UP], [-0.15, -1.5, UP], [-0.15, -1.5, Y]]],         // יניקה (מעל הצנרת)
  R5: ['ref', [[1.25, -0.4], [1.25, -0.52], [-0.75, -0.52], [-0.75, -0.79]]],                      // ענף המאייד
  R6: ['ref', [[-0.75, -1.21], [-0.75, -1.5], [-0.15, -1.5]]],                                     // יציאה מהמאייד
  R7a: ['ref', [[-0.15, -1.5], [1.0, -1.5]]],
  R8: ['ref', [[1.55, -0.2, Y], [1.55, -0.2, UP], [1.55, -1.5, UP], [1.55, -1.5, Y], [1.0, -1.5, Y]]], // עקיפה במשאבת חום
  R7b: ['ref', [[1.0, -1.5], [1.0, -1.2]]],                                                       // ← יניקת המדחס
  // מעגל הסוללה
  B1a: ['cool', [[0.63, 0.4], [-0.1, 0.4]]],                                                      // שסתום ← משאבה ← PTC
  B1b: ['cool', [[-0.1, 0.4], [-0.42, 0.4]]],                                                     // PTC ← סוללה
  B2: ['cool', [[-0.42, 0.4, Y], [-0.5, 0.4, 0.2], [-1.7, 0.4, 0.2], [-1.7, -0.25, 0.2], [-0.5, -0.25, 0.2], [-0.42, -0.25, Y]]], // לוח הקירור
  B3a: ['cool', [[-0.42, -0.25], [0.05, -0.25]]],
  B3b: ['cool', [[0.05, -0.25], [0.75, -0.25], [0.75, 0.33]]],                                    // דרך ה־Chiller ← שסתום
  // מעגל ההנעה
  M1a: ['cool', [[0.87, 0.45], [1.5, 0.45]]],
  M1b: ['cool', [[1.5, 0.45], [1.5, 0.3], [1.98, 0.3]]],                                         // ← רדיאטור
  M4: ['cool', [[1.5, 0.45], [1.5, 0.9], [1.75, 0.9]]],                                          // עקיפת הרדיאטור
  M2a: ['cool', [[1.98, 0.9], [1.75, 0.9]]],
  M2b: ['cool', [[1.75, 0.9], [1.75, 1.1], [-0.95, 1.1]]],                                       // משאבה ← מהפך ← מנוע
  M3: ['cool', [[-0.95, 1.1], [-1.15, 1.1], [-1.15, 0.8], [0.75, 0.8], [0.75, 0.57]]],            // חזרה לשסתום
};
/** בכל מצב: אילו קטעים זורמים, באיזו טמפרטורה, ובאיזו מהירות יחסית. */
const FLOW = [
  { R1: 'hot', R2a: 'hot', R2b: 'hot', R3a: 'warm', R3b: 'warm', R3c: 'cold', R4: 'cold', R5: 'cold', R6: 'cold', R7a: 'cold', R7b: 'cold',
    B1a: 'cold', B1b: 'cold', B2: 'cold', B3a: 'warm', B3b: 'cold', M1a: 'warm', M1b: 'warm', M2a: 'cold', M2b: 'cold', M3: 'warm' },
  { B1a: 'warm', B1b: 'hot', B2: 'hot', B3a: 'warm', B3b: 'warm' },
  { R1: 'hot', R2a: 'warm', R2b: 'cold', R3a: 'cold', R8: 'cold', R7b: 'cold' },
  { M3: 'hot', B1a: 'hot', B1b: 'hot', B2: 'warm', B3a: 'cold', B3b: 'cold', M1a: 'cold', M4: 'cold', M2b: 'cold' },
];
const PATH_TEXT = [
  'קרר: מדחס ← מעבה ← שסתום התפשטות ← Chiller ← מדחס · נוזל: סוללה ← Chiller ← סוללה',
  'נוזל: משאבה ← גוף חימום PTC ← סוללה ← משאבה (המדחס כבוי)',
  'קרר: מדחס ← מעבה פנימי (חום לתא) ← שסתום התפשטות ← מחליף חיצוני (חום מהאוויר) ← מדחס',
  'נוזל: מנוע ומהפך ← שסתום ארבע־דרכי ← סוללה ← עקיפת הרדיאטור ← מנוע (בטור)',
];

export default {
  id: 'evthermal3d',
  meta: {
    pageTitle: 'ניהול טרמי ברכב חשמלי בתלת־ממד: מעגלי הקירור והחימום',
    fig: 'איור 04',
    caption: 'רכב חשמלי · מערכת ניהול החום · ארבעה מצבים, 10 שניות כל אחד',
    title: 'איך רכב חשמלי <em>מעביר חום</em> ממקום למקום',
    lede: 'מעגל המיזוג, מצנן הסוללה (Chiller), גוף החימום PTC ומעגל המנוע והמהפך מחוברים בשסתומים. בכל מצב החום זורם בדרך אחרת.',
    titleBlock: { title: 'ניהול טרמי ברכב חשמלי', dwg: 'EV-TMS-737919', scale: 'סכמטי, ללא קנה מידה' },
    alt: 'מודל תלת־ממדי סכמטי של מערכת ניהול החום ברכב חשמלי: סוללת מתח גבוה עם לוח קירור, מצנן סוללה (Chiller), מדחס חשמלי, מעבה, שסתומי התפשטות, מאייד ומעבה פנימי, גוף חימום PTC, רדיאטור, משאבות, מהפך, מנוע ושסתום ארבע־דרכי',
    layout: 'sheet',
  },
  strings: {
    prevAria: 'חזרה למצב הקודם', nextAria: 'מעבר למצב הבא', stepping: 'עובר מצב',
    prev: 'מצב קודם', next: 'מצב הבא',
    time: 'זמן בתרחיש',
    valueText: (phase, deg) => `${phase}, ${Math.round(deg / DEG_PER_S)} שניות`,
    chartAria: 'גרף טמפרטורת הסוללה וצריכת החשמל של מערכת החום לאורך התרחיש. גררו כדי לזוז בזמן',
  },
  cycle: 360,
  start: 30,
  phases: [
    { name: 'קירור הסוללה', nick: 'חום בחוץ או טעינה מהירה', list: 'קירור הסוללה', short: 'קירור', key: 'Chiller', color: C.cool,
      text: 'ביום חם או בטעינה מהירה (DC, זרם ישר) הסוללה מתחממת. המדחס החשמלי (Compressor) דוחס את הקרר, והמעבה (Condenser) בחזית מוסר את החום לאוויר. שסתום ההתפשטות (Expansion Valve) מוריד את הלחץ ואת הטמפרטורה, והקרר הקר עובר במצנן הסוללה (Chiller) ולוקח חום מנוזל הקירור של הסוללה. חלק מהקרר עובר במאייד (Evaporator) ומקרר את התא. המנוע והמהפך מתקררים ברדיאטור (Radiator).' },
    { name: 'חימום הסוללה בקור', nick: 'גוף חימום PTC', list: 'חימום הסוללה', short: 'PTC', key: 'PTC', color: C.ptc,
      text: 'בקור הסוללה נותנת פחות הספק ולא מקבלת זרם טעינה גבוה. משאבת המים מזרימה את הנוזל דרך גוף החימום PTC (Positive Temperature Coefficient, מקדם טמפרטורה חיובי). הוא מחמם בחשמל מהסוללה, והנוזל החם מחמם את המודולים. המדחס כבוי. עדיף לחמם כשהרכב מחובר לטעינה (חימום מוקדם, Preconditioning).' },
    { name: 'חימום התא במשאבת חום', nick: 'Heat Pump', list: 'משאבת חום', short: 'משאבת חום', key: 'COP', color: C.hp,
      text: 'מעגל המיזוג עובד כמשאבת חום (Heat Pump). שסתום ההתפשטות שלפני המחליף החיצוני מוריד את הלחץ, והקרר הקר לוקח חום מהאוויר שבחוץ, גם כשקר. המדחס דוחס אותו, והקרר החם מוסר את החום במעבה הפנימי (Inner Condenser) לאוויר שנכנס לתא. על כל קילוואט שהמדחס צורך מקבלים 2–3 קילוואט חום: זה מקדם הביצוע (COP, Coefficient of Performance). ככל שקר יותר בחוץ, ה־COP יורד.' },
    { name: 'חום המנוע מחמם את הסוללה', nick: 'ניצול חום שיורי', list: 'חום שיורי', short: 'חום שיורי', key: 'בטור', color: C.waste,
      text: 'המנוע והמהפך (Inverter) מתחממים מעט בנסיעה. השסתום הארבע־דרכי (Four-Way Valve) מחבר את שני מעגלי נוזל הקירור בטור, והנוזל עוקף את הרדיאטור. החום של ההנעה עובר לסוללה כמעט בחינם: רק המשאבות צורכות חשמל.' },
  ],
  instances: { count: 1, label: 'מערכת', short: 'מערכת', offset: [0] },
  driver: {
    inputLabel: 'כמה קיצוני מזג האוויר',
    inputHint: 'ימינה: קיץ חם יותר וחורף קר יותר. המדחס עובד קשה יותר, וה־COP של משאבת החום יורד.',
    input: 0.4,
    start: 0.4,
    target: (x) => x,
    inputFormat: (x) => `קיץ ${Math.round(hotAmb(x))}°C · חורף ${Math.round(coldAmb(x))}°C`,
    inertia: 3,
    degPerSec: () => DEG_PER_S,
  },
  speeds: [4, 2, 1],
  speed: 1,
  gauge: { max: 70, red: 65, minor: 5, major: 10, tick: (v) => v - 20, label: 'סוללה °C', unit: '°C בסוללה',
    value: (s) => batteryT(mod(s.theta, 360), s.rate) + 20, readout: (v) => Math.round(v - 20) },
  chart: {
    label: 'טמפרטורת הסוללה וצריכת החשמל',
    aria: 'גרף טמפרטורת הסוללה וצריכת החשמל של מערכת החום לאורך התרחיש. גררו כדי לזוז בזמן',
    note: 'גררו על הגרף כדי לזוז בזמן. קו מלא: טמפרטורת הסוללה (מ־‎-20 עד 50°C). קו מקווקו: החשמל שמערכת החום לוקחת מהסוללה (עד 6 kW).',
    lift: {
      range: [0, 1],
      tick: 45,
      tickLabel: (d) => `${Math.round(d / DEG_PER_S)}`,
      labelAt: 300,
      first: { label: 'זמן (שניות)' },
      curves: [
        { label: 'טמפרטורת הסוללה', color: C.hot, dash: [], f: (t) => clamp01((batteryT(mod(t, 360), 0.4) + 20) / 70), labelAt: 20 },
        { label: 'חשמל למערכת החום', color: C.cool, dash: [7, 4], f: (t) => clamp01(thermalKW(mod(t, 360), 0.4) / 6), labelAt: 200 },
      ],
    },
  },
  layers: [{ key: 'casing', label: 'מרכב', on: true }, { key: 'flow', label: 'זרימה', on: true }],
  view: { target: [0.15, 0.25, -0.2], dir: [3.6, 8.2, 5.6], radius: 2.05, radiusCompact: 1.75, radiusFigure: 1.3, minDist: 4, maxDist: 24,
    box: [[-1.9, 0, -1.6], [2.25, 0.75, 1.25]] },
  compactCallouts: [1, 2, 3, 8],
  keyStates: [
    { at: 45, label: 'קירור הסוללה' },
    { at: 135, label: 'חימום הסוללה' },
    { at: 225, label: 'משאבת חום' },
    { at: 315, label: 'חום שיורי' },
  ],
  formula: ({ phi, s }) => {
    const m = mode(phi), x = s.rate;
    let html;
    if (m === 0) { const p = compKW(0, x), q = p * 2.4; html = `<bdi>Chiller</bdi> Q ≈ ${q.toFixed(1)} kW <bdi>(חום שיוצא מהסוללה)</bdi> · <bdi>מדחס</bdi> P = ${p.toFixed(1)} kW`; }
    else if (m === 1) html = `P = U · I = ${U_BAT} V · ${Math.round(PTC_KW * 1000 / U_BAT)} A = ${PTC_KW.toFixed(1)} kW <bdi>(גוף חימום PTC)</bdi>`;
    else if (m === 2) { const p = compKW(2, x), cop = copOf(x); html = `COP = Q ÷ P = ${(p * cop).toFixed(1)} kW ÷ ${p.toFixed(1)} kW = ${cop.toFixed(1)}`; }
    else html = `Q ≈ 1.5 kW <bdi>(מהמנוע והמהפך לסוללה)</bdi> · P ≈ 0.2 kW <bdi>(רק המשאבות)</bdi>`;
    return { html: `<span dir="ltr" class="formula">${html}</span>` };
  },

  build(kit, { state }) {
    const { THREE, part, ghost, toon, M, markLine, markMat, MARK_ON_RED, scene } = kit;
    const root = new THREE.Group();
    scene.add(root);
    const V3 = (x, z, y = Y) => new THREE.Vector3(x, y, z);
    // גודל הסימנים בפיקסלים של המסך: מתחשבים בצפיפות המסך, ובטלפון קצת קטן יותר
    const PX = kit.renderer.getPixelRatio() * (innerWidth < 700 ? 0.75 : 1);

    /* ---------- סימנים לטמפרטורה (צורה ולא רק צבע) ---------- */
    const shapeTex = (kind) => {
      const cv = document.createElement('canvas'); cv.width = cv.height = 32;
      const g = cv.getContext('2d');
      g.fillStyle = '#fff'; g.strokeStyle = '#161b26'; g.lineWidth = 2.5;
      g.beginPath();
      if (kind === 'hot') { g.moveTo(16, 3); g.lineTo(29, 27); g.lineTo(3, 27); g.closePath(); }
      else if (kind === 'warm') { g.moveTo(16, 2); g.lineTo(29, 16); g.lineTo(16, 30); g.lineTo(3, 16); g.closePath(); }
      else g.arc(16, 16, 12, 0, Math.PI * 2);
      g.fill(); g.stroke();
      return new THREE.CanvasTexture(cv);
    };
    const TEX = { hot: shapeTex('hot'), warm: shapeTex('warm'), cold: shapeTex('cold') };
    const COL = { hot: new THREE.Color(C.hot), warm: new THREE.Color(C.warm), cold: new THREE.Color(C.cold) };
    const NEUTRAL = new THREE.Color('#cbd5e1');

    /* ---------- צינור עם פינות מעוגלות ---------- */
    function roundPath(pts, r = 0.06) {
      const path = new THREE.CurvePath();
      let cur = pts[0].clone();
      for (let i = 1; i < pts.length - 1; i++) {
        const a = pts[i - 1], b = pts[i], c = pts[i + 1];
        const d1 = b.clone().sub(a), d2 = c.clone().sub(b);
        const rr = Math.min(r, d1.length() / 2, d2.length() / 2);
        const p1 = b.clone().addScaledVector(d1.normalize(), -rr), p2 = b.clone().addScaledVector(d2.normalize(), rr);
        if (cur.distanceTo(p1) > 1e-4) path.add(new THREE.LineCurve3(cur, p1));
        path.add(new THREE.QuadraticBezierCurve3(p1, b.clone(), p2));
        cur = p2;
      }
      path.add(new THREE.LineCurve3(cur, pts[pts.length - 1].clone()));
      return path;
    }
    const pipes = new THREE.Group(), flow = new THREE.Group();
    root.add(pipes, flow);
    const REF_MAT = toon('#dfe5ee'), COOL_MAT = toon('#4b5563');
    const ringGeo = new THREE.TorusGeometry(0.03, 0.007, 6, 16), RING_MAT = new THREE.MeshBasicMaterial({ color: 0x161b26 });
    const tmp = new THREE.Vector3(), tan = new THREE.Vector3();
    const streams = {};
    for (const [key, [kind, raw]] of Object.entries(SEG)) {
      const pts = raw.map(([x, z, y]) => V3(x, z, y ?? Y));
      const path = roundPath(pts);
      const len = path.getLength();
      const ref = kind === 'ref';
      const r = ref ? 0.02 : 0.032;
      pipes.add(part(new THREE.TubeGeometry(path, Math.max(8, Math.ceil(len * 40)), r, 8), ref ? REF_MAT : COOL_MAT, { edges: false }));
      // צנרת הקרר: טבעות לאורך הצינור (סימן שאינו צבע)
      if (ref) for (let d = 0.12; d < len - 0.06; d += 0.22) {
        const u = d / len;
        path.getPointAt(u, tmp); path.getTangentAt(u, tan);
        const ring = new THREE.Mesh(ringGeo, RING_MAT);
        ring.position.copy(tmp);
        ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan.clone().normalize());
        pipes.add(ring);
      }
      const count = Math.max(3, Math.round(len * (ref ? 3.2 : 2.8)));
      const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3));
      const mat = new THREE.PointsMaterial({ color: COL.cold, size: (ref ? 8 : 9) * PX, sizeAttenuation: false, map: TEX.cold, alphaTest: 0.05, transparent: true, opacity: 0, depthWrite: false, depthTest: false });
      const pts3 = new THREE.Points(geo, mat);
      pts3.renderOrder = 4;
      flow.add(pts3);
      const t = Array.from({ length: count }, (_, k) => (k + 0.5) / count);
      streams[key] = {
        mat, len, cls: 'cold',
        advance(ds) {
          const pos = geo.attributes.position;
          for (let k = 0; k < count; k++) {
            t[k] = mod(t[k] + ds / len, 1);
            path.getPointAt(t[k], tmp);
            pos.setXYZ(k, tmp.x, tmp.y + r * 0.2, tmp.z);
          }
          pos.needsUpdate = true;
        },
      };
      streams[key].advance(0);
    }

    /* ---------- רכיבים ---------- */
    const add = (obj, x, z, y = Y) => { obj.position.set(x, y, z); root.add(obj); return obj; };
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

    // סוללת מתח גבוה ולוח הקירור
    const battery = new THREE.Group();
    add(battery, -1.1, 0.05, 0);
    battery.add(part(box(1.45, 0.04, 1.05).translate(0, 0.02, 0), M.dark));
    const modMats = [];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      const mat = toon('#cbd5e1'); modMats.push(mat);
      const b = part(box(0.3, 0.12, 0.42), mat, { edges: 10 });
      b.position.set(-0.5 + i * 0.33, 0.1, j ? 0.24 : -0.24);
      battery.add(b);
    }
    battery.add(ghost(box(1.5, 0.24, 1.1).translate(0, 0.12, 0)));
    // כבל מתח גבוה כתום מהסוללה למדחס ול־PTC (הערה: רק סמל)
    const hvCable = (pts) => root.add(part(new THREE.TubeGeometry(roundPath(pts.map(([x, z, y]) => V3(x, z, y))), 40, 0.014, 6), toon(C.hv), { edges: false }));
    hvCable([[-1.6, -0.5, 0.12], [-1.6, -0.6, 0.12], [-1.6, -1.62, 0.12], [1.0, -1.62, 0.12], [1.0, -1.62, 0.2], [1.0, -1.18, 0.2]]);
    hvCable([[-0.6, 0.55, 0.12], [-0.1, 0.55, 0.12], [-0.1, 0.48, 0.2]]);

    // מצנן הסוללה (Chiller): קרר מצד אחד, נוזל קירור מהצד השני
    const chillMat = toon('#dbe4ee');
    const chiller = add(part(box(0.42, 0.2, 0.3), chillMat), 0.25, -0.32);
    for (let k = -2; k <= 2; k++) { const fin = new THREE.Mesh(box(0.004, 0.2, 0.3), new THREE.MeshBasicMaterial({ color: 0x161b26 })); fin.position.set(0.25 + k * 0.07, Y, -0.32); root.add(fin); }

    // מדחס חשמלי (Compressor)
    const compressor = new THREE.Group(); add(compressor, 1.0, -1.05);
    const compMat = toon('#a4afbe');
    compressor.add(part(new THREE.CylinderGeometry(0.13, 0.13, 0.36, 28).rotateZ(Math.PI / 2), compMat, { edges: 24 }));
    const compMarkGroup = new THREE.Group(); compMarkGroup.position.set(0.185, 0, 0); compMarkGroup.rotation.y = Math.PI / 2;
    // סימני סיבוב. המדחס והמנוע מתחממים לכתום כשהם עובדים, ולכן הפס עליהם כהה
    const cm = markLine(0.095, 0.015, { normal: 'z', width: 0.05, color: MARK_ON_RED }); compMarkGroup.add(cm); compressor.add(compMarkGroup);

    // מחליף חום חיצוני (מעבה / מאייד) ורדיאטור בחזית, ומאווררים
    const ohxMat = toon('#dbe4ee'), radMat = toon('#dbe4ee');
    const ohx = add(part(box(0.07, 0.5, 0.85), ohxMat), 2.03, -0.55, 0.35);
    const rad = add(part(box(0.07, 0.5, 0.8), radMat), 2.03, 0.6, 0.35);
    for (const [z0, w] of [[-0.55, 0.85], [0.6, 0.8]]) for (let k = 1; k < 8; k++) {
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V3(2.07, z0 - w / 2 + k * w / 8, 0.12), V3(2.07, z0 - w / 2 + k * w / 8, 0.58)]), kit.lineMat);
      root.add(l);
    }
    const fans = [];
    for (const z of [-0.55, 0.6]) {
      const f = new THREE.Group(); add(f, 2.16, z, 0.35);
      f.add(part(new THREE.TorusGeometry(0.2, 0.012, 6, 32).rotateY(Math.PI / 2), M.dark, { edges: false }));
      const hub = new THREE.Group(); f.add(hub);
      for (let k = 0; k < 4; k++) { const b = part(box(0.01, 0.17, 0.06).translate(0, 0.09, 0), k === 0 ? markMat(MARK_ON_RED) : M.steel, { outline: k === 0 }); b.rotation.x = k * Math.PI / 2; hub.add(b); }   // להב אחד כהה (מאחוריו מחליף חום שנצבע אדום או כחול)
      fans.push(hub);
    }

    // שסתומי התפשטות (Expansion Valve)
    const exvMats = [];
    const exv = (x, z) => { const g = new THREE.Group(); add(g, x, z); const mat = toon('#c3ccd8'); exvMats.push(mat);
      g.add(part(box(0.1, 0.09, 0.09), mat)); g.add(part(new THREE.CylinderGeometry(0.025, 0.025, 0.1, 12).translate(0, 0.09, 0), M.steel, { outline: false })); return g; };
    const exv1 = exv(0.4, -0.65), exv2 = exv(1.05, -0.4), exv3 = exv(-0.75, -0.65);

    // יחידת מיזוג התא (HVAC): מאייד ומעבה פנימי, ואוויר שזורם לתא
    const hvac = add(ghost(box(0.75, 0.5, 0.55)), -0.55, -1.0, 0.33);
    const evapMat = toon('#dbe4ee'), icondMat = toon('#dbe4ee');
    const evap = add(part(box(0.06, 0.4, 0.42), evapMat), -0.75, -1.0, 0.33);
    const icond = add(part(box(0.06, 0.4, 0.42), icondMat), -0.35, -1.0, 0.33);
    const airPath = roundPath([V3(-1.05, -1.0, 0.45), V3(0.05, -1.0, 0.45)]);
    const airN = 9, airGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(airN * 3), 3));
    const airMat = new THREE.PointsMaterial({ color: COL.cold, size: 8 * PX, sizeAttenuation: false, map: TEX.cold, alphaTest: 0.05, transparent: true, opacity: 0, depthWrite: false, depthTest: false });
    const air = new THREE.Points(airGeo, airMat); air.renderOrder = 4; flow.add(air);
    const airT = Array.from({ length: airN }, (_, k) => k / airN);

    // גוף חימום PTC
    const ptcMat = toon('#c3ccd8');
    const ptc = add(part(box(0.2, 0.16, 0.16), ptcMat), -0.1, 0.4);
    const zig = []; for (let k = 0; k <= 8; k++) zig.push(V3(-0.18 + k * 0.02, 0.48, 0.4 + (k % 2 ? 0.05 : -0.05)));
    root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(zig), kit.lineMat));

    // משאבות מים (Pump)
    const pump = (x, z) => { const g = new THREE.Group(); add(g, x, z); g.add(part(new THREE.CylinderGeometry(0.08, 0.08, 0.14, 24), M.steel));
      const imp = new THREE.Group(); imp.position.y = 0.072; imp.add(markLine(0.072, 0.0, { normal: 'z', width: 0.04 })); imp.children[0].rotation.x = -Math.PI / 2; g.add(imp); return imp; };
    const impB = pump(0.3, 0.4), impM = pump(1.3, 1.1);

    // מהפך (Inverter) ומנוע חשמלי
    const invMat = toon('#9aa6b6'), motMat = toon('#a4afbe');
    const inverter = add(part(box(0.32, 0.14, 0.26), invMat), 0.5, 1.1, 0.32);
    const motor = new THREE.Group(); add(motor, -0.45, 1.1);
    motor.add(part(new THREE.CylinderGeometry(0.15, 0.15, 0.46, 28).rotateZ(Math.PI / 2), motMat, { edges: 24 }));
    const rotor = new THREE.Group(); rotor.position.x = -0.235; rotor.rotation.y = Math.PI / 2; rotor.add(markLine(0.11, 0.015, { normal: 'z', width: 0.055, color: MARK_ON_RED })); motor.add(rotor);

    // שסתום ארבע־דרכי (Four-Way Valve): הפס מראה אם המעגלים נפרדים או בטור
    const valve = new THREE.Group(); add(valve, 0.75, 0.45);
    valve.add(part(new THREE.CylinderGeometry(0.12, 0.12, 0.14, 28), toon('#e2e8f0')));
    const vBar = part(box(0.2, 0.02, 0.04), toon('#161b26'), { outline: false }); vBar.position.y = 0.08; valve.add(vBar);
    // שסתום עקיפה של הקרר, ושסתום עקיפת הרדיאטור
    const bpv = add(part(box(0.08, 0.08, 0.08), toon('#c3ccd8')), 1.55, -1.05, UP);
    const rbv = add(part(box(0.08, 0.08, 0.08), toon('#e2e8f0')), 1.5, 0.45);

    /* ---------- מרכב (קווים נסתרים) ---------- */
    const casing = new THREE.Group(); root.add(casing);
    const body = ghost(box(4.5, 0.7, 3.2)); body.position.set(0.15, 0.35, -0.2); casing.add(body);

    /* ---------- pose ---------- */
    let lastTheta = state.theta, spin = 0, lastMode = -1;
    const heatTint = (mat, cls, k) => mat.color.copy(NEUTRAL).lerp(COL[cls], k);
    function pose(theta, dt, s) {
      const step = Math.abs(theta - lastTheta) < 90 ? theta - lastTheta : 0;
      lastTheta = theta;
      const phi = mod(theta, 360), m = mode(phi), k = fadeOf(phi), x = s.rate;
      const F = FLOW[m];
      if (m !== lastMode) {
        for (const [key, st] of Object.entries(streams)) { const cls = F[key]; if (cls) { st.cls = cls; st.mat.color.copy(COL[cls]); st.mat.map = TEX[cls]; } }
        lastMode = m;
      }
      const v = step * 0.03;
      for (const [key, st] of Object.entries(streams)) {
        const on = F[key] ? 1 : 0;
        st.mat.opacity = on * k;
        if (on) st.advance(v * (m === 3 ? 0.7 : 1));
      }
      spin += step * 0.25;
      const comp = m === 0 || m === 2;
      compMarkGroup.rotation.x = comp ? spin * 3 : compMarkGroup.rotation.x;
      heatTint(compMat, 'warm', comp ? 0.55 * k : 0);
      impB.rotation.y = (m !== 2) ? spin * 2 : impB.rotation.y;
      impM.rotation.y = (m === 0 || m === 3) ? spin * 2 : impM.rotation.y;
      rotor.rotation.x = m === 3 ? spin * 4 : rotor.rotation.x;
      fans[0].rotation.x = comp ? spin * 2.5 : fans[0].rotation.x;
      fans[1].rotation.x = m === 0 ? spin * 2.5 : fans[1].rotation.x;
      // צבע הרכיבים לפי מה שהם עושים עכשיו
      heatTint(chillMat, 'cold', m === 0 ? 0.8 * k : 0);
      heatTint(ohxMat, m === 0 ? 'hot' : 'cold', comp ? 0.7 * k : 0);
      heatTint(radMat, 'warm', m === 0 ? 0.6 * k : 0);
      heatTint(evapMat, 'cold', m === 0 ? 0.75 * k : 0);
      heatTint(icondMat, 'hot', m === 2 ? 0.8 * k : 0);
      heatTint(ptcMat, 'hot', m === 1 ? 0.9 * k : 0);
      heatTint(invMat, 'warm', m === 0 || m === 3 ? 0.5 * k : 0);
      heatTint(motMat, 'warm', m === 0 || m === 3 ? 0.5 * k : 0);
      exvMats.forEach((mm, i) => heatTint(mm, 'cold', ((m === 0 && i !== 0) || (m === 2 && i === 0)) ? 0.7 * k : 0));
      vBar.rotation.y = m === 3 ? Math.PI / 4 : -Math.PI / 4;
      // הסוללה: קרה, תקינה או חמה
      const tb = batteryT(phi, x);
      const bc = tb > 30 ? COL.hot : tb < 12 ? COL.cold : null;
      const bk = tb > 30 ? clamp01((tb - 30) / 15) : tb < 12 ? clamp01((12 - tb) / 20) : 0;
      for (const mm of modMats) { mm.color.copy(NEUTRAL); if (bc) mm.color.lerp(bc, 0.75 * bk); }
      // אוויר לתא: קר אחרי המאייד, חם אחרי המעבה הפנימי
      const airOn = m === 0 || m === 2;
      const airCls = m === 2 ? 'hot' : 'cold';
      airMat.color.copy(COL[airCls]); airMat.map = TEX[airCls]; airMat.opacity = airOn ? k * 0.9 : 0;
      const pos = airGeo.attributes.position;
      for (let i = 0; i < airN; i++) { if (airOn) airT[i] = mod(airT[i] + step * 0.004, 1); airPath.getPointAt(airT[i], tmp); pos.setXYZ(i, tmp.x, tmp.y, tmp.z); }
      pos.needsUpdate = true;
    }

    const legend = '▲ חם · ◆ פושר · ● קר';
    return {
      root,
      pose,
      setLayer(key, on) {
        if (key === 'casing') casing.visible = on;
        if (key === 'flow') flow.visible = on;
      },
      callouts: [
        { n: 1, name: 'סוללת מתח גבוה ולוח קירור', at: (v) => v.set(-1.1, 0.24, -0.45) },
        { n: 2, name: 'מצנן הסוללה (Chiller)', at: (v) => v.set(0.25, 0.42, -0.32) },
        { n: 3, name: 'מדחס חשמלי (Compressor)', at: (v) => v.set(1.0, 0.45, -1.05) },
        { n: 4, name: 'מעבה (Condenser), במשאבת חום: מאייד', at: (v) => v.set(2.03, 0.62, -0.55) },
        { n: 5, name: 'שסתום התפשטות (Expansion Valve)', at: (v) => v.set(1.05, 0.45, -0.4) },
        { n: 6, name: 'מאייד (Evaporator)', at: (v) => v.set(-0.75, 0.56, -1.0) },
        { n: 7, name: 'מעבה פנימי (Inner Condenser): חום לתא', at: (v) => v.set(-0.35, 0.56, -1.0) },
        { n: 8, name: 'גוף חימום PTC', at: (v) => v.set(-0.1, 0.5, 0.4) },
        { n: 9, name: 'רדיאטור (Radiator)', at: (v) => v.set(2.03, 0.62, 0.6) },
        { n: 10, name: 'משאבת מים: סוללה', at: (v) => v.set(0.3, 0.42, 0.4) },
        { n: 11, name: 'משאבת מים: הנעה', at: (v) => v.set(1.3, 0.42, 1.1) },
        { n: 12, name: 'מהפך (Inverter)', at: (v) => v.set(0.5, 0.42, 1.1) },
        { n: 13, name: 'מנוע חשמלי', at: (v) => v.set(-0.45, 0.47, 1.1) },
        { n: 14, name: 'שסתום ארבע־דרכי (Four-Way Valve)', at: (v) => v.set(0.75, 0.42, 0.45) },
      ],
      readouts: [
        { label: 'מצב', value: ({ phase }) => ['קירור הסוללה', 'חימום הסוללה (PTC)', 'חימום התא (משאבת חום)', 'חום המנוע לסוללה'][phase] },
        { label: 'טמפרטורת חוץ', value: ({ phi, s }) => `${Math.round(ambOf(mode(phi), s.rate))}°C` },
        { label: 'טמפרטורת הסוללה', value: ({ phi, s }) => { const t = batteryT(phi, s.rate); return t > 35 ? { text: `${Math.round(t)}°C ▲ חמה`, cls: 'hot' } : t < 10 ? { text: `${Math.round(t)}°C ● קרה`, cls: '' } : { text: `${Math.round(t)}°C תקינה`, cls: 'on' }; } },
        { label: 'מדחס (Compressor)', value: ({ phi, s }) => { const p = compKW(mode(phi), s.rate); return p ? { text: `פועל, ${p.toFixed(1)} kW`, cls: 'hot' } : 'כבוי'; } },
        { label: 'גוף חימום PTC', value: ({ phi }) => (mode(phi) === 1 ? { text: `פועל, ${PTC_KW} kW`, cls: 'hot' } : 'כבוי') },
        { label: 'מקדם ביצוע (COP)', value: ({ phi, s }) => (mode(phi) === 2 ? copOf(s.rate).toFixed(1) : '–') },
        { label: 'אוויר לתא', value: ({ phi, s }) => { const m = mode(phi); return m === 0 || m === 2 ? `${Math.round(cabinT(phi, s.rate))}°C` : 'המאוורר כבוי'; } },
        { label: 'שסתום ארבע־דרכי', value: ({ phi }) => (mode(phi) === 3 ? 'המעגלים בטור' : 'מעגלים נפרדים') },
        { label: 'מסלול הזרימה', value: ({ phi }) => PATH_TEXT[mode(phi)] },
        { label: 'מקרא', value: () => `${legend} · צינור עם טבעות: קרר · צינור חלק: נוזל קירור` },
      ],
    };
  },
};

export { mode, batteryT, cabinT, thermalKW, copOf, compKW, FLOW, SEG, TEMP, SHAPE };
