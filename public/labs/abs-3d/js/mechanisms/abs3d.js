/* =========================================================================
   מנגנון: חיישן מהירות גלגל אקטיבי (ABS) מסוג הול מול טבעת מגנטית רב־קוטבית.
   כתוב במבנה של מנגנוני Inkworks (רישיון MIT), לאתר מוטיטק.

   המשתנה: theta = זמן. 360° = 36 שניות במודל = 3.6 שניות במציאות (הזמן מואט פי 10).
   הסיפור: נסיעה במהירות קבועה, בלימה חזקה, ABS פועל (מוריד, מחזיק ומעלה לחץ), ועצירה.
   הטבעת: במודל 30 זוגות קטבים (N ו־S לסירוגין) כדי שיראו אותם. בטבעת אמיתית כ־48 זוגות.
   החיישן: שבב הול בלי מגנט (המגנטים בטבעת). קוטב N מול החיישן = 14 mA, קוטב S = 7 mA.
   הגלגל במודל מסתובב לאט מאוד, כדי שיראו כל קוטב שעובר מול החיישן. הקריאות מראות ערכים אמיתיים.
   ========================================================================= */
import { mod, clamp01, smooth, D2R } from 'inkworks/kit.js';

const DEG_PER_S = 10;                       // 360° = 36 שניות במודל
const T_BRAKE = 80, T_ABS = 112, T_STOP = 280;
const P_ABS = 33;                           // מחזור ABS אחד (מעלות במחזור = 0.33 שניות אמיתיות)
const Z = 30;                               // זוגות קטבים במודל
const Z_REAL = 48;                          // זוגות קטבים בטבעת אמיתית
const D_TIRE = 0.65;                        // קוטר הגלגל (מטר)
const K_ANG = 7.85e-4;                      // סיבוב הטבעת במודל: רדיאן לכל קמ"ש ולכל מעלה במחזור
const V_MAX = 70;
const v0Of = (x) => 30 + 40 * x;            // מהירות בתחילת הבלימה: 30 עד 70 קמ"ש
let curV0 = v0Of(0.75);

/** מהירות הרכב (קמ"ש): קבועה, ואז האטה קבועה עד עצירה ב־T_STOP. */
function vehAt(phi, v0) {
  const p = mod(phi, 360);
  if (p < T_BRAKE) return v0;
  if (p >= T_STOP) return 0;
  return v0 * (1 - (p - T_BRAKE) / (T_STOP - T_BRAKE));
}
/** שלב מחזור ה־ABS (רדיאנים), 0 = ההחלקה הכי גדולה. */
const absPhase = (p) => ((p - T_ABS) / P_ABS) * Math.PI * 2;
/** החלקה (0..1): כמה הגלגל איטי מהרכב. */
function slipAt(phi) {
  const p = mod(phi, 360);
  if (p < T_BRAKE || p >= T_STOP) return 0;
  if (p < T_ABS) return 0.28 * smooth(T_BRAKE + 4, T_ABS, p);
  return (0.155 + 0.125 * Math.cos(absPhase(p))) * (1 - smooth(T_STOP - 22, T_STOP - 6, p));
}
const wheelAt = (phi, v0) => vehAt(phi, v0) * (1 - slipAt(phi));
/** מצב השסתומים: 0 בלי בלימה, 1 בלימה רגילה, 2 הורדת לחץ, 3 החזקה, 4 העלאה, 5 עומד. */
function absState(phi) {
  const p = mod(phi, 360);
  if (p < T_BRAKE) return 0;
  if (p < T_ABS) return 1;
  if (p >= T_STOP - 14) return 5;
  const c = mod(absPhase(p) + 0.6, Math.PI * 2);
  return c < 1.8 ? 2 : c < 3.0 ? 3 : 4;
}
/** הלחץ בבלם (0..1), רק לצבע של הקליפר. */
function pressAt(phi) {
  const p = mod(phi, 360);
  if (p < T_BRAKE) return 0;
  if (p < T_ABS) return smooth(T_BRAKE, T_BRAKE + 12, p);
  if (p >= T_STOP - 14) return 0.85;
  return 0.62 + 0.3 * Math.cos(absPhase(p) + 0.7);
}
/** זווית הטבעת במודל (רדיאנים): האינטגרל של מהירות הגלגל. טבלה לכל מהירות התחלתית. */
let angTab = null, angV0 = -1;
function angAt(phi) {
  if (!angTab || angV0 !== curV0) {
    angTab = new Float32Array(1442);
    let a = 0;
    for (let i = 0; i <= 1441; i++) { angTab[i] = a; a += K_ANG * wheelAt(i * 0.25 + 0.125, curV0) * 0.25; }
    angV0 = curV0;
  }
  const q = mod(phi, 360) * 4, i = Math.floor(q), f = q - i;
  return angTab[i] * (1 - f) + angTab[i + 1] * f;
}
/** השדה בשבב (−1..1): חיובי = קוטב N מול החיישן. */
const fieldAt = (phi) => Math.sin(Z * angAt(phi));
const sigAt = (phi) => (fieldAt(phi) >= 0 ? 1 : 0);
/** תדר האות במציאות (Hz): זוגות קטבים × סיבובים בשנייה. */
const freqAt = (phi, v0) => (Z_REAL * (wheelAt(phi, v0) / 3.6)) / (Math.PI * D_TIRE);

