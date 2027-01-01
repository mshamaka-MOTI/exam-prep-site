/* =========================================================================
   מנגנון: חיישן מיקום גל ארכובה מסוג הול (CKP, Crankshaft Position Sensor) מול גלגל שיניים 60−2.
   כתוב במבנה של מנגנוני Inkworks (רישיון MIT), לאתר מוטיטק.

   המשתנה היחיד: theta = זווית גל הארכובה במעלות. המרווח (שתי השיניים החסרות) מגיע לחיישן ב־174°,
   כך שבגרף הוא באמצע ולא חתוך בקצוות. w = theta − 174 = הזווית מתחילת המרווח.
   הגלגל: 60 מקומות של 6° כל אחד. מקומות 0 ו־1 ריקים (השיניים החסרות), ובשאר 58 שיניים ברוחב 3°.
   בדוגמה הזו בוכנה 1 בנקודה המתה העליונה (נמ"ע) כשהשן ה־14 אחרי המרווח מול החיישן (93° אחרי תחילת המרווח).
   האות: שן מול החיישן = שדה חזק = 5 V, רווח = 0 V (יש חיישנים הפוכים). התדר: n/60 · 60 = n הרץ.
   להשוואה, בגרף גם האות של חיישן השראתי: מתח שתלוי בקצב השינוי של השדה, ולכן גדל עם הסל"ד.
   ========================================================================= */
import { mod, clamp01, smooth, D2R } from 'inkworks/kit.js';

const G = 174;                             // תחילת המרווח מול החיישן (זווית בגרף)
const TDC_W = 93;                          // נמ"ע של בוכנה 1: 93° אחרי תחילת המרווח (השן ה־14)
const TDC = G + TDC_W;                     // = 267° בגרף
const wOf = (phi) => mod(phi - G, 360);    // הזווית מתחילת המרווח
const rpmOf = (x) => 3000 * x;
/** כמה שן קרובה למרכז החיישן (0..1): 1 מול השן, 0 באמצע הרווח. */
function toothB(phi) {
  const p = wOf(phi), k = Math.floor(p / 6);
  let best = 0;
  for (const kk of [k - 1, k, k + 1]) {
    if (mod(kk, 60) < 2) continue;
    best = Math.max(best, 1 - smooth(0.8, 2.2, Math.abs(p - (kk * 6 + 3))));
  }
  return best;
}
const signal = (phi) => (toothB(phi) >= 0.5 ? 1 : 0);
/** אות של חיישן השראתי באותו מקום (להשוואה): פרופורציוני לשינוי השדה, והמשרעת גדלה עם הסל"ד. */
const SLOPE = 1.5 / 1.4;
const inductive = (phi, rpm) => (-(toothB(phi + 0.3) - toothB(phi - 0.3)) / 0.6 / SLOPE) * Math.min(1, rpm / 2000);
/** מספר השן מול החיישן (1..58), או 0 במרווח / ברווח. */
function toothNo(phi) {
  const p = wOf(phi), k = Math.floor(p / 6);
  if (k < 2) return 0;
  return Math.abs(p - (k * 6 + 3)) <= 1.5 ? k - 1 : 0;
}
let curRPM = rpmOf(0.27);

const C = { gap: '#dc2626', count: '#2563eb', tdc: '#d97706', rest: '#0d9488', hall: '#16a34a', ind: '#64748b', field: '#a21caf', N: '#dc2626', S: '#2563eb' };
// גאומטריה
const R_TIP = 0.7, R_ROOT = 0.63, W_T = 0.1;     // הגלגל
const AIR = 0.03;                                 // מרווח האוויר (מוגדל כדי שיראו אותו; במציאות כ־1 מ"מ)
const X_TIP = R_TIP + AIR;
const CR = 0.22, ROD = 0.72, ZC = -0.62;          // ארכובה, טלטל, מישור הבוכנה
const PIN0 = 180 + TDC - 90;                      // זווית פין הארכובה על הגלגל (בנמ"ע הפין למעלה)
const ZOOM = [1.22, 0.86, 0.12];                  // מרכז ההגדלה של שכבת ההול

