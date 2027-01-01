/* =========================================================================
   מנגנון: חיישני תנועה ברכב (סבסוב, גלגול, עלרוד ותאוצה), בתלת־ממד. מודל מקורי לאתר מוטיטק,
   כתוב במבנה של מנגנוני Inkworks (רישיון MIT).

   רכב עם יחידת חיישנים (תאוצה בשלושה צירים וסבסוב) במרכז הכובד, ושלושה צירים לפי ISO 8855:
   X קדימה (סביבו גלגול, Roll), Y שמאלה (סביבו עלרוד, Pitch), Z למעלה (סביבו סבסוב, Yaw).
   הרכב נוסע על כביש: קטע ישר, פנייה שמאלה בטבעת ברדיוס 40 מ', יציאה ישרה ועלייה.
   התרחיש (theta, 360° = 30 שניות, זמן אמיתי). המחוון קובע את מהירות הפנייה vT:
     0–40     נסיעה ישרה ב־vT + 30 קמ"ש. החיישנים מראים אפס (חוץ מכוח המשיכה בציר Z).
     40–80    בלימה ל־vT: תאוצה אורכית שלילית, והחזית שוקעת (עלרוד).
     80–150   פנייה שמאלה: סבסוב r = v/R, תאוצה רוחבית a = v²/R, והמרכב נוטה החוצה (גלגול).
     150–220  היגוי־יתר: האחור מחליק החוצה והרכב מסתובב יותר מהכביש. ESP בולם את הקדמי החיצוני (ימני).
     220–290  תת־היגוי: החזית "בורחת" לשפת הכביש החיצונית. ESP בולם את האחורי הפנימי (שמאלי).
     290–360  יציאה ועלייה בשיפוע 15%, עצירה: חיישן התאוצה האורכית מראה g·sin α גם כשהרכב עומד.
   הקו הכחול המקווקו הוא המסלול הרצוי (מרכז הנתיב), והכתום הוא המסלול שהרכב עבר בפועל.
   קנה המידה: המסלול ב־0.08 יחידות למטר (כך שהסבסוב בציור שווה לסבסוב האמיתי). הרכב והכביש מוגדלים,
   והגלגול, העלרוד והשיפוע מוגדלים בציור כדי שיראו אותם. הערכים במספרים אמיתיים, לדוגמה בלבד.
   ========================================================================= */
import { mod } from 'inkworks/kit.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const G = 9.81, R = 40, SLOPE = Math.atan(0.15), ROLL_K = 5, PITCH_K = 4, VIS = 3, DT = 0.5 / 12;
const K = 0.08, RV = R * K, ROAD_W = 0.9, HILL_VIS = 20 * Math.PI / 180;
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
const B = [0, 40, 80, 150, 220, 290];
const fmt = (x, d = 1) => (Math.abs(x) < 0.5 * 10 ** -d ? 0 : x).toFixed(d);
const sgn = (x, d = 2) => { const s = fmt(x, d); return (+s > 0 ? '+' : '') + s; };
let curVT = 50;

const phaseIdx = (phi) => (phi < 40 ? 0 : phi < 80 ? 1 : phi < 150 ? 2 : phi < 220 ? 3 : phi < 290 ? 4 : 5);
const onRing = (phi) => phi >= 80 && phi < 290;
const osF = (phi) => sm(152, 168, phi) * (1 - sm(176, 202, phi));     // היגוי־יתר: כמה האחור מחליק (0–1)
const usF = (phi) => sm(222, 240, phi) * (1 - sm(252, 280, phi));     // תת־היגוי: כמה החזית בורחת החוצה (0–1)
const escOS = (phi) => phi >= 168 && phi < 205;
const escUS = (phi) => phi >= 240 && phi < 280;
const escOn = (phi) => escOS(phi) || escUS(phi);
const slope = (phi) => SLOPE * sm(300, 312, phi);                     // השיפוע האמיתי (15%)
const hillVis = (phi) => HILL_VIS * sm(300, 312, phi);                // השיפוע בציור (מוגדל)
/** הסטייה מכיוון הכביש (רדיאנים, חיובי = הרכב מסתובב יותר שמאלה) והסטייה הצידה מהמרכז (יחידות, חיובי = החוצה). */
const delta = (phi) => 0.6 * osF(phi) - 0.14 * usF(phi);
const offset = (phi) => 0.3 * usF(phi) - 0.04 * osF(phi);