const C = { drive: '#0d9488', brake: '#2563eb', abs: '#d97706', stop: '#7c3aed', hall: '#16a34a', veh: '#475569', wheel: '#2563eb',
  field: '#a21caf', N: '#dc2626', S: '#2563eb' };
// גאומטריה
const R_IN = 0.25, R_OUT = 0.36, T_RING = 0.05;    // הטבעת המגנטית
const AIR = 0.03;                                 // מרווח האוויר (מוגדל כדי שיראו אותו; במציאות כ־1 מ"מ)
const X_TIP = R_OUT + AIR;
const ZOOM = [1.16, 0.8, 0.1];                    // מרכז ההגדלה של שכבת ההול
const ECU = [1.38, -0.58, 0];

const LABELS = [[1, 2, 3, 4], [12, 11, 5, 3], [12, 1, 9, 10], [2, 1, 8]];

export default {
  id: 'abs3d',
  meta: {
    pageTitle: 'חיישן מהירות גלגל (ABS) בתלת־ממד',
    fig: 'איור 06',
    caption: 'חיישן הול אקטיבי מול טבעת מגנטית רב־קוטבית במסב הגלגל · מבט מצד הרכב',
    title: 'איך מחשב ה־ABS <em>יודע</em> שגלגל עומד להינעל',
    lede: 'קטבי N ו־S עוברים לסירוגין מול שבב ההול. השדה מתהפך, מתח ההול מתהפך, והחיישן שולח אות זרם בשתי רמות. ככל שהגלגל מהיר יותר, הפולסים צפופים יותר.',
    titleBlock: { title: 'חיישן מהירות גלגל אקטיבי', dwg: 'WSS-97007', scale: 'ללא קנה מידה' },
    alt: 'מודל תלת־ממדי של חיישן מהירות גלגל אקטיבי: טבעת מגנטית עם קטבי N ו־S לסירוגין על מסב הגלגל, חיישן הול מולה, שני חוטים ליחידת ה־ABS, דיסק בלם וקליפר, והגדלה של שכבת ההול',
    layout: 'sheet',
  },
  strings: {
    prevAria: 'חזרה לשלב הקודם', nextAria: 'מעבר לשלב הבא', stepping: 'עובר שלב',
    prev: 'שלב קודם', next: 'שלב הבא',
    time: 'זמן',
    valueText: (phase, deg) => `${phase}, ${(deg / 100).toFixed(1)} שניות`,
    chartAria: 'גרף האות של החיישן, מהירות הרכב ומהירות הגלגל לאורך בלימה אחת. גררו כדי לזוז בזמן',
  },
  cycle: 360,
  start: 30,
  bounds: () => [0, T_BRAKE, T_ABS, T_STOP],
  phases: [
    { name: 'נסיעה', nick: 'פולסים צפופים', list: 'נסיעה', short: 'נסיעה', key: 'מהירות קבועה', color: C.drive,
      text: 'הגלגל מסתובב, והטבעת המגנטית עוברת מול החיישן: קוטב N, קוטב S, וחוזר חלילה. בכל קוטב השדה בשבב ההול הפוך, ולכן גם מתח ההול מתהפך. האלקטרוניקה בחיישן הופכת אותו לאות זרם בשתי רמות: 14 mA ו־7 mA. מחשב ה־ABS סופר את הפולסים: יותר פולסים בשנייה = גלגל מהיר יותר.' },
    { name: 'בלימה חזקה', nick: 'הגלגל מאט מהר מדי', list: 'בלימה', short: 'בלימה', key: 'החלקה עולה', color: C.brake,
      text: 'הנהג בולם חזק. הרכב מאט, אבל הגלגל מאט מהר יותר: הוא מתחיל להחליק ועומד להינעל. מחשב ה־ABS רואה את זה באות: הפולסים מתרחקים מהר יותר ממה שמתאים למהירות הרכב, שאותה הוא מחשב משאר הגלגלים.' },
    { name: 'ABS פועל', nick: 'הורדה, החזקה, העלאה', list: 'ABS', short: 'ABS', key: 'הגלגל לא ננעל', color: C.abs,
      text: 'מחשב ה־ABS פותח את שסתום היציאה של הגלגל הזה: הלחץ יורד, והגלגל חוזר להסתובב. אחר כך הוא סוגר את שסתום הכניסה ומחזיק את הלחץ, ושוב מעלה אותו. המחזור חוזר כמה פעמים בשנייה. ההחלקה נשארת בערך בין 5% ל־30%, שם האחיזה טובה, והנהג יכול להמשיך לנווט.' },
    { name: 'עצירה', nick: 'מהירות אפס', list: 'עצירה', short: 'עצירה', key: 'אות קבוע', color: C.stop,
      text: 'הרכב עומד. הטבעת נעצרה, והאות נשאר ברמה אחת קבועה (7 או 14 mA): חיישן אקטיבי מזהה גם מהירות אפס. חיישן פסיבי (השראתי) לא נותן אות בכלל בעמידה. כשכל הגלגלים עומדים, המחשב יודע שהרכב עומד. גלגל אחד שעומד בזמן שהאחרים מסתובבים = גלגל נעול.' },
  ],
  instances: { count: 1, label: 'חיישן', short: 'חיישן', offset: [0] },
  driver: {
    inputLabel: 'מהירות בתחילת הבלימה',
    inputHint: 'המהירות לפני הבלימה, בין 30 ל־70 קמ"ש. במהירות גבוהה יותר הפולסים צפופים יותר והתדר גבוה יותר, אבל גובה האות של חיישן ההול לא משתנה. בחיישן פסיבי (השראתי) גם המשרעת הייתה גדלה עם המהירות.',
    input: 0.75,
    start: v0Of(0.75),
    target: (x) => v0Of(x),
    inputFormat: (x) => `${Math.round(v0Of(x))} קמ"ש`,
    inertia: 3,
    degPerSec: () => DEG_PER_S,
  },
  speeds: [4, 2, 1],
  speed: 1,
  gauge: { max: 80, minor: 5, major: 20, tick: (v) => v, label: 'קמ"ש (גלגל)', unit: 'קמ"ש',
    value: (s) => wheelAt(s.theta, s.rate), readout: (v) => Math.round(v) },
  chart: {
    label: 'האות ומהירות הגלגל',
    aria: 'גרף האות של החיישן, מהירות הרכב ומהירות הגלגל לאורך בלימה אחת. גררו כדי לזוז בזמן',
    note: 'גררו על הגרף כדי לזוז בזמן. למעלה: אות הזרם של חיישן ההול (7 או 14 mA). במציאות יש מאות פולסים בשנייה; בגרף רואים מעט, כדי שיהיה אפשר לספור. למטה: מהירות הרכב (מקווקו) ומהירות הגלגל. כשהקו הכחול יורד מתחת למקווקו, הגלגל מחליק.',
    lift: {
      range: [0, 1],
      tick: 60,
      tickLabel: (d) => (d / 100).toFixed(1),
      labelAt: 330,
      first: { label: 'זמן אמיתי (שניות)' },
      shade: { color: C.abs, label: 'ABS פועל', spans: [[T_ABS, T_STOP - 14]] },
      marks: [{ at: T_BRAKE, label: 'בלימה' }],
      curves: [
        { label: 'אות החיישן', color: C.hall, dash: [], f: (t) => 0.7 + 0.24 * sigAt(Math.min(t, 359.9)), labelAt: 20 },
        { label: 'מהירות הרכב', color: C.veh, dash: [6, 4], f: (t) => 0.03 + 0.55 * vehAt(Math.min(t, 359.9), curV0) / V_MAX, labelAt: 40 },
        { label: 'מהירות הגלגל', color: C.wheel, dash: [], f: (t) => 0.03 + 0.55 * wheelAt(Math.min(t, 359.9), curV0) / V_MAX, labelAt: 150 },
      ],
    },
  },
  layers: [{ key: 'zoom', label: 'הגדלה', on: true }, { key: 'field', label: 'שדה מגנטי', on: true }, { key: 'brake', label: 'דיסק וקליפר', on: true }],
  view: { target: [0.42, 0.12, -0.1], dir: [2.2, 1.5, 7], radius: 1.1, radiusCompact: 1.75, radiusFigure: 1.0, minDist: 3, maxDist: 20,
    box: [[-0.8, -0.8, -0.4], [1.66, 1.28, 0.2]] },
  // התוויות שמוצגות בטלפון: בכל שלב רק אלה שמדברים עליהן. לוח התוויות קורא את הרשימה בכל ציור
  get compactCallouts() { const s = globalThis.__sheet; return LABELS[s ? s.api.phaseOf(s.state.phi[s.state.focus]) : 0]; },
  keyStates: [
    { at: 40, label: 'נסיעה' },
    { at: 106, label: 'הגלגל עומד להינעל' },
    { at: 183, label: 'ABS מוריד לחץ' },
    { at: 320, label: 'עצירה' },
  ],
  // לתרשים השטוח שבדף (Abs3dLab.astro): כמה זוגות קטבים עברו מול החיישן
  flat: (s) => (Z * angAt(s.theta)) / (2 * Math.PI),
  formula: ({ s }) => {
    const w = wheelAt(s.theta, s.rate), v = w / 3.6;
    return { html: `<span dir="ltr" class="formula">f = z · v ÷ (π · d) = 48 · ${v.toFixed(1)} ÷ (π · 0.65) = ${Math.round(freqAt(s.theta, s.rate))} Hz <bdi>(48 זוגות קטבים, גלגל בקוטר 0.65 מ')</bdi></span>` };
  },

  build(kit) {
    const { THREE, part, ghost, toon, M, stream, scene, inkRing, ghostLine, lineMat, markLine } = kit;
    const root = new THREE.Group();
    scene.add(root);
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const zCyl = (r, len, seg = 32) => new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2);
    const xCylG = (r, len, seg = 32) => new THREE.CylinderGeometry(r, r, len, seg).rotateZ(Math.PI / 2);
    const annulus = (r0, r1, depth, seg = 64) => {
      const sh = new THREE.Shape(); sh.absarc(0, 0, r1, 0, Math.PI * 2, false);
      const h = new THREE.Path(); h.absarc(0, 0, r0, 0, Math.PI * 2, true); sh.holes.push(h);
      return new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: seg }).translate(0, 0, -depth / 2);
    };

    /* ---------- החלק המסתובב: טבעת מגנטית, מסב, טבור ודיסק ---------- */
    const rotor = new THREE.Group();
    root.add(rotor);
    const matN = toon(C.N), matS = toon(C.S);
    for (let k = 0; k < 2 * Z; k++) {
      const a0 = (k * Math.PI) / Z, a1 = ((k + 1) * Math.PI) / Z;
      const sh = new THREE.Shape();
      sh.absarc(0, 0, R_OUT, a0, a1, false);
      sh.absarc(0, 0, R_IN, a1, a0, true);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: T_RING, bevelEnabled: false, curveSegments: 2 }).translate(0, 0, -T_RING / 2);
      rotor.add(new THREE.Mesh(geo, k % 2 ? matS : matN));
    }
    // קו דיו סביב הטבעת, כדי שתיראה כחלק אחד
    for (const [r, z] of [[R_OUT, T_RING / 2], [R_OUT, -T_RING / 2], [R_IN, T_RING / 2]]) {
      const l = inkRing(r, 0, lineMat, 96);
      l.rotation.x = Math.PI / 2;
      l.position.z = z;
      rotor.add(l);
    }
    const race = part(annulus(0.13, R_IN, 0.11, 48), M.steel, { edges: 40 });
    race.position.z = -0.03;
    rotor.add(race);
    const hub = part(zCyl(0.13, 0.2, 32), M.alloy, { edges: 40 });
    hub.position.z = -0.08;
    rotor.add(hub);
    const flange = part(annulus(0.13, 0.5, 0.05, 64), toon('#b4bfcd'), { edges: 40 });
    flange.position.z = -0.16;
    rotor.add(flange);
    for (let k = 0; k < 5; k++) {
      const a = (k * 72 + 18) * D2R;
      const nut = part(zCyl(0.035, 0.05, 6), M.dark);
      nut.position.set(0.42 * Math.cos(a), 0.42 * Math.sin(a), -0.12);
      rotor.add(nut);
    }
    const brake = new THREE.Group();
    root.add(brake);
    const disc = part(annulus(0.3, 0.76, 0.07, 72), toon('#cbd3de'), { edges: 40 });
    disc.position.z = -0.24;
    rotor.add(disc);
    // סימני סיבוב: פס אדום על המסב (ליד הטבעת) ופס דרך הדיסק, שניהם באותה זווית
    const raceMark = markLine(0.1, 0.14, { normal: 'z', width: 0.06 }); raceMark.position.z = 0.027; rotor.add(raceMark);
    const discMark = markLine(0.22, 0.52, { normal: 'z', width: 0.1, depth: 0.082 }); discMark.position.z = -0.24; rotor.add(discMark);
    // קליפר (קבוע): הצבע מאדים לפי הלחץ
    const calMat = toon('#94a3b8');
    const caliper = part(new THREE.BoxGeometry(0.2, 0.3, 0.2), calMat);
    const CAL_A = 140 * D2R;
    caliper.position.set(0.66 * Math.cos(CAL_A), 0.66 * Math.sin(CAL_A), -0.24);
    caliper.rotation.z = CAL_A;
    brake.add(caliper);

    /* ---------- החיישן (קבוע): גוף, שבב הול, מחבר ותושבת ---------- */
    const sensor = new THREE.Group();
    root.add(sensor);
    const body = part(xCylG(0.07, 0.3, 28), toon('#475569'), { edges: 40 });
    body.position.x = X_TIP + 0.17;
    sensor.add(body);
    const tipCap = part(xCylG(0.05, 0.03, 24), toon('#334155'));
    tipCap.position.x = X_TIP + 0.015;
    sensor.add(tipCap);
    const chip = part(new THREE.BoxGeometry(0.012, 0.06, 0.06), toon('#1e293b'), { edges: false });
    chip.position.x = X_TIP - 0.002;
    sensor.add(chip);
    const mount = part(new THREE.BoxGeometry(0.04, 0.26, 0.14), toon('#64748b'));
    mount.position.x = X_TIP + 0.24;
    sensor.add(mount);
    const knuckle = part(new THREE.BoxGeometry(0.1, 0.5, 0.12), toon('#7c8798'));
    knuckle.position.set(X_TIP + 0.29, -0.3, -0.06);
    sensor.add(knuckle);
    const conn = part(new THREE.BoxGeometry(0.12, 0.13, 0.12), toon('#334155'));
    conn.position.x = X_TIP + 0.38;
    sensor.add(conn);

    /* ---------- שני חוטים ויחידת ה־ABS ---------- */
    const ecu = part(new THREE.BoxGeometry(0.46, 0.28, 0.3), toon('#94a3b8'));
    ecu.position.set(...ECU);
    root.add(ecu);
    for (let k = 0; k < 4; k++) {
      const port = part(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 12), M.dark, { edges: false });
      port.position.set(ECU[0] - 0.15 + k * 0.1, ECU[1] + 0.165, ECU[2] - 0.05);
      root.add(port);
    }
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), new THREE.MeshBasicMaterial({ color: '#16a34a' }));
    led.position.set(ECU[0] - 0.16, ECU[1] + 0.06, ECU[2] + 0.155);
    root.add(led);
    const WIRES = [['#dc2626', 0.025], [C.hall, -0.025]];
    WIRES.forEach(([col, dz], i) => {
      const x0 = X_TIP + 0.44, y0 = 0.02 - i * 0.04;
      const pts = [V3(x0, y0, dz), V3(x0 + 0.12, y0 - 0.04, dz), V3(1.5, -0.2, dz), V3(ECU[0] + 0.1 - i * 0.06, ECU[1] + 0.14, dz)];
      root.add(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.012, 6), toon(col), { edges: false }));
    });

    /* ---------- השדה בין הטבעת לשבב: קווים וחץ שמתהפך ---------- */
    const field = new THREE.Group();
    root.add(field);
    const fMat = new THREE.LineBasicMaterial({ color: C.field, transparent: true, opacity: 1 });
    for (let i = -2; i <= 2; i++) {
      const y = i * 0.018;
      const c = new THREE.CatmullRomCurve3([V3(R_OUT - 0.005, y * 1.3, 0), V3(R_OUT + AIR * 0.5, y, 0), V3(X_TIP - 0.004, y * 0.8, 0)]);
      field.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(c.getPoints(10)), fMat));
    }
    const coneMat = new THREE.MeshBasicMaterial({ color: C.field, transparent: true });
    const fArrow = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.028, 12).rotateZ(-Math.PI / 2), coneMat);
    fArrow.position.set(R_OUT + AIR * 0.5, 0.062, 0);
    field.add(fArrow);

    /* ---------- הגדלה: שכבת ההול, פונה אל הצופה ---------- */
    const zoom = new THREE.Group();
    zoom.position.set(...ZOOM);
    zoom.rotation.x = Math.PI / 2;               // מישור השכבה = מישור המסך. השדה נכנס (⊗) או יוצא (⊙)
    root.add(zoom);
    const plateMat = toon('#93c5fd', { transparent: true, opacity: 0.85 });
    zoom.add(part(new THREE.BoxGeometry(0.6, 0.025, 0.34), plateMat, { edges: 40 }));
    const ring = inkRing(0.46, 0, ghostLine, 64);
    ring.computeLineDistances();
    zoom.add(ring);
    const lead = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V3(X_TIP + 0.01, 0.05, 0), V3(ZOOM[0] - 0.33, ZOOM[1] - 0.32, ZOOM[2])]), ghostLine);
    lead.computeLineDistances();
    root.add(lead);
    for (const sx of [-1, 1]) { const c = part(new THREE.BoxGeometry(0.03, 0.04, 0.3), M.copper); c.position.x = sx * 0.315; zoom.add(c); }
    // הקצוות: בצד שאליו נדחקים האלקטרונים נאסף מטען שלילי (כחול), ובצד השני חיובי (אדום)
    const edgeMat = () => new THREE.MeshBasicMaterial({ color: '#2563eb', transparent: true, opacity: 0 });
    const edgeLow = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.025), edgeMat());
    edgeLow.position.z = 0.17;                   // במסך: הקצה התחתון
    const edgeHigh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.025), edgeMat());
    edgeHigh.position.z = -0.17;                 // במסך: הקצה העליון
    zoom.add(edgeLow, edgeHigh);
    // סימני השדה: ⊗ נכנס למסך (קוטב N), ⊙ יוצא מהמסך (קוטב S)
    const inMat = new THREE.MeshBasicMaterial({ color: C.field, transparent: true, depthWrite: false });
    const outMat = new THREE.MeshBasicMaterial({ color: C.field, transparent: true, depthWrite: false });
    const ringG = new THREE.TorusGeometry(0.03, 0.0045, 6, 28).rotateX(Math.PI / 2);
    const barG = new THREE.BoxGeometry(0.044, 0.004, 0.007);
    const dotG = new THREE.SphereGeometry(0.009, 10, 8);
    const marks = new THREE.Group();
    for (const cx of [-0.18, 0, 0.18]) for (const cz of [-0.1, 0.1]) {
      const gIn = new THREE.Group(), gOut = new THREE.Group();
      gIn.position.set(cx, 0.016, cz); gOut.position.set(cx, 0.016, cz);
      gIn.add(new THREE.Mesh(ringG, inMat));
      for (const r of [Math.PI / 4, -Math.PI / 4]) { const b = new THREE.Mesh(barG, inMat); b.rotation.y = r; gIn.add(b); }
      gOut.add(new THREE.Mesh(ringG, outMat), new THREE.Mesh(dotG, outMat));
      marks.add(gIn, gOut);
    }
    marks.traverse((o) => { o.renderOrder = 6; });
    zoom.add(marks);
    // אלקטרונים: בלי שדה ישר; עם ⊗ נדחקים למטה, עם ⊙ למעלה (F = q · v × B)
    const eCol = new THREE.Color('#1e3a8a');
    const eStraight = stream([V3(-0.29, 0.02, 0), V3(0, 0.02, 0), V3(0.29, 0.02, 0)], eCol, { count: 18, size: 5, parent: zoom });
    const eDown = stream([V3(-0.29, 0.02, -0.04), V3(-0.12, 0.02, 0.05), V3(0.05, 0.02, 0.12), V3(0.29, 0.02, 0.15)], eCol, { count: 18, size: 5, parent: zoom });
    const eUp = stream([V3(-0.29, 0.02, 0.04), V3(-0.12, 0.02, -0.05), V3(0.05, 0.02, -0.12), V3(0.29, 0.02, -0.15)], eCol, { count: 18, size: 5, parent: zoom });

    /* ---------- pose ---------- */
    const cur = { b: 0, ang: 0 };
    const RED = new THREE.Color('#dc2626'), BLUE = new THREE.Color('#2563eb');
    const CAL0 = new THREE.Color('#94a3b8'), CAL1 = new THREE.Color('#ef4444');
    function pose(theta, dt, s) {
      curV0 = s.rate;
      const phi = mod(theta, 360);
      const ang = angAt(phi);
      cur.ang = ang;
      rotor.rotation.z = -ang;
      const b = Math.sin(Z * ang);
      cur.b = b;
      // השדה בין הטבעת לשבב
      fMat.opacity = 0.2 + 0.8 * Math.abs(b);
      coneMat.opacity = Math.abs(b);
      fArrow.scale.x = b >= 0 ? 1 : -1;
      // שכבת ההול
      inMat.opacity = clamp01(b) * 0.95;
      outMat.opacity = clamp01(-b) * 0.95;
      edgeLow.material.color.copy(b >= 0 ? BLUE : RED);
      edgeHigh.material.color.copy(b >= 0 ? RED : BLUE);
      edgeLow.material.opacity = edgeHigh.material.opacity = 0.9 * Math.abs(b);
      eStraight.mat.opacity = 1 - Math.abs(b);
      eDown.mat.opacity = clamp01(b);
      eUp.mat.opacity = clamp01(-b);
      const flow = Math.min(0.05, dt) * 0.5;
      eStraight.advance(flow); eDown.advance(flow); eUp.advance(flow);
      led.material.color.set(b >= 0 ? '#22c55e' : '#14532d');
      calMat.color.copy(CAL0).lerp(CAL1, pressAt(phi));
    }

    const R_MID = (R_IN + R_OUT) / 2;
    return {
      root,
      pose,
      setLayer(key, on) {
        if (key === 'zoom') { zoom.visible = on; lead.visible = on; }
        if (key === 'field') field.visible = on;
        if (key === 'brake') { disc.visible = on; brake.visible = on; }
      },
      callouts: [
        { n: 1, name: 'טבעת מגנטית רב־קוטבית', short: 'טבעת', at: (v) => v.set(R_MID * Math.cos(115 * D2R), R_MID * Math.sin(115 * D2R), T_RING / 2) },
        { n: 2, name: 'קטבי N ו־S לסירוגין', short: 'קטבים', at: (v) => v.set(R_MID * Math.cos(205 * D2R), R_MID * Math.sin(205 * D2R), T_RING / 2) },
        { n: 3, name: 'חיישן מהירות גלגל (אקטיבי)', short: 'חיישן', at: (v) => v.set(X_TIP + 0.17, 0.07, 0) },
        { n: 4, name: 'שבב הול (בלי מגנט)', short: 'שבב הול', at: (v) => v.set(X_TIP, -0.03, 0.03) },
        { n: 5, name: 'מרווח אוויר', at: (v) => v.set(R_OUT + AIR / 2, -0.07, 0) },
        { n: 6, name: 'שכבת הול (הגדלה)', short: 'שכבת הול', at: (v) => zoom.localToWorld(v.set(0.2, 0.012, -0.12)) },
        { n: 7, name: 'השדה מתהפך: ⊗ נכנס, ⊙ יוצא', short: '⊗ נכנס, ⊙ יוצא', at: (v) => zoom.localToWorld(v.set(0.18, 0.02, -0.1)) },
        { n: 8, name: 'מתח הול: − ו־+ מתחלפים', short: 'מתח הול', at: (v) => zoom.localToWorld(v.set(-0.1, 0, 0.17)) },
        { n: 9, name: 'יחידת ABS (מחשב ושסתומים)', short: 'יחידת ABS', at: (v) => v.set(ECU[0] + 0.05, ECU[1] - 0.14, ECU[2] + 0.15) },
        { n: 10, name: 'שני חוטים: הזנה ואות זרם', short: 'חוטים', at: (v) => v.set(1.5, -0.2, 0.03) },
        { n: 11, name: 'מסב הגלגל (הטבעת באטם שלו)', short: 'מסב', at: (v) => v.set(-0.1, 0.17, 0.03) },
        { n: 12, name: 'דיסק בלם וקליפר', short: 'בלם', at: (v) => v.set(0.66 * Math.cos(CAL_A), 0.66 * Math.sin(CAL_A), -0.14) },
      ],
      readouts: [
        { label: 'מצב', value: ({ phase }) => ['נסיעה', 'בלימה חזקה', 'ABS פועל', 'עצירה'][phase] },
        { label: 'מהירות הרכב', value: ({ phi, s }) => `${Math.round(vehAt(phi, s.rate))} קמ"ש` },
        { label: 'מהירות הגלגל', value: ({ phi, s }) => { const w = Math.round(wheelAt(phi, s.rate)); return slipAt(phi) > 0.2 ? { text: `${w} קמ"ש`, cls: 'hot' } : `${w} קמ"ש`; } },
        { label: 'החלקה', value: ({ phi }) => `${Math.round(slipAt(phi) * 100)}%` },
        { label: 'אות החיישן', value: ({ phi }) => (sigAt(phi) ? { text: '14 mA (קוטב N)', cls: 'on' } : '7 mA (קוטב S)') },
        { label: 'תדר במציאות', value: ({ phi, s }) => `${Math.round(freqAt(phi, s.rate))} Hz` },
        { label: 'שסתומי ABS', value: ({ phi }) => ['פתוחים, בלי בלימה', 'בלימה רגילה', { text: 'הורדת לחץ', cls: 'hot' }, 'החזקת לחץ', 'העלאת לחץ', 'הרכב עומד'][absState(phi)] },
      ],
    };
  },
};

export { vehAt, wheelAt, slipAt, absState, angAt, fieldAt, sigAt, freqAt, T_BRAKE, T_ABS, T_STOP, Z, Z_REAL };
