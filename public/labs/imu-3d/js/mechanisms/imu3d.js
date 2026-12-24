/* =========================================================================
   מנגנון: חיישני תנועה ברכב (סבסוב, גלגול, עלרוד ותאוצה), בתלת־ממד. מודל מקורי לאתר מוטיטק,
   כתוב במבנה של מנגנוני Inkworks (רישיון MIT).

   רכב עם יחידת חיישנים (תאוצה בשלושה צירים וסבסוב) במרכז הכובד, ושלושה צירים לפי ISO 8855:
   X קדימה (סביבו גלגול, Roll), Y שמאלה (סביבו עלרוד, Pitch), Z למעלה (סביבו סבסוב, Yaw).
   התרחיש (theta, 360° = 30 שניות, זמן אמיתי). המחוון קובע את מהירות הפנייה vT:
     0–60     נסיעה ישרה ב־vT + 30 קמ"ש. החיישנים מראים אפס (חוץ מכוח המשיכה בציר Z).
     60–110   בלימה ל־vT: תאוצה אורכית שלילית, והחזית שוקעת (עלרוד).
     110–200  פנייה שמאלה ברדיוס 40 מ': סבסוב r = v/R, תאוצה רוחבית a = v²/R, והמרכב נוטה החוצה (גלגול).
     200–280  היגוי־יתר: האחור מחליק, הסבסוב בפועל גדול מהרצוי. ESP בולם את הגלגל הקדמי החיצוני ומחזיר.
     280–360  עלייה בשיפוע 15% ועצירה: חיישן התאוצה האורכית מראה g·sin α גם כשהרכב עומד (עוזר עלייה).
   הגלגול והעלרוד מוגדלים פי 3 בציור כדי שיראו אותם. הערכים במספרים אמיתיים, לדוגמה בלבד.
   ========================================================================= */
import { mod } from 'inkworks/kit.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const G = 9.81, R = 40, SLOPE = Math.atan(0.15), ROLL_K = 5, PITCH_K = 4, VIS = 3, DT = 0.5 / 12;
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
const B = [0, 60, 110, 200, 280];
const fmt = (x, d = 1) => (Math.abs(x) < 0.5 * 10 ** -d ? 0 : x).toFixed(d);
const sgn = (x, d = 2) => { const s = fmt(x, d); return (+s > 0 ? '+' : '') + s; };
let curVT = 50;

const phaseIdx = (phi) => (phi < 60 ? 0 : phi < 110 ? 1 : phi < 200 ? 2 : phi < 280 ? 3 : 4);
const curv = (phi) => (sm(110, 130, phi) - sm(268, 285, phi)) / R;       // עקמומיות המסלול שהנהג מבקש (1/מ')
const slide = (phi) => sm(205, 228, phi) * (1 - sm(230, 258, phi));     // כמה האחור מחליק (0–1)
const escOn = (phi) => phi >= 226 && phi < 258;
const slope = (phi) => SLOPE * sm(285, 300, phi);