const LABELS = [[1, 12, 5, 3], [1, 2, 7], [1, 12, 4, 3], [12, 11, 9, 10]];

export default {
  id: 'ckp3d',
  meta: {
    pageTitle: 'חיישן גל ארכובה (הול) בתלת־ממד',
    fig: 'איור 05',
    caption: 'חיישן הול מול גלגל 60−2 על גל הארכובה · מבט מקדימה',
    title: 'איך המחשב <em>יודע איפה</em> הבוכנה',
    lede: 'כל שן שחולפת מול חיישן ההול משנה את השדה המגנטי, והחיישן מוציא אות מרובע. שתי השיניים החסרות הן נקודת הייחוס.',
    titleBlock: { title: 'חיישן CKP מסוג הול', dwg: 'CKP-97007', scale: 'ללא קנה מידה' },
    alt: 'מודל תלת־ממדי של חיישן מיקום גל ארכובה מסוג הול: גלגל שיניים 60−2 על גל הארכובה, חיישן עם מגנט ושבב הול מול השיניים, הגדלה של שכבת ההול, בוכנה 1 ומחשב המנוע',
    layout: 'sheet',
  },
  strings: {
    prevAria: 'חזרה לשלב הקודם', nextAria: 'מעבר לשלב הבא', stepping: 'עובר שלב',
    prev: 'שלב קודם', next: 'שלב הבא',
    time: 'זווית גל הארכובה',
    valueText: (phase, deg) => `${phase}, ${Math.round(deg)}°`,
    chartAria: 'גרף האות של חיישן ההול ושל חיישן השראתי לאורך סיבוב אחד של גל הארכובה. גררו כדי לסובב את הגל',
  },
  cycle: 360,
  start: 140,
  bounds: () => [0, G, G + 12, TDC - 6],
  phases: [
    { name: 'שן אחרי שן', nick: 'כל שן = 6°', list: 'שיניים', short: 'שיניים', key: 'אות מרובע', color: C.count,
      text: 'כל שן שעוברת מול החיישן מחזקת את השדה המגנטי בשבב ההול, והאות קופץ ל־5 V. ברווח בין השיניים השדה נחלש, והאות יורד ל־0 V. כל שן היא 6° של גל הארכובה (360° ÷ 60). הסתכלו על הגלגל: המרווח של השיניים החסרות מתקרב לחיישן.' },
    { name: 'השיניים החסרות', nick: 'נקודת הייחוס', list: 'שיניים חסרות', short: 'מרווח', key: 'אות נמוך ארוך', color: C.gap,
      text: 'מול החיישן עובר המרווח של שתי השיניים החסרות. השדה המגנטי חלש יותר זמן, והאות נשאר 0 V כמעט פי חמישה יותר זמן מרווח רגיל. כך מחשב המנוע (ECU, Engine Control Unit) מזהה את נקודת הייחוס בכל סיבוב.' },
    { name: 'סופרים מהמרווח', nick: 'שן 1, 2, 3...', list: 'ספירה', short: 'ספירה', key: 'כל שן = 6°', color: C.rest,
      text: 'אחרי המרווח המחשב מתחיל לספור מחדש: שן 1, שן 2, שן 3... כל שן מוסיפה 6°. הוא לא רואה את הבוכנה, אבל הוא יודע בדיוק כמה הגל הסתובב מאז המרווח, ולכן גם איפה הבוכנות.' },
    { name: 'נמ"ע של בוכנה 1', nick: 'השן ה־14', list: 'נמ"ע 1', short: 'נמ"ע', key: 'מיקום ידוע', color: C.tdc,
      text: 'השן ה־14 אחרי המרווח מול החיישן: הגל סובב 93° מתחילת המרווח, ובוכנה 1 בנקודה המתה העליונה (נמ"ע). המרחק הזה קבוע בכל מנוע, ולכן המחשב יודע מתי להזריק ולהצית. כדי לדעת אם זו דחיסה או פליטה, הוא נעזר גם בחיישן גל הזיזים. מספר הפולסים בשנייה נותן את הסל"ד, וגובה האות של חיישן הול קבוע בכל מהירות.' },
  ],
  instances: { count: 1, label: 'חיישן', short: 'חיישן', offset: [0] },
  driver: {
    inputLabel: 'סל"ד',
    inputHint: 'מהירות המנוע. בחיישן הול גובה האות קבוע בכל מהירות, גם ב־0. באות ההשראתי (בגרף, להשוואה) המשרעת גדלה עם הסל"ד, ובעמידה אין אות.',
    input: 0.27,
    start: rpmOf(0.27),
    target: (x) => rpmOf(x),
    inputFormat: (x) => `${Math.round(rpmOf(x) / 10) * 10} סל"ד`,
    inertia: 2.5,
    degPerSec: (rpm) => rpm * 6,
  },
  speeds: [800, 200, 50],
  speed: 200,
  gauge: { max: 3000, minor: 250, major: 1000, tick: (v) => v / 1000, label: '×1000 סל"ד', unit: 'סל"ד',
    value: (s) => s.rate, readout: (v) => Math.round(v / 10) * 10 },
  chart: {
    label: 'האות בחוט האות',
    aria: 'גרף האות של חיישן ההול ושל חיישן השראתי לאורך סיבוב אחד של גל הארכובה. גררו כדי לסובב את הגל',
    note: 'גררו על הגרף כדי לסובב את הגל. למעלה: חיישן ההול, 0 V או 5 V. למטה, להשוואה: חיישן השראתי, גל חילופין שגדל עם הסל"ד. בשני האותות המרווח בולט.',
    lift: {
      range: [0, 1],
      tick: 30,
      labelAt: 320,
      first: { label: 'זווית גל הארכובה' },
      shade: { color: C.gap, label: 'המרווח', spans: [[G - 1.5, G + 13.5]] },
      marks: [{ at: TDC, label: 'נמ"ע 1' }],
      curves: [
        { label: 'חיישן הול', color: C.hall, dash: [], f: (t) => 0.56 + 0.36 * signal(t), labelAt: 40 },
        { label: 'השראתי (להשוואה)', color: C.ind, dash: [], f: (t) => 0.24 + 0.19 * inductive(t, curRPM), labelAt: 100 },
      ],
    },
  },
  layers: [{ key: 'zoom', label: 'הגדלה', on: true }, { key: 'field', label: 'שדה מגנטי', on: true }],
  view: { target: [0.52, 0.28, -0.2], dir: [2.4, 1.6, 7], radius: 1.25, radiusCompact: 1.75, radiusFigure: 1.2, minDist: 3, maxDist: 20,
    box: [[-0.75, -0.75, -0.95], [1.82, 1.32, 0.3]] },
  // התוויות שמוצגות בטלפון: בכל שלב רק אלה שמדברים עליהן. לוח התוויות קורא את הרשימה בכל ציור
  get compactCallouts() { const s = globalThis.__sheet; return LABELS[s ? s.api.phaseOf(s.state.phi[s.state.focus]) : 0]; },
  keyStates: [
    { at: 147, label: 'שן מול החיישן' },
    { at: 150, label: 'רווח בין שיניים' },
    { at: G + 6, label: 'השיניים החסרות' },
    { at: TDC, label: 'נמ"ע בוכנה 1' },
  ],
  // לתרשים השטוח שבדף (Ckp3dLab.astro): הזווית מתחילת המרווח
  flat: (s) => wOf(s.theta),
  formula: ({ s }) => {
    const n = Math.round(s.rate / 10) * 10;
    return { n, html: `<span dir="ltr" class="formula">f = (n ÷ 60) · 60 = (${n} ÷ 60) · 60 = ${n} Hz <bdi>(60 מקומות של שיניים בסיבוב)</bdi></span>` };
  },

  build(kit) {
    const { THREE, part, ghost, toon, M, stream, scene, inkRing, ghostLine, markLine } = kit;
    const root = new THREE.Group();
    scene.add(root);
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const zCyl = (r, len, seg = 32) => new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2);
    const xCylG = (r, len, seg = 32) => new THREE.CylinderGeometry(r, r, len, seg).rotateZ(Math.PI / 2);

    /* ---------- גל הארכובה וגלגל 60−2 (מסתובבים יחד) ---------- */
    const crank = new THREE.Group();
    root.add(crank);
    const sh = new THREE.Shape();
    const P = (r, a) => [r * Math.cos(a * D2R), r * Math.sin(a * D2R)];
    sh.moveTo(...P(R_ROOT, 0));
    for (let k = 0; k < 60; k++) {
      const a = k * 6;
      if (k < 2) { for (let j = 1; j <= 3; j++) sh.lineTo(...P(R_ROOT, a + j * 2)); continue; }
      sh.lineTo(...P(R_ROOT, a + 1.5)); sh.lineTo(...P(R_TIP, a + 1.5)); sh.lineTo(...P(R_TIP, a + 3)); sh.lineTo(...P(R_TIP, a + 4.5)); sh.lineTo(...P(R_ROOT, a + 4.5)); sh.lineTo(...P(R_ROOT, a + 6));
    }
    const hole = new THREE.Path(); hole.absarc(0, 0, 0.1, 0, Math.PI * 2, true); sh.holes.push(hole);
    for (let k = 0; k < 6; k++) { const h = new THREE.Path(); const [x, y] = P(0.38, k * 60 + 30); h.absarc(x, y, 0.085, 0, Math.PI * 2, true); sh.holes.push(h); }
    const wheelGeo = new THREE.ExtrudeGeometry(sh, { depth: W_T, bevelEnabled: false, curveSegments: 16 }).translate(0, 0, -W_T / 2);
    const wheel = part(wheelGeo, toon('#c3ccd8'), { edges: 40 });
    wheel.rotation.z = G * D2R;
    crank.add(wheel);
    // סימן סיבוב: פס אדום דרך עובי הגלגל, מצביע על המרווח של שתי השיניים החסרות (בין החורים)
    const gapMark = markLine(0.48, 0.12, { normal: 'z', width: 0.08, depth: W_T + 0.012 });
    gapMark.rotation.z = (6 - 90) * D2R;
    wheel.add(gapMark);
    // גל וזרועות הארכובה
    const shaft = part(zCyl(0.1, 1.05, 28), M.steel, { edges: 40 });
    shaft.position.z = -0.37;
    crank.add(shaft);
    const nose = part(zCyl(0.07, 0.14, 24), M.steel);
    nose.position.z = 0.12;
    crank.add(nose);
    const [px, py] = P(CR, PIN0);
    for (const z of [ZC - 0.1, ZC + 0.1]) {
      const web = part(new THREE.BoxGeometry(0.16, CR + 0.16, 0.05).translate(0, (CR) / 2, 0), M.dark);
      web.rotation.z = (PIN0 - 90) * D2R;
      web.position.z = z;
      crank.add(web);
    }
    const pin = part(zCyl(0.06, 0.25, 20), M.alloy);
    pin.position.set(px, py, ZC);
    crank.add(pin);
    // בוכנה 1, טלטל, צילינדר (קווים נסתרים)
    const piston = part(new THREE.CylinderGeometry(0.25, 0.25, 0.3, 32).translate(0, 0.08, 0), toon('#dde3ec'), { edges: 40 });
    piston.position.z = ZC;
    root.add(piston);
    const rod = part(new THREE.BoxGeometry(0.06, 1, 0.05).translate(0, 0.5, 0), M.steel);
    rod.position.z = ZC;
    root.add(rod);
    const bore = ghost(new THREE.CylinderGeometry(0.27, 0.27, 0.9, 32, 1, true));
    bore.position.set(0, 0.88, ZC);
    root.add(bore);

    /* ---------- החיישן: גוף, מגנט, שבב הול, מחבר ---------- */
    const sensor = new THREE.Group();
    root.add(sensor);
    sensor.add(ghost(xCylG(0.09, 0.24, 28).translate(X_TIP + 0.12, 0, 0)));
    const body = part(xCylG(0.09, 0.32, 28), toon('#475569'), { edges: 40 });
    body.position.x = X_TIP + 0.4;
    sensor.add(body);
    const flange = part(new THREE.BoxGeometry(0.04, 0.3, 0.14), toon('#64748b'));
    flange.position.x = X_TIP + 0.3;
    sensor.add(flange);
    const conn = part(new THREE.BoxGeometry(0.13, 0.16, 0.13), toon('#334155'));
    conn.position.x = X_TIP + 0.62;
    sensor.add(conn);
    const chip = part(new THREE.BoxGeometry(0.02, 0.08, 0.08), toon('#1e293b'));
    chip.position.x = X_TIP + 0.015;
    sensor.add(chip);
    const magN = part(xCylG(0.055, 0.07, 24), toon(C.N));
    magN.position.x = X_TIP + 0.07;
    sensor.add(magN);
    const magS = part(xCylG(0.055, 0.07, 24), toon(C.S));
    magS.position.x = X_TIP + 0.14;
    sensor.add(magS);

    /* ---------- חוטים ומחשב המנוע ---------- */
    const ecu = part(new THREE.BoxGeometry(0.5, 0.26, 0.3), toon('#94a3b8'));
    ecu.position.set(1.55, -0.5, 0);
    root.add(ecu);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), new THREE.MeshBasicMaterial({ color: '#16a34a' }));
    led.position.set(1.38, -0.36, 0.08);
    root.add(led);
    const WIRES = [['#dc2626', 0.04], [C.hall, 0], ['#1f2937', -0.04]];
    WIRES.forEach(([col, dz], i) => {
      const x0 = X_TIP + 0.685, y0 = 0.04 - i * 0.04;
      const pts = [V3(x0, y0, dz), V3(x0 + 0.12, y0 - 0.03, dz), V3(1.72, -0.14, dz), V3(1.66 - i * 0.05, -0.37, dz)];
      root.add(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.012, 6), toon(col), { edges: false }));
    });

    /* ---------- קווי השדה המגנטי בין המגנט לשן ---------- */
    const field = new THREE.Group();
    root.add(field);
    const fMatOn = new THREE.LineBasicMaterial({ color: C.field, transparent: true, opacity: 1 });
    const fMatOff = new THREE.LineDashedMaterial({ color: C.field, transparent: true, opacity: 0.4, dashSize: 0.02, gapSize: 0.02 });
    for (let i = -2; i <= 2; i++) {
      const y = i * 0.022;
      const on = new THREE.CatmullRomCurve3([V3(X_TIP + 0.035, y, 0), V3(X_TIP - 0.01, y * 0.8, 0), V3(R_TIP - 0.02, y * 0.55, 0)]);
      field.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(on.getPoints(12)), fMatOn));
      const off = new THREE.CatmullRomCurve3([V3(X_TIP + 0.035, y, 0), V3(X_TIP - 0.012, y * 2.2, 0), V3(X_TIP + 0.01, y * 4.2 + Math.sign(y) * 0.05, 0)]);
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(off.getPoints(12)), fMatOff);
      l.computeLineDistances();
      field.add(l);
    }

    /* ---------- הגדלה: שכבת ההול ---------- */
    const zoom = new THREE.Group();
    zoom.position.set(...ZOOM);
    zoom.rotation.x = Math.PI / 2;               // השכבה פונה אל הצופה: השדה נכנס לתוך המסך, והסטייה של האלקטרונים למטה
    root.add(zoom);
    const plateMat = toon('#93c5fd', { transparent: true, opacity: 0.85 });
    zoom.add(part(new THREE.BoxGeometry(0.6, 0.025, 0.34), plateMat, { edges: 40 }));
    const ring = inkRing(0.46, 0, ghostLine, 64);
    ring.computeLineDistances();
    zoom.add(ring);
    const lead = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V3(X_TIP + 0.015, 0.05, 0), V3(ZOOM[0] - 0.3, ZOOM[1] - 0.38, ZOOM[2])]), ghostLine);
    lead.computeLineDistances();
    root.add(lead);
    // מגעים: זרם הזנה משמאל לימין, ומתח ההול בין הקצה הקדמי לאחורי
    for (const sx of [-1, 1]) { const c = part(new THREE.BoxGeometry(0.03, 0.04, 0.3), M.copper); c.position.x = sx * 0.315; zoom.add(c); }
    const edgeMat = (hex) => new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0 });
    const edgeNeg = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.025), edgeMat('#2563eb'));
    edgeNeg.position.z = 0.17;
    const edgePos = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.025), edgeMat('#dc2626'));
    edgePos.position.z = -0.17;
    zoom.add(edgeNeg, edgePos);
    // השדה נכנס לתוך המסך, דרך השכבה: הסימן המקובל ⊗ (עיגול עם איקס)
    const crossMat = new THREE.MeshBasicMaterial({ color: C.field, transparent: true, depthWrite: false });
    const ringG = new THREE.TorusGeometry(0.03, 0.0045, 6, 28).rotateX(Math.PI / 2);
    const barG = new THREE.BoxGeometry(0.044, 0.004, 0.007);
    const crosses = new THREE.Group();
    for (const cx of [-0.18, 0, 0.18]) for (const cz of [-0.1, 0.1]) {
      const g = new THREE.Group();
      g.position.set(cx, 0.016, cz);
      g.add(new THREE.Mesh(ringG, crossMat));
      for (const r of [Math.PI / 4, -Math.PI / 4]) { const b = new THREE.Mesh(barG, crossMat); b.rotation.y = r; g.add(b); }
      crosses.add(g);
    }
    crosses.traverse((o) => { o.renderOrder = 6; });
    zoom.add(crosses);
    // אלקטרונים: בלי שדה הם עוברים ישר. עם שדה הכוח F = q · v × B דוחף אותם לקצה אחד (במסך: למטה),
    // שם נאסף מטען שלילי, ובקצה השני נשאר מטען חיובי: זה מתח ההול
    const eStraight = stream([V3(-0.29, 0.02, 0.02), V3(0, 0.02, 0.0), V3(0.29, 0.02, -0.02)], new THREE.Color('#1e3a8a'), { count: 18, size: 5, parent: zoom });
    const eBent = stream([V3(-0.29, 0.02, -0.04), V3(-0.12, 0.02, 0.05), V3(0.05, 0.02, 0.12), V3(0.29, 0.02, 0.15)], new THREE.Color('#1e3a8a'), { count: 18, size: 5, parent: zoom });

    /* ---------- pose ---------- */
    const cur = { phi: 0, B: 0 };
    function pose(theta, dt, s) {
      curRPM = s.rate;
      const phi = mod(theta, 360);
      cur.phi = phi;
      crank.rotation.z = -theta * D2R;
      // הבוכנה והטלטל
      const a = (PIN0 - theta) * D2R;
      const pxw = CR * Math.cos(a), pyw = CR * Math.sin(a);
      const yp = pyw + Math.sqrt(ROD * ROD - pxw * pxw);
      piston.position.y = yp;
      rod.position.set(pxw, pyw, ZC);
      rod.rotation.z = Math.atan2(-(0 - pxw), yp - pyw);
      rod.scale.y = Math.hypot(pxw, yp - pyw);
      // השדה בשבב ההול
      const B = toothB(phi);
      cur.B = B;
      fMatOn.opacity = 0.15 + 0.85 * B;
      fMatOff.opacity = 0.45 * (1 - B);
      edgeNeg.material.opacity = edgePos.material.opacity = 0.9 * B;
      crossMat.opacity = 0.12 + 0.88 * B;
      eStraight.mat.opacity = 1 - B;
      eBent.mat.opacity = B;
      const flow = Math.min(0.05, dt) * 0.5;
      eStraight.advance(flow);
      eBent.advance(flow);
      led.material.color.set(signal(phi) ? '#22c55e' : '#14532d');
    }

    return {
      root,
      pose,
      setLayer(key, on) {
        if (key === 'zoom') { zoom.visible = on; lead.visible = on; }
        if (key === 'field') field.visible = on;
      },
      callouts: [
        { n: 1, name: 'גלגל שיניים 60−2', short: 'גלגל', at: (v) => v.set(-0.36, 0.6, 0.05) },
        { n: 2, name: 'שתי שיניים חסרות', short: 'חסרות', at: (v) => { const g = (G + 6 - cur.phi) * D2R; return v.set(0.66 * Math.cos(g), 0.66 * Math.sin(g), 0.05); } },
        { n: 3, name: 'חיישן הול (CKP)', short: 'חיישן הול', at: (v) => v.set(X_TIP + 0.42, 0.09, 0) },
        { n: 4, name: 'מגנט קבוע', at: (v) => v.set(X_TIP + 0.1, 0.055, 0.02) },
        { n: 5, name: 'שבב הול', at: (v) => v.set(X_TIP + 0.015, -0.04, 0.04) },
        { n: 6, name: 'שכבת הול (הגדלה)', short: 'שכבת הול', at: (v) => zoom.localToWorld(v.set(0.2, 0.012, -0.12)) },
        { n: 7, name: 'מתח הול: − ו־+ בצדדים', short: 'מתח הול', at: (v) => zoom.localToWorld(v.set(-0.1, 0, 0.17)) },
        { n: 8, name: 'שדה מגנטי (⊗ נכנס למסך)', short: 'שדה ⊗', at: (v) => zoom.localToWorld(v.set(0.18, 0.02, -0.1)) },
        { n: 9, name: 'מחשב המנוע (ECU)', short: 'מחשב', at: (v) => v.set(1.5, -0.63, 0.15) },
        { n: 10, name: 'חוטים: 5 V, אות, הארקה', short: 'חוטים', at: (v) => v.set(1.71, -0.17, 0.04) },
        { n: 11, name: 'בוכנה 1', at: (v) => v.set(0.2, piston.position.y + 0.2, ZC) },
        { n: 12, name: 'גל ארכובה', at: (v) => v.set(0, -0.07, 0.19) },
      ],
      readouts: [
        { label: 'מול החיישן', value: ({ phi }) => { const p = wOf(phi); return p < 12 || p > 358.5 ? { text: 'המרווח (שתי שיניים חסרות)', cls: 'hot' } : signal(p) ? `שן מספר ${toothNo(p) || Math.floor(p / 6) - 1}` : 'רווח בין שיניים'; } },
        { label: 'השדה בשבב ההול', value: ({ phi }) => (toothB(phi) >= 0.5 ? 'חזק' : 'חלש') },
        { label: 'אות היציאה', value: ({ phi }) => (signal(phi) ? { text: '5 V', cls: 'on' } : '0 V') },
        { label: 'זווית מתחילת המרווח', value: ({ phi }) => `${Math.round(wOf(phi))}°` },
        { label: 'בוכנה 1', value: ({ phi }) => { const d = Math.round(mod(phi - TDC + 180, 360) - 180); return d === 0 ? { text: 'בנמ"ע', cls: 'on' } : d < 0 ? `${-d}° לפני נמ"ע` : `${d}° אחרי נמ"ע`; } },
        { label: 'תדר האות', value: ({ s }) => `${Math.round(s.rate / 10) * 10} Hz` },
      ],
    };
  },
};

export { toothB, signal, inductive, toothNo, TDC, G };