/* ---------- טבלה לכל חצי מעלה: מהירות, סבסוב, כיוון ומיקום מרכז הנתיב. מחושבת מחדש כשמשנים את המהירות ---------- */
let table = null, tableV = -1, tableVer = 0;
function build(vT) {
  const N = 721, v0 = (vT + 30) / 3.6, v1 = vT / 3.6;
  const T = { v: new Float32Array(N), ax: new Float32Array(N), r: new Float32Array(N), rRef: new Float32Array(N),
    psi: new Float32Array(N), x: new Float32Array(N), y: new Float32Array(N), z: new Float32Array(N) };
  let psi = 0, x = 0, y = 0, z = 0;
  const vOf = (phi) => {
    if (phi < 40) return v0;
    if (phi < 75) return v0 + (v1 - v0) * (phi - 40) / 35;
    if (phi < 312) return v1;
    if (phi < 336) return v1 * (1 - (phi - 312) / 24);
    return 0;
  };
  for (let i = 0; i < N; i++) {
    const phi = i * 0.5, v = vOf(phi);
    const rRef = onRing(phi) ? v / R : 0;
    const dDelta = (delta(phi + 0.25) - delta(phi - 0.25)) / DT;
    T.v[i] = v; T.rRef[i] = rRef; T.r[i] = rRef * (1 - 0.35 * usF(phi)) + dDelta;
    T.psi[i] = psi; T.x[i] = x; T.y[i] = y; T.z[i] = z;
    T.ax[i] = (vOf(phi + 0.25) - vOf(phi - 0.25)) / DT;
    psi += rRef * DT;
    const a = hillVis(phi), ds = v * K * DT;
    x += -Math.sin(psi) * Math.cos(a) * ds; z += -Math.cos(psi) * Math.cos(a) * ds; y += Math.sin(a) * ds;
  }
  return T;
}
function TB() { if (!table || Math.abs(tableV - curVT) > 0.5) { table = build(curVT); tableV = curVT; tableVer++; } return table; }
const at = (arr, phi) => { const f = clamp(phi, 0, 359.99) * 2, i = Math.floor(f), k = f - i; return arr[i] * (1 - k) + arr[i + 1] * k; };
const vel = (phi) => at(TB().v, phi), yawR = (phi) => at(TB().r, phi), yawRef = (phi) => at(TB().rRef, phi), headC = (phi) => at(TB().psi, phi);
const axTrue = (phi) => at(TB().ax, phi);
/** מיקום הרכב בפועל: מרכז הנתיב ועוד הסטייה הצידה (ימינה מהכיוון = החוצה בפנייה שמאלה). */
function carPos(phi, out) {
  const T = TB(), p = headC(phi), d = offset(phi);
  return out.set(at(T.x, phi) + Math.cos(p) * d, at(T.y, phi), at(T.z, phi) - Math.sin(p) * d);
}
/** התאוצה הרוחבית האמיתית (m/s²): v · r. חיובית שמאלה. */
const ay = (phi) => vel(phi) * yawR(phi);
/** מה שחיישן התאוצה האורכית מודד: התאוצה האמיתית ועוד רכיב כוח המשיכה בשיפוע. */
const axSensor = (phi) => axTrue(phi) + G * Math.sin(slope(phi));
const rollDeg = (phi) => -ROLL_K * ay(phi) / G;            // בפנייה שמאלה המרכב נוטה ימינה (שלילי)
const pitchDeg = (phi) => PITCH_K * axTrue(phi) / G;       // בבלימה החזית שוקעת (שלילי)
const kmh = (ms) => Math.round(ms * 3.6);
const dps = (rad) => rad * R2D;
const escText = (phi) => (escOS(phi) ? 'בולם קדמי חיצוני (ימני)' : escUS(phi) ? 'בולם אחורי פנימי (שמאלי)' : '');

const C = { straight: '#7b8494', brake: '#e5482f', turn: '#2f7de1', os: '#d98e04', us: '#9333ea', hill: '#16a34a', x: '#e5482f', y: '#16a34a', z: '#2f7de1' };

const LABELS = [[1, 2, 3, 4, 5], [1, 3, 5], [1, 2, 4, 5], [1, 4, 5], [1, 4, 5], [1, 3, 5]];