/* ---------- טבלה לכל חצי מעלה: מהירות, סבסוב, כיוון, מיקום. מחושבת מחדש כשמשנים את המהירות ---------- */
let table = null, tableV = -1;
function build(vT) {
  const N = 721, v0 = (vT + 30) / 3.6, v1 = vT / 3.6;
  const T = { v: new Float32Array(N), ax: new Float32Array(N), r: new Float32Array(N), rRef: new Float32Array(N), psi: new Float32Array(N), x: new Float32Array(N), z: new Float32Array(N) };
  let psi = 0, x = 0, z = 0;
  const vOf = (phi) => {
    if (phi < 60) return v0;
    if (phi < 100) return v0 + (v1 - v0) * (phi - 60) / 40;
    if (phi < 300) return v1;
    if (phi < 325) return v1 * (1 - (phi - 300) / 25);
    return 0;
  };
  for (let i = 0; i < N; i++) {
    const phi = i * 0.5, v = vOf(phi);
    const rRef = v * curv(phi);
    const r = rRef * (1 + 0.75 * slide(phi));
    T.v[i] = v; T.r[i] = r; T.rRef[i] = rRef; T.psi[i] = psi; T.x[i] = x; T.z[i] = z;
    T.ax[i] = (vOf(phi + 0.25) - vOf(phi - 0.25)) / (0.5 / 12);
    psi += r * DT;
    x += -Math.sin(psi) * v * DT; z += -Math.cos(psi) * v * DT;
  }
  return T;
}
function TB() { if (!table || Math.abs(tableV - curVT) > 0.5) { table = build(curVT); tableV = curVT; } return table; }
const at = (arr, phi) => { const f = clamp(phi, 0, 359.99) * 2, i = Math.floor(f), k = f - i; return arr[i] * (1 - k) + arr[i + 1] * k; };
const vel = (phi) => at(TB().v, phi), yawR = (phi) => at(TB().r, phi), yawRef = (phi) => at(TB().rRef, phi), head = (phi) => at(TB().psi, phi);
const axTrue = (phi) => at(TB().ax, phi);
/** התאוצה הרוחבית האמיתית (m/s²): v · r. חיובית שמאלה. */
const ay = (phi) => vel(phi) * yawR(phi);
/** מה שחיישן התאוצה האורכית מודד: התאוצה האמיתית ועוד רכיב כוח המשיכה בשיפוע. */
const axSensor = (phi) => axTrue(phi) + G * Math.sin(slope(phi));
const rollDeg = (phi) => -ROLL_K * ay(phi) / G;            // בפנייה שמאלה המרכב נוטה ימינה (שלילי)
const pitchDeg = (phi) => PITCH_K * axTrue(phi) / G;       // בבלימה החזית שוקעת (שלילי)
const kmh = (ms) => Math.round(ms * 3.6);
const dps = (rad) => rad * R2D;

const C = { straight: '#7b8494', brake: '#e5482f', turn: '#2f7de1', esc: '#d98e04', hill: '#16a34a', x: '#e5482f', y: '#16a34a', z: '#2f7de1' };

export default {
  id: 'imu3d',
  meta: {
    pageTitle: 'חיישני תנועה ברכב: סבסוב, גלגול, עלרוד ותאוצה',
    fig: 'איור 14',
    caption: 'רדיוס הפנייה 40 מ\' · שיפוע 15% · הגלגול והעלרוד מוגדלים פי 3 בציור · הערכים לדוגמה',
    title: 'איך הרכב <em>מרגיש</em> איך הוא זז',
    lede: 'יחידת החיישנים במרכז הרכב מודדת תאוצה בשלושה כיוונים ומהירות סיבוב סביב הציר האנכי (סבסוב). ESP משווה את הסבסוב בפועל לסבסוב שהנהג ביקש בהגה, ובולם גלגל בודד כשיש פער. עקבו אחרי הצירים, המספרים והגרף.',
    titleBlock: { title: 'חיישני תנועה', dwg: 'IMU-737913', scale: 'ללא קנה מידה' },
    alt: 'מודל תלת־ממדי של רכב עם יחידת חיישנים במרכזו ושלושה צירים: אדום קדימה (גלגול), ירוק הצידה (עלרוד) וכחול למעלה (סבסוב). הרכב בולם, פונה, מחליק עם התערבות ESP ועוצר בעלייה',
    layout: 'sheet',
  },
  strings: {
    prevAria: 'חזרה לשלב הקודם', nextAria: 'מעבר לשלב הבא', stepping: 'עובר שלב',
    prev: 'שלב קודם', next: 'שלב הבא',
    time: 'זמן',
    valueText: (phase, deg) => `${phase}, ${kmh(vel(deg))} קמ"ש`,
    chartAria: 'גרף הסבסוב, התאוצה הרוחבית והתאוצה האורכית לאורך התרחיש. גררו כדי לזוז בזמן',
  },
  cycle: 360,
  start: 30,
  bounds: () => B,
  phases: [
    { name: 'נסיעה ישרה', nick: 'הכול באפס', list: 'ישר', short: 'ישר', key: 'אין סיבוב', color: C.straight,
      text: 'הרכב נוסע ישר במהירות קבועה. אין תאוצה קדימה או הצידה, ואין סיבוב, ולכן החיישנים מראים אפס. רק חיישן התאוצה האנכית (Z) מראה 1 g: זה כוח המשיכה, שהחיישן תמיד מרגיש.' },
    { name: 'בלימה', nick: 'עלרוד', list: 'בלימה', short: 'בלימה', key: 'החזית שוקעת', color: C.brake,
      text: 'הנהג בולם. חיישן התאוצה האורכית (X) מראה ערך שלילי, והמרכב מסתובב קדימה סביב הציר הרוחבי (Y): החזית שוקעת והאחור מתרומם. הסיבוב הזה נקרא עלרוד (Pitch). את התאוצה האורכית משתמשים כדי לאמת את מהירות הרכב בבלימת ABS, ואת העלרוד לכיוון אוטומטי של הפנסים ולמתלה פעיל.' },
    { name: 'פנייה', nick: 'סבסוב וגלגול', list: 'פנייה', short: 'פנייה', key: 'r = v/R', color: C.turn,
      text: 'פנייה שמאלה ברדיוס 40 מ\'. הרכב מסתובב סביב הציר האנכי (Z): זה הסבסוב (Yaw), ונמדד במעלות לשנייה, r = v/R. חיישן התאוצה הרוחבית (Y) מראה a = v²/R. המרכב נוטה החוצה סביב הציר האורכי (X): זה הגלגול (Roll). שנו את המהירות במחוון: הסבסוב גדל כמו v, והתאוצה הרוחבית כמו v².' },
    { name: 'היגוי־יתר ו־ESP', nick: 'בלימת גלגל', list: 'ESP', short: 'ESP', key: 'בולם קדמי חיצוני', color: C.esc,
      text: 'האחור מאבד אחיזה, והרכב מסתובב מהר יותר ממה שהנהג ביקש: הסבסוב בפועל (כחול) גדול מהרצוי (מקווקו). ה־ESP מחשב את הסבסוב הרצוי מזווית ההגה ומהמהירות, משווה לחיישן, ומזהה היגוי־יתר. הוא בולם את הגלגל הקדמי החיצוני (ימני קדמי, באדום), יוצר מומנט נגדי ומחזיר את הרכב למסלול.' },
    { name: 'עצירה בעלייה', nick: 'g · sin α', list: 'עלייה', short: 'עלייה', key: 'החיישן מרגיש שיפוע', color: C.hill,
      text: 'הרכב עולה בשיפוע 15% (כ־8.5°) ועוצר. גם כשהרכב עומד, חיישן התאוצה האורכית מראה 0.15 g: הוא מרגיש את רכיב כוח המשיכה לאורך הרכב, g · sin α. כך עוזר העלייה (Hill Hold) ובלם החניה החשמלי יודעים שהרכב בשיפוע, ומחזיקים את הבלם עד שהנהג לוחץ על הגז.' },
  ],
  instances: { count: 1, label: 'רכב', short: 'רכב', offset: [0] },
  driver: {
    inputLabel: 'מהירות בפנייה',
    inputHint: 'מהירות הרכב בפנייה ברדיוס 40 מ\'. ב־50 קמ"ש: סבסוב כ־20°/s ותאוצה רוחבית כ־0.5 g.',
    input: (50 - 30) / 40,
    start: 50,
    target: (x) => 30 + 40 * x,
    inputFormat: (x) => `${Math.round(30 + 40 * x)} קמ"ש`,
    inertia: 30,
    degPerSec: () => 12,
  },
  speeds: [4, 2, 1],
  speed: 1,
  gauge: { max: 120, red: 100, minor: 5, major: 20, tick: (v) => v, label: 'קמ"ש מהירות', unit: 'km/h',
    value: (s) => vel(mod(s.phi[0], 360)) * 3.6, readout: (v) => Math.round(v) },
  chart: {
    label: 'סבסוב ותאוצות',
    aria: 'גרף הסבסוב, התאוצה הרוחבית והתאוצה האורכית לאורך התרחיש. גררו כדי לזוז בזמן',
    note: 'גררו על הגרף כדי לזוז בזמן. הקו האפור באמצע הוא אפס. כחול: הסבסוב בפועל (עד 60°/s), כחול מקווקו: הסבסוב הרצוי לפי ההגה. ירוק: תאוצה רוחבית (עד 1 g). אדום: מה שחיישן התאוצה האורכית מודד (עד 1 g, למטה = בלימה).',
    lift: {
      range: [0, 1],
      tick: 60,
      tickLabel: (d) => `${Math.round(d / 12)}`,
      labelAt: 330,
      first: { label: 'זמן (שניות)' },
      marks: [{ at: 60, label: 'בלימה' }, { at: 110, label: 'פנייה' }, { at: 200, label: 'ESP' }, { at: 280, label: 'עלייה' }],
      curves: [
        { label: 'אפס', color: '#c3ccd8', dash: [2, 4], f: () => 0.5, labelAt: 15 },
        { label: 'סבסוב', color: C.z, dash: [], f: (t) => 0.5 + 0.45 * clamp(dps(yawR(Math.min(t, 359.9))) / 60, -1, 1), labelAt: 160 },
        { label: 'רצוי', color: C.z, dash: [5, 4], f: (t) => 0.5 + 0.45 * clamp(dps(yawRef(Math.min(t, 359.9))) / 60, -1, 1), labelAt: 240 },
        { label: 'רוחבית', color: C.y, dash: [], f: (t) => 0.5 + 0.45 * clamp(ay(Math.min(t, 359.9)) / G, -1, 1), labelAt: 135 },
        { label: 'אורכית', color: C.x, dash: [], f: (t) => 0.5 + 0.45 * clamp(axSensor(Math.min(t, 359.9)) / G, -1, 1), labelAt: 80 },
      ],
    },
  },
  layers: [{ key: 'axes', label: 'צירים', on: true }, { key: 'grid', label: 'רשת כביש', on: true }],
  view: { target: [0, 0.15, 0], dir: [1.3, 0.5, -0.8], radius: 0.6, radiusCompact: 0.5, radiusFigure: 0.56, minDist: 0.8, maxDist: 8,
    box: [[-0.5, 0, -0.6], [0.5, 0.6, 0.45]] },
  compactCallouts: [1, 2, 3, 4],
  keyStates: [
    { at: 30, label: 'נסיעה ישרה' },
    { at: 85, label: 'בלימה' },
    { at: 170, label: 'פנייה' },
    { at: 240, label: 'ESP מתערב' },
    { at: 340, label: 'עומד בעלייה' },
  ],
  formula: ({ s }) => {
    const phi = mod(s.phi[0], 360), p = phaseIdx(phi), v = vel(phi);
    const lines = [
      `a<sub>x</sub> = 0 · a<sub>y</sub> = 0 · r = 0 · a<sub>z</sub> = 1 g`,
      `a<sub>x</sub> = Δv ÷ Δt = ${sgn(axTrue(phi) / G)} g · עלרוד ≈ ${fmt(pitchDeg(phi))}°`,
      `r = v ÷ R = ${fmt(v)} ÷ ${R} = ${fmt(yawR(phi), 2)} rad/s = ${fmt(dps(yawR(phi)))}°/s · a<sub>y</sub> = v · r = ${fmt(ay(phi) / G, 2)} g`,
      `r<sub>רצוי</sub> = ${fmt(dps(yawRef(phi)))}°/s · r<sub>בפועל</sub> = ${fmt(dps(yawR(phi)))}°/s${escOn(phi) ? ' → ESP בולם קדמי ימני' : ''}`,
      `a<sub>x</sub>(חיישן) = a + g · sin α = ${fmt(axTrue(phi), 1)} + 9.81 × ${fmt(Math.sin(slope(phi)), 3)} = ${fmt(axSensor(phi), 2)} m/s² = ${fmt(axSensor(phi) / G, 2)} g`,
    ];
    return { html: `<span dir="ltr" class="formula">${lines[p]}</span>` };
  },

  build(kit) {
    const { THREE, part, toon, M, scene } = kit;
    const root = new THREE.Group();
    scene.add(root);

    /* ---------- רשת הכביש: קבועה בעולם, זזה מתחת לרכב ---------- */
    const SP = 0.25, GN = 10;
    const gridMat = new THREE.LineBasicMaterial({ color: '#9aa5b6', transparent: true, opacity: 0.55 });
    const pts = [];
    for (let i = -GN; i <= GN; i++) { pts.push(i * SP, 0, -GN * SP, i * SP, 0, GN * SP, -GN * SP, 0, i * SP, GN * SP, 0, i * SP); }
    const grid = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)), gridMat);
    root.add(grid);

    /* ---------- הרכב: כיוון (סבסוב) ← שיפוע ← מרכב (גלגול ועלרוד) ---------- */
    const heading = new THREE.Group(); root.add(heading);
    const hill = new THREE.Group(); heading.add(hill);
    const ramp = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#dfe3ea', transparent: true, opacity: 0.85, depthWrite: false }));
    ramp.position.y = -0.001;
    hill.add(ramp);
    const wheels = [];
    const WR = 0.068;
    for (const [x, z] of [[-0.168, -0.27], [0.168, -0.27], [-0.168, 0.27], [0.168, 0.27]]) {
      const mat = toon('#5b6576');
      const w = new THREE.Group();
      w.add(part(new THREE.CylinderGeometry(WR, WR, 0.05, 28).rotateZ(Math.PI / 2), mat, { edges: false }));
      // חישוק בהיר עם חמישה חורים, כדי לראות את הגלגל מסתובב
      const rim = part(new THREE.CylinderGeometry(WR * 0.62, WR * 0.62, 0.052, 20).rotateZ(Math.PI / 2), M.alloy, { edges: false, outline: false });
      w.add(rim);
      for (let k = 0; k < 5; k++) {
        const a = k / 5 * Math.PI * 2;
        const h = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.054, 8).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#5b6576' }));
        h.position.set(0, Math.cos(a) * WR * 0.36, Math.sin(a) * WR * 0.36);
        w.add(h);
      }
      w.position.set(x, WR, z);
      hill.add(w);
      wheels.push({ w, mat, x, z });
    }
    const body = new THREE.Group();
    body.position.y = WR;                   // ציר הגלגול והעלרוד בערך בגובה הסרנים
    hill.add(body);
    const inner = new THREE.Group(); inner.position.y = -WR; body.add(inner);

    /* ---------- מרכב קופה אווירודינמי: פרופיל צד שמוחלק ומוחצן לרוחב ----------
       ציור מקורי בסגנון מכונית ספורט עם גג משתפל לאחור (fastback), פנסים עגולים וקשתות גלגלים. בלי סמל ובלי שם יצרן.
       בפרופיל: s = מרחק קדימה (s = −z ברכב), y = גובה. */
    const bodyShape = new THREE.Shape();
    bodyShape.moveTo(0.43, 0.058);
    bodyShape.quadraticCurveTo(0.455, 0.1, 0.415, 0.118);       // אף נמוך ומעוגל
    bodyShape.quadraticCurveTo(0.3, 0.142, 0.13, 0.152);        // מכסה מנוע ארוך ושטוח עד השמשה
    bodyShape.lineTo(-0.34, 0.152);                             // קו החלונות
    bodyShape.quadraticCurveTo(-0.41, 0.148, -0.44, 0.112);     // מכסה אחורי מעוגל
    bodyShape.quadraticCurveTo(-0.452, 0.075, -0.43, 0.05);     // זנב
    bodyShape.lineTo(-0.355, 0.05);
    bodyShape.absarc(-0.27, 0.068, 0.086, Math.PI, 0, true);    // קשת הגלגל האחורי
    bodyShape.lineTo(0.185, 0.05);
    bodyShape.absarc(0.27, 0.068, 0.086, Math.PI, 0, true);     // קשת הגלגל הקדמי
    bodyShape.lineTo(0.43, 0.05);
    bodyShape.closePath();
    const extrude = (shape, width, bevel) => {
      const g = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.7, bevelSegments: 4, curveSegments: 24 });
      g.translate(0, 0, -width / 2).rotateY(Math.PI / 2);      // s → −z, הרוחב → x
      return g;
    };
    const paint = toon('#f4b400');
    const smoke = toon('#2b3a4d', { transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: false });
    inner.add(part(extrude(bodyShape, 0.27, 0.026), paint, { edges: 40 }));
    // תא הנוסעים: שמשה משופעת, גג נמוך ומעוקל, וחלון אחורי ארוך שיורד עד הזנב. שקוף, כדי לראות את יחידת החיישנים
    const glassShape = new THREE.Shape();
    glassShape.moveTo(0.135, 0.15);
    glassShape.quadraticCurveTo(0.07, 0.24, 0.0, 0.268);
    glassShape.quadraticCurveTo(-0.07, 0.282, -0.15, 0.255);
    glassShape.quadraticCurveTo(-0.28, 0.2, -0.37, 0.15);
    glassShape.closePath();
    inner.add(part(extrude(glassShape, 0.21, 0.022), smoke, { edges: 40, outline: false }));
    // פנסים קדמיים עגולים על הכנפיים, ופס פנסים אחורי לרוחב הזנב
    const lampMat = toon('#fff7d6');
    for (const x of [-0.115, 0.115]) {
      const l = part(new THREE.CylinderGeometry(0.026, 0.026, 0.02, 20).rotateX(Math.PI / 2 - 0.35), lampMat, { edges: false });
      l.position.set(x, 0.128, -0.395);
      inner.add(l);
    }
    const brakeMat = new THREE.MeshBasicMaterial({ color: '#7f1d1d' });
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.016, 0.012), brakeMat);
    tail.position.set(0, 0.118, 0.44);
    tail.rotation.x = -0.5;
    inner.add(tail);
    // יחידת החיישנים במרכז, על הרצפה
    const sensor = part(new THREE.BoxGeometry(0.07, 0.025, 0.05), toon('#161b26'));
    sensor.position.set(0, 0.165, 0);
    inner.add(sensor);

    /* ---------- הצירים: חץ לכל ציר וקשת סיבוב סביבו ---------- */
    const axes = new THREE.Group(); axes.position.set(0, 0.165, 0); inner.add(axes);
    function axis(color, dir, len) {
      const g = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({ color });
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, len, 8).translate(0, len / 2, 0), mat);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.05, 12).translate(0, len + 0.025, 0), mat);
      g.add(shaft, tip);
      g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      // קשת הסיבוב: 3/4 טבעת סביב הציר, ליד הקצה
      const arcMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35 });
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.007, 8, 32, Math.PI * 1.5).rotateX(Math.PI / 2), arcMat);
      arc.position.y = len * 0.72;
      const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.04, 10).rotateX(Math.PI / 2).translate(0.055, 0, -0.012), arcMat);
      arc.add(arrow);
      g.add(arc);
      axes.add(g);
      return { g, arc, arcMat, len, dir };
    }
    const AX = axis(C.x, new THREE.Vector3(0, 0, -1), 0.5);    // קדימה: גלגול
    const AY = axis(C.y, new THREE.Vector3(-1, 0, 0), 0.36);   // שמאלה: עלרוד
    const AZ = axis(C.z, new THREE.Vector3(0, 1, 0), 0.38);    // למעלה: סבסוב

    const RED = new THREE.Color('#ef4444'), TIRE = new THREE.Color('#8f98a7');
    const BRAKE_ON = new THREE.Color('#ef4444'), BRAKE_OFF = new THREE.Color('#7f1d1d');
    const tmp = new THREE.Vector3();
    let spin = 0;
    function pose(theta, dt, state) {
      if (state && Number.isFinite(state.rate)) curVT = Math.round(state.rate);
      const phi = mod(theta, 360), p = phaseIdx(phi);
      const T = TB();
      // סבסוב: כיוון הרכב. הרשת זזה הפוך לדרך שהרכב עבר
      heading.rotation.y = head(phi);
      const px = at(T.x, phi), pz = at(T.z, phi);
      grid.position.set(-mod(px, SP), 0, -mod(pz, SP));
      // שיפוע: הרמפה והרכב נוטים יחד, והרשת נעלמת
      const sl = slope(phi);
      hill.rotation.x = sl;
      gridMat.opacity = 0.55 * (1 - clamp(sl / (3 * D2R)));
      ramp.visible = sl > 0.002;
      // גלגול ועלרוד של המרכב (מוגדלים פי 3)
      body.rotation.z = rollDeg(phi) * D2R * VIS;      // שלילי: הצד הימני יורד
      body.rotation.x = pitchDeg(phi) * D2R * VIS;     // שלילי: החזית יורדת
      // גלגלים: מסתובבים לפי המהירות; הקדמי הימני אדום כש־ESP בולם
      spin += vel(phi) / 0.3 * dt * 0.25;
      wheels.forEach((o) => { o.w.rotation.x = -spin; o.mat.color.copy(escOn(phi) && o.x > 0 && o.z < 0 ? RED : TIRE); });
      brakeMat.color.copy(axTrue(phi) < -1 || escOn(phi) ? BRAKE_ON : BRAKE_OFF);
      // הקשת של הסיבוב הפעיל מודגשת ומסתובבת
      const act = { x: p === 2, y: p === 1 || p === 4, z: p === 2 || p === 3 };
      for (const [k, A] of [['x', AX], ['y', AY], ['z', AZ]]) {
        A.arcMat.opacity = act[k] ? 0.95 : 0.25;
        const s = act[k] ? 1.25 : 1;
        A.arc.scale.set(s, s, s);
      }
      AZ.arc.rotation.y += dt * dps(yawR(phi)) * D2R * 2;
    }

    const wp = (obj, v, off = [0, 0, 0]) => { obj.localToWorld(tmp.set(...off)); return v.copy(tmp); };
    return {
      root,
      pose,
      setLayer(key, on) {
        if (key === 'axes') axes.visible = on;
        if (key === 'grid') grid.visible = on;
      },
      callouts: [
        { n: 1, name: 'יחידת חיישנים: תאוצה וסבסוב', short: 'יחידת חיישנים', at: (v) => wp(sensor, v) },
        { n: 2, name: 'ציר X (אורך): גלגול, Roll', short: 'X: גלגול', at: (v) => wp(AX.g, v, [0, AX.len + 0.05, 0]) },
        { n: 3, name: 'ציר Y (רוחב): עלרוד, Pitch', short: 'Y: עלרוד', at: (v) => wp(AY.g, v, [0, AY.len + 0.05, 0]) },
        { n: 4, name: 'ציר Z (אנכי): סבסוב, Yaw', short: 'Z: סבסוב', at: (v) => wp(AZ.g, v, [0, AZ.len + 0.05, 0]) },
        { n: 5, name: 'גלגל קדמי ימני: ESP בולם', short: 'גלגל ש־ESP בולם', at: (v) => wp(wheels[1].w, v, [0.03, 0.04, 0]) },
      ],
      readouts: [
        { label: 'מצב', value: ({ phi }) => ['נסיעה ישרה', 'בלימה', 'פנייה שמאלה', 'היגוי־יתר ו־ESP', 'עלייה ועצירה'][phaseIdx(phi)] },
        { label: 'מהירות', value: ({ phi }) => `${kmh(vel(phi))} קמ"ש` },
        { label: 'סבסוב בפועל (Z)', value: ({ phi }) => `${fmt(dps(yawR(phi)))}°/s` },
        { label: 'סבסוב רצוי (מההגה)', value: ({ phi }) => { const d = dps(yawR(phi) - yawRef(phi)); return { text: `${fmt(dps(yawRef(phi)))}°/s`, cls: Math.abs(d) > 3 ? 'hot' : '' }; } },
        { label: 'תאוצה רוחבית (Y)', value: ({ phi }) => `${fmt(ay(phi) / G, 2)} g` },
        { label: 'תאוצה אורכית (X), חיישן', value: ({ phi }) => `${sgn(axSensor(phi) / G)} g` },
        { label: 'גלגול / עלרוד', value: ({ phi }) => `${fmt(rollDeg(phi))}° / ${fmt(pitchDeg(phi) + slope(phi) * R2D)}°` },
        { label: 'ESP', value: ({ phi }) => (escOn(phi) ? { text: 'בולם קדמי ימני', cls: 'hot' } : 'מנטר') },
      ],
    };
  },
};

export { vel, yawR, yawRef, ay, axSensor };