export default {
  id: 'imu3d',
  meta: {
    pageTitle: 'חיישני תנועה ברכב: סבסוב, גלגול, עלרוד ותאוצה',
    fig: 'איור 14',
    caption: 'רדיוס הפנייה 40 מ\' · שיפוע 15% · כחול מקווקו: המסלול הרצוי, כתום: המסלול בפועל · הרכב, הכביש, הגלגול, העלרוד והשיפוע מוגדלים בציור · הערכים לדוגמה',
    title: 'איך הרכב <em>מרגיש</em> איך הוא זז',
    lede: 'יחידת החיישנים במרכז הרכב מודדת תאוצה בשלושה כיוונים ומהירות סיבוב סביב הציר האנכי (סבסוב). ESP משווה את הסבסוב בפועל לסבסוב שהנהג ביקש בהגה, ובולם גלגל בודד כשיש פער. עקבו אחרי הכביש, הצירים, המספרים והגרף.',
    titleBlock: { title: 'חיישני תנועה', dwg: 'IMU-737913', scale: 'ללא קנה מידה' },
    alt: 'מודל תלת־ממדי של רכב עם יחידת חיישנים במרכזו ושלושה צירים: אדום קדימה (גלגול), ירוק הצידה (עלרוד) וכחול למעלה (סבסוב). הרכב נוסע על כביש: בולם, פונה, מחליק בהיגוי־יתר ובתת־היגוי עם בלימת גלגל של ESP, ועוצר בעלייה',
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
  start: 20,
  bounds: () => B,
  phases: [
    { name: 'נסיעה ישרה', nick: 'הכול באפס', list: 'ישר', short: 'ישר', key: 'אין סיבוב', color: C.straight,
      text: 'הרכב נוסע ישר במהירות קבועה. אין תאוצה קדימה או הצידה, ואין סיבוב, ולכן החיישנים מראים אפס. רק חיישן התאוצה האנכית (Z) מראה 1 g: זה כוח המשיכה, שהחיישן תמיד מרגיש.' },
    { name: 'בלימה', nick: 'עלרוד', list: 'בלימה', short: 'בלימה', key: 'החזית שוקעת', color: C.brake,
      text: 'הנהג בולם לפני הפנייה. חיישן התאוצה האורכית (X) מראה ערך שלילי, והמרכב מסתובב קדימה סביב הציר הרוחבי (Y): החזית שוקעת והאחור מתרומם. הסיבוב הזה נקרא עלרוד (Pitch). את התאוצה האורכית משתמשים כדי לאמת את מהירות הרכב בבלימת ABS, ואת העלרוד לכיוון אוטומטי של הפנסים ולמתלה פעיל.' },
    { name: 'פנייה', nick: 'סבסוב וגלגול', list: 'פנייה', short: 'פנייה', key: 'r = v/R', color: C.turn,
      text: 'פנייה שמאלה ברדיוס 40 מ\'. הרכב נוסע במרכז הנתיב (הקו הכתום על הקו הכחול) ומסתובב סביב הציר האנכי (Z): זה הסבסוב (Yaw), ונמדד במעלות לשנייה, r = v/R. חיישן התאוצה הרוחבית (Y) מראה a = v²/R. המרכב נוטה החוצה סביב הציר האורכי (X): זה הגלגול (Roll). שנו את המהירות במחוון: הסבסוב גדל כמו v, והתאוצה הרוחבית כמו v².' },
    { name: 'היגוי־יתר ו־ESP', nick: 'קדמי חיצוני', list: 'היגוי־יתר', short: 'יתר', key: 'בולם קדמי חיצוני', color: C.os,
      text: 'היגוי־יתר (Oversteer): הגלגלים האחוריים מאבדים אחיזה, האחור מחליק החוצה, והרכב מסתובב יותר מהכביש. החיישן מראה סבסוב בפועל גדול מהרצוי (שה־ESP מחשב מזווית ההגה ומהמהירות). ESP בולם את הגלגל הקדמי החיצוני (ימני קדמי, מסומן באדום). הבלימה יוצרת מומנט שמסובב את הרכב חזרה ימינה (החץ האדום), והרכב חוזר לנתיב.' },
    { name: 'תת־היגוי ו־ESP', nick: 'אחורי פנימי', list: 'תת־היגוי', short: 'תת', key: 'בולם אחורי פנימי', color: C.us,
      text: 'תת־היגוי (Understeer): הגלגלים הקדמיים מאבדים אחיזה, והרכב ממשיך כמעט ישר: הקו הכתום בורח מהכחול לשפת הכביש החיצונית. החיישן מראה סבסוב בפועל קטן מהרצוי. ESP בולם את הגלגל האחורי הפנימי (שמאלי אחורי, מסומן באדום), ולרוב גם מוריד מומנט מנוע. הבלימה מסובבת את הרכב פנימה (החץ האדום), והוא חוזר למרכז הנתיב.' },
    { name: 'עצירה בעלייה', nick: 'g · sin α', list: 'עלייה', short: 'עלייה', key: 'החיישן מרגיש שיפוע', color: C.hill,
      text: 'הרכב יוצא מהפנייה, עולה בעלייה בשיפוע 15% (כ־8.5°, בציור מוגדל) ועוצר. גם כשהרכב עומד, חיישן התאוצה האורכית מראה 0.15 g: הוא מרגיש את רכיב כוח המשיכה לאורך הרכב, g · sin α. כך עוזר העלייה (Hill Hold) ובלם החניה החשמלי יודעים שהרכב בשיפוע, ומחזיקים את הבלם עד שהנהג לוחץ על הגז.' },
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
    note: 'גררו על הגרף כדי לזוז בזמן. הקו האפור באמצע הוא אפס. כחול: הסבסוב בפועל (עד 60°/s), כחול מקווקו: הסבסוב הרצוי לפי ההגה. בהיגוי־יתר הכחול עולה מעל המקווקו, ובתת־היגוי יורד מתחתיו. ירוק: תאוצה רוחבית (עד 1 g). אדום: מה שחיישן התאוצה האורכית מודד (עד 1 g, למטה = בלימה).',
    lift: {
      range: [0, 1],
      tick: 60,
      tickLabel: (d) => `${Math.round(d / 12)}`,
      labelAt: 330,
      first: { label: 'זמן (שניות)' },
      marks: [{ at: 40, label: 'בלימה' }, { at: 80, label: 'פנייה' }, { at: 150, label: 'יתר' }, { at: 220, label: 'תת' }, { at: 290, label: 'עלייה' }],
      curves: [
        { label: 'אפס', color: '#c3ccd8', dash: [2, 4], f: () => 0.5, labelAt: 15 },
        { label: 'סבסוב', color: C.z, dash: [], f: (t) => 0.5 + 0.45 * clamp(dps(yawR(Math.min(t, 359.9))) / 60, -1, 1), labelAt: 172 },
        { label: 'רצוי', color: C.z, dash: [5, 4], f: (t) => 0.5 + 0.45 * clamp(dps(yawRef(Math.min(t, 359.9))) / 60, -1, 1), labelAt: 250 },
        { label: 'רוחבית', color: C.y, dash: [], f: (t) => 0.5 + 0.45 * clamp(ay(Math.min(t, 359.9)) / G, -1, 1), labelAt: 110 },
        { label: 'אורכית', color: C.x, dash: [], f: (t) => 0.5 + 0.45 * clamp(axSensor(Math.min(t, 359.9)) / G, -1, 1), labelAt: 55 },
      ],
    },
  },
  layers: [{ key: 'axes', label: 'צירים', on: true }, { key: 'grid', label: 'רשת', on: true }, { key: 'path', label: 'מסלולים', on: true }],
  view: { target: [0, 0.15, 0], dir: [1.3, 0.5, -0.8], radius: 0.6, radiusCompact: 0.5, radiusFigure: 0.56, minDist: 0.8, maxDist: 12,
    box: [[-0.5, 0, -0.6], [0.5, 0.6, 0.45]] },
  // התוויות שמוצגות בטלפון: בכל שלב רק אלה שמדברים עליהן. לוח התוויות קורא את הרשימה בכל ציור
  get compactCallouts() { const s = globalThis.__sheet; return LABELS[s ? s.api.phaseOf(s.state.phi[s.state.focus]) : 0]; },
  keyStates: [
    { at: 20, label: 'נסיעה ישרה' },
    { at: 60, label: 'בלימה' },
    { at: 120, label: 'פנייה' },
    { at: 186, label: 'היגוי־יתר' },
    { at: 258, label: 'תת־היגוי' },
    { at: 345, label: 'עומד בעלייה' },
  ],
  formula: ({ s }) => {
    const phi = mod(s.phi[0], 360), p = phaseIdx(phi), v = vel(phi);
    const rr = fmt(dps(yawRef(phi))), ra = fmt(dps(yawR(phi)));
    const lines = [
      `a<sub>x</sub> = 0 · a<sub>y</sub> = 0 · r = 0 · a<sub>z</sub> = 1 g`,
      `a<sub>x</sub> = Δv ÷ Δt = ${sgn(axTrue(phi) / G)} g · עלרוד ≈ ${fmt(pitchDeg(phi))}°`,
      `r = v ÷ R = ${fmt(v)} ÷ ${R} = ${fmt(yawR(phi), 2)} rad/s = ${fmt(dps(yawR(phi)))}°/s · a<sub>y</sub> = v · r = ${fmt(ay(phi) / G, 2)} g`,
      `r<sub>בפועל</sub> = ${ra}°/s ${yawR(phi) - yawRef(phi) > 0.03 ? '&gt;' : '≈'} r<sub>רצוי</sub> = ${rr}°/s${escOS(phi) ? ' → היגוי־יתר: ESP בולם קדמי חיצוני' : ''}`,
      `r<sub>בפועל</sub> = ${ra}°/s ${yawR(phi) - yawRef(phi) < -0.03 ? '&lt;' : '≈'} r<sub>רצוי</sub> = ${rr}°/s${escUS(phi) ? ' → תת־היגוי: ESP בולם אחורי פנימי' : ''}`,
      `a<sub>x</sub>(חיישן) = a + g · sin α = ${fmt(axTrue(phi), 1)} + 9.81 × ${fmt(Math.sin(slope(phi)), 3)} = ${fmt(axSensor(phi), 2)} m/s² = ${fmt(axSensor(phi) / G, 2)} g`,
    ];
    return { html: `<span dir="ltr" class="formula">${lines[p]}</span>` };
  },

  build(kit) {
    const { THREE, part, toon, M, scene, camera, controls } = kit;
    const root = new THREE.Group();
    scene.add(root);
    const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

    /* ---------- רשת הקרקע: זזה מתחת לרכב ---------- */
    const SP = 0.25, GN = 28;
    const gridMat = new THREE.LineBasicMaterial({ color: '#9aa5b6', transparent: true, opacity: 0.45 });
    const pts = [];
    for (let i = -GN; i <= GN; i++) { pts.push(i * SP, 0, -GN * SP, i * SP, 0, GN * SP, -GN * SP, 0, i * SP, GN * SP, 0, i * SP); }
    const grid = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)), gridMat);
    root.add(grid);

    /* ---------- העולם: הכביש, המסלולים והשלט. זז כולו הפוך למיקום הרכב ---------- */
    const world = new THREE.Group(); root.add(world);
    const roadG = new THREE.Group(); world.add(roadG);
    const pathG = new THREE.Group(); world.add(pathG);
    const asphalt = new THREE.MeshBasicMaterial({ color: '#b9c0cb', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const bank = new THREE.MeshBasicMaterial({ color: '#d8c7a3', side: THREE.DoubleSide });
    const edgeMat = new THREE.LineBasicMaterial({ color: '#ffffff' });
    const wantMat = new THREE.LineDashedMaterial({ color: C.z, dashSize: 0.12, gapSize: 0.08 });
    const actMat = new THREE.MeshBasicMaterial({ color: '#f97316', side: THREE.DoubleSide, depthTest: false, transparent: true, opacity: 0.95 });

    function ribbon(P, w, y0 = 0.004) {
      const pos = [], L = [], Rr = [], idx = [];
      for (let i = 0; i < P.length; i++) {
        const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
        let tx = b.x - a.x, tz = b.z - a.z; const n = Math.hypot(tx, tz) || 1; tx /= n; tz /= n;
        const sx = -tz * w / 2, sz = tx * w / 2;
        L.push(V3(P[i].x + sx, P[i].y + y0, P[i].z + sz)); Rr.push(V3(P[i].x - sx, P[i].y + y0, P[i].z - sz));
        pos.push(L[i].x, L[i].y, L[i].z, Rr[i].x, Rr[i].y, Rr[i].z);
        if (i) { const k = 2 * i; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
      }
      const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
      return { g, L, Rr };
    }
    const line = (P, mat, dashed = false) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(P), mat); if (dashed) l.computeLineDistances(); return l; };
    function textSprite(lines, bg, fg, w = 512, h = 170, scale = 0.5) {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d');
      x.fillStyle = bg; x.beginPath(); x.roundRect(6, 6, w - 12, h - 12, 26); x.fill();
      x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl';
      lines.forEach((t, i) => { x.font = `bold ${i ? 50 : 58}px "Noto Sans Hebrew", Arial, sans-serif`; x.fillText(t, w / 2, h / (lines.length + 1) * (i + 1) + (i ? 6 : 0)); });
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
      s.scale.set(scale, scale * h / w, 1); s.renderOrder = 10;
      return s;
    }
    // שלט "עלייה 15%"
    const sign = new THREE.Group(); world.add(sign);
    {
      const c = document.createElement('canvas'); c.width = 256; c.height = 256;
      const x = c.getContext('2d');
      x.fillStyle = '#ffffff'; x.strokeStyle = '#dc2626'; x.lineWidth = 22; x.lineJoin = 'round';
      x.beginPath(); x.moveTo(128, 18); x.lineTo(240, 228); x.lineTo(16, 228); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = '#111827'; x.font = 'bold 74px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('15%', 128, 168);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const board = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide }));
      board.position.y = 0.62;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.42, 8).translate(0, 0.21, 0), new THREE.MeshBasicMaterial({ color: '#6b7280' }));
      sign.add(board, pole);
      sign.userData.board = board;
    }

    let roadVer = -1;
    function buildRoad() {
      const T = TB();
      for (const g of [roadG, pathG]) while (g.children.length) { const o = g.children.pop(); o.geometry?.dispose(); }
      const P = (phi) => V3(at(T.x, phi), at(T.y, phi), at(T.z, phi));
      // קטע ישר לפני הפנייה, כולל המשך אחורה
      const a = [V3(0, 0, 6)]; for (let p = 0; p <= 80; p += 2) a.push(P(p));
      // יציאה מהפנייה והעלייה, ועוד המשך קדימה בשיפוע
      const e = []; for (let p = 290; p <= 359.5; p += 1) e.push(P(p));
      const last = e[e.length - 1], ps = headC(359.5), fw = V3(-Math.sin(ps), 0, -Math.cos(ps));
      for (let k = 1; k <= 6; k++) { const s = k * 0.4; e.push(V3(last.x + fw.x * Math.cos(HILL_VIS) * s, last.y + Math.sin(HILL_VIS) * s, last.z + fw.z * Math.cos(HILL_VIS) * s)); }
      for (const pts of [a, e]) {
        const r = ribbon(pts, ROAD_W);
        roadG.add(new THREE.Mesh(r.g, asphalt), line(r.L, edgeMat), line(r.Rr, edgeMat));
        pathG.add(line(pts.map((q) => V3(q.x, q.y + 0.006, q.z)), wantMat, true));
        // סוללה מתחת לעלייה: קירות משני הצדדים עד הקרקע
        for (const side of [r.L, r.Rr]) {
          const pos = [], idx = [];
          side.forEach((q, i) => { pos.push(q.x, q.y, q.z, q.x, 0, q.z); if (i) { const k = 2 * i; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
          const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
          if (pts === e) roadG.add(new THREE.Mesh(g, bank));
        }
      }
      // הפנייה: טבעת ברדיוס 40 מ' (בציור RV)
      const p80 = headC(80), c80 = P(80), cx = c80.x - Math.cos(p80) * RV, cz = c80.z + Math.sin(p80) * RV;
      const ring = new THREE.Mesh(new THREE.RingGeometry(RV - ROAD_W / 2, RV + ROAD_W / 2, 160).rotateX(-Math.PI / 2), asphalt);
      ring.position.set(cx, 0.004, cz);
      roadG.add(ring);
      const circ = (r, y) => { const q = []; for (let i = 0; i <= 160; i++) { const t = i / 160 * Math.PI * 2; q.push(V3(cx + Math.cos(t) * r, y, cz + Math.sin(t) * r)); } return q; };
      roadG.add(line(circ(RV - ROAD_W / 2, 0.006), edgeMat), line(circ(RV + ROAD_W / 2, 0.006), edgeMat));
      pathG.add(line(circ(RV, 0.007), wantMat, true));
      // השלט בצד השמאלי של העלייה, ליד מקום העצירה, פונה הצידה (אל המצלמה)
      const s0 = P(352), ps0 = headC(352);
      sign.position.set(s0.x - Math.cos(ps0) * (ROAD_W / 2 + 0.12), s0.y, s0.z + Math.sin(ps0) * (ROAD_W / 2 + 0.12));
      sign.rotation.y = ps0 + Math.PI / 2;
      roadVer = tableVer;
    }

    // המסלול בפועל: פס כתום דק לאורך מה שהרכב עבר בשניות האחרונות
    let trail = null;
    const tv = V3();
    function updateTrail(phi) {
      if (trail) { pathG.remove(trail); trail.geometry.dispose(); trail = null; }
      const p0 = Math.max(0, phi - 90);
      if (phi - p0 < 1) return;
      const P = [];
      for (let p = p0; p <= phi; p += 0.5) { carPos(p, tv); P.push(V3(tv.x, tv.y + 0.008, tv.z)); }
      if (P.length < 2) return;
      trail = new THREE.Mesh(ribbon(P, 0.045, 0).g, actMat); trail.renderOrder = 5;
      pathG.add(trail);
    }

    /* ---------- הרכב: כיוון (סבסוב) ← שיפוע ← מרכב (גלגול ועלרוד) ---------- */
    const heading = new THREE.Group(); root.add(heading);
    const hill = new THREE.Group(); heading.add(hill);
    const wheels = [];
    const WR = 0.068;
    const haloMat = new THREE.MeshBasicMaterial({ color: '#ef4444', transparent: true, opacity: 0.9, depthTest: false });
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
      // הילה אדומה סביב גלגל שנבלם
      const halo = new THREE.Mesh(new THREE.TorusGeometry(WR * 1.35, 0.014, 8, 32).rotateY(Math.PI / 2), haloMat);
      halo.renderOrder = 8; halo.visible = false;
      w.add(halo);
      w.position.set(x, WR, z);
      hill.add(w);
      wheels.push({ w, mat, halo, x, z });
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

    /* ---------- התערבות ESP: חץ המומנט המתקן ותווית הגלגל שנבלם ---------- */
    const momentFlip = new THREE.Group(); momentFlip.position.y = 0.1; heading.add(momentFlip);
    const moment = new THREE.Group(); momentFlip.add(moment);
    {
      const mm = new THREE.MeshBasicMaterial({ color: '#ef4444', side: THREE.DoubleSide, depthTest: false, transparent: true, opacity: 0.9 });
      const RA = 0.62, ARC = 1.5;
      const arcM = new THREE.Mesh(new THREE.TorusGeometry(RA, 0.016, 8, 40, ARC).rotateX(Math.PI / 2), mm);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.11, 14), mm);
      tip.position.set(RA * Math.cos(ARC), 0, RA * Math.sin(ARC));
      tip.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(-Math.sin(ARC), 0, Math.cos(ARC)));
      arcM.renderOrder = tip.renderOrder = 9;
      moment.add(arcM, tip);
      moment.rotation.y = Math.PI / 2 + ARC / 2;            // הקשת מול חזית הרכב; בלי שיקוף: עם כיוון השעון (ימינה)
    }
    const labelOS = textSprite(['ESP בולם', 'קדמי חיצוני'], '#dc2626', '#ffffff');
    const labelUS = textSprite(['ESP בולם', 'אחורי פנימי'], '#dc2626', '#ffffff');
    labelOS.position.set(0.32, 0.42, -0.3); labelUS.position.set(-0.32, 0.42, 0.3);
    heading.add(labelOS, labelUS);

    /* ---------- המצלמה: מבט מלמעלה על הכביש בפנייה, ומבט מהצד בעלייה ---------- */
    let introT = 0;                                          // זמן הפריימים מאז ההתחלה: אנימציית הפתיחה של הדף נמשכת 1.8 שניות שלהם
    let camPhase = -1, camMult = 1, camTw = null;
    const D0 = V3(1.3, 0.5, -0.8).normalize(), DTOP = V3(0.25, 1.6, 0.55).normalize();
    const camPreset = (p) => {
      if (p >= 2 && p <= 4) return { dir: DTOP, mult: 2.4 };
      if (p === 5) {
        const ps = headC(300), r = V3(Math.cos(ps), 0, -Math.sin(ps)), f = V3(-Math.sin(ps), 0, -Math.cos(ps));
        return { dir: r.multiplyScalar(1).add(V3(0, 0.3, 0)).addScaledVector(f, 0.2).normalize(), mult: 2.0 };
      }
      return { dir: D0, mult: 1 };
    };
    const camDir = V3();
    function updateCamera(p) {
      if (introT < 2) return;                                  // לא מפריעים לאנימציית הפתיחה של הדף
      if (p !== camPhase) {
        const to = camPreset(p);
        camDir.copy(camera.position).sub(controls.target).normalize();
        camTw = { from: camDir.clone(), to: to.dir, m0: camMult, m1: to.mult, t0: performance.now() };
        camPhase = p;
      }
      if (!camTw) return;
      const t = clamp((performance.now() - camTw.t0) / 1400), e = t * t * (3 - 2 * t);
      const base = camera.position.distanceTo(controls.target) / camMult;
      camMult = camTw.m0 + (camTw.m1 - camTw.m0) * e;
      camDir.copy(camTw.from).lerp(camTw.to, e).normalize();
      camera.position.copy(controls.target).addScaledVector(camDir, base * camMult);
      if (t >= 1) camTw = null;
    }

    const RED = new THREE.Color('#ef4444'), TIRE = new THREE.Color('#5b6576');
    const BRAKE_ON = new THREE.Color('#ef4444'), BRAKE_OFF = new THREE.Color('#7f1d1d');
    const tmp = V3(), cp = V3();
    let spin = 0;
    function pose(theta, dt, state) {
      if (state && Number.isFinite(state.rate)) curVT = Math.round(state.rate);
      const phi = mod(theta, 360), p = phaseIdx(phi);
      TB();
      if (roadVer !== tableVer) buildRoad();
      // הרכב תמיד במרכז; העולם והרשת זזים הפוך למיקום שלו
      carPos(phi, cp);
      world.position.set(-cp.x, -cp.y, -cp.z);
      grid.position.set(-mod(cp.x, SP), -cp.y, -mod(cp.z, SP));
      updateTrail(phi);
      // סבסוב: כיוון הרכב = כיוון הכביש ועוד הסטייה (היגוי־יתר / תת־היגוי)
      heading.rotation.y = headC(phi) + delta(phi);
      // שיפוע: הרכב נוטה עם העלייה (בציור מוגדל)
      hill.rotation.x = hillVis(phi);
      // גלגול ועלרוד של המרכב (מוגדלים פי 3)
      body.rotation.z = rollDeg(phi) * D2R * VIS;      // שלילי: הצד הימני יורד
      body.rotation.x = pitchDeg(phi) * D2R * VIS;     // שלילי: החזית יורדת
      // גלגלים: מסתובבים לפי המהירות. הגלגל ש־ESP בולם: אדום עם הילה
      spin += vel(phi) / 0.3 * dt * 0.25;
      const bw = escOS(phi) ? 1 : escUS(phi) ? 2 : -1;
      wheels.forEach((o, i) => { o.w.rotation.x = i === bw ? -spin * 0.6 : -spin; o.mat.color.copy(i === bw ? RED : TIRE); o.halo.visible = i === bw; });
      brakeMat.color.copy(axTrue(phi) < -1 || bw >= 0 ? BRAKE_ON : BRAKE_OFF);
      labelOS.visible = bw === 1; labelUS.visible = bw === 2;
      momentFlip.visible = bw >= 0;
      momentFlip.scale.x = bw === 2 ? -1 : 1;           // תת־היגוי: המומנט נגד כיוון השעון (שמאלה, פנימה)
      // הקשת של הסיבוב הפעיל מודגשת ומסתובבת
      const act = { x: p >= 2 && p <= 4, y: p === 1 || p === 5, z: p >= 2 && p <= 4 };
      for (const [k, A] of [['x', AX], ['y', AY], ['z', AZ]]) {
        A.arcMat.opacity = act[k] ? 0.95 : 0.25;
        const s = act[k] ? 1.25 : 1;
        A.arc.scale.set(s, s, s);
      }
      AZ.arc.rotation.y += dt * yawR(phi) * 2;
      introT += dt;
      updateCamera(p);
    }

    const wp = (obj, v, off = [0, 0, 0]) => { obj.localToWorld(tmp.set(...off)); return v.copy(tmp); };
    return {
      root,
      pose,
      setLayer(key, on) {
        if (key === 'axes') axes.visible = on;
        if (key === 'grid') grid.visible = on;
        if (key === 'path') pathG.visible = on;
      },
      callouts: [
        { n: 1, name: 'יחידת חיישנים: תאוצה וסבסוב', short: 'יחידת חיישנים', at: (v) => wp(sensor, v) },
        { n: 2, name: 'ציר X (אורך): גלגול, Roll', short: 'X: גלגול', at: (v) => wp(AX.g, v, [0, AX.len + 0.05, 0]) },
        { n: 3, name: 'ציר Y (רוחב): עלרוד, Pitch', short: 'Y: עלרוד', at: (v) => wp(AY.g, v, [0, AY.len + 0.05, 0]) },
        { n: 4, name: 'ציר Z (אנכי): סבסוב, Yaw', short: 'Z: סבסוב', at: (v) => wp(AZ.g, v, [0, AZ.len + 0.05, 0]) },
        { n: 5, name: 'חזית הרכב', at: (v) => wp(inner, v, [0, 0.11, -0.44]) },
      ],
      readouts: [
        { label: 'מצב', value: ({ phi }) => ['נסיעה ישרה', 'בלימה', 'פנייה שמאלה', 'היגוי־יתר', 'תת־היגוי', 'עלייה ועצירה'][phaseIdx(phi)] },
        { label: 'מהירות', value: ({ phi }) => `${kmh(vel(phi))} קמ"ש` },
        { label: 'סבסוב בפועל (Z)', value: ({ phi }) => `${fmt(dps(yawR(phi)))}°/s` },
        { label: 'סבסוב רצוי (מההגה)', value: ({ phi }) => { const d = dps(yawR(phi) - yawRef(phi)); return { text: `${fmt(dps(yawRef(phi)))}°/s`, cls: Math.abs(d) > 3 ? 'hot' : '' }; } },
        { label: 'תאוצה רוחבית (Y)', value: ({ phi }) => `${fmt(ay(phi) / G, 2)} g` },
        { label: 'תאוצה אורכית (X), חיישן', value: ({ phi }) => `${sgn(axSensor(phi) / G)} g` },
        { label: 'גלגול / עלרוד', value: ({ phi }) => `${fmt(rollDeg(phi))}° / ${fmt(pitchDeg(phi) + slope(phi) * R2D)}°` },
        { label: 'ESP', value: ({ phi }) => (escOn(phi) ? { text: escText(phi), cls: 'hot' } : 'מנטר') },
      ],
    };
  },
};

export { vel, yawR, yawRef, ay, axSensor };
