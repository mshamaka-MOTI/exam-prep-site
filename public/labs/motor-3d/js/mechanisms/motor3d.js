/* =========================================================================
   מנגנון: מנוע הנעה IPMSM (Interior Permanent Magnet Synchronous Motor, מנוע סינכרוני
   עם מגנטים קבועים פנימיים), כמו ברוב הרכבים החשמליים וההיברידיים. חתך.
   כתוב במבנה של מנגנוני Inkworks (רישיון MIT), לאתר מוטיטק.

   מבנה (מקובל במנועי הנעה):
     רוטור: 8 קטבים (4 זוגות קטבים, p = 4). בכל קוטב שני מגנטים בצורת V בתוך פחי הפלדה.
     סטטור: 48 חריצים, ליפוף מפולג תלת־פאזי (2 חריצים לקוטב לפאזה), 4 מוטות נחושת בכל חריץ (hairpin).
   המשתנה היחיד: theta = זווית חשמלית במעלות. מחזור אחד = 360° חשמליות = 90° סיבוב של הרוטור.
   הזרמים: iU = cos(θ−30°), iV = cos(θ−150°), iW = cos(θ−270°).
   השדה בכל שן של הסטטור מחושב מהזרמים בחריצים עצמם (סכום מצטבר של הזרמים = כוח מגנטו־מניע),
   ולכן דפוס 8 הקטבים בסטטור מסתובב בדיוק כמו במנוע אמיתי: 360° חשמליות = 90° מכניות.
   ========================================================================= */
import { D2R } from 'inkworks/kit.js';

const P = 4;                              // זוגות קטבים (8 קטבים)
const NS = 48;                            // חריצים בסטטור
const SHIFT = 30;                         // כך שכל שלב של 60° מתחיל ב־0°
const LOAD = 30;                          // זווית העומס (חשמלית): הרוטור מפגר אחרי שדה הסטטור
const PH = ['U', 'V', 'W'];
const PH_OFF = { U: 0, V: 120, W: 240 };
const current = (ph, theta) => Math.cos((theta - SHIFT - PH_OFF[ph]) * D2R);
// ליפוף מפולג עם "חגורות פאזה" של 60° חשמליות: 12 חריצים לכל זוג קטבים
const BELT = [['U', 1], ['U', 1], ['W', -1], ['W', -1], ['V', 1], ['V', 1], ['U', -1], ['U', -1], ['W', 1], ['W', 1], ['V', -1], ['V', -1]];
const PITCH = 360 / NS;
const SLOTS = Array.from({ length: NS }, (_, k) => ({ ph: BELT[k % 12][0], sign: BELT[k % 12][1], a: (k + 0.5) * PITCH }));
const freqOf = (x) => 10 + 390 * x;                // Hz מהמהפך
const rpmOf = (f) => (60 * f) / P;

/** כוח מגנטו־מניע בכל שן: סכום מצטבר של זרמי החריצים, פחות הממוצע. שן j נמצאת בין חריץ j−1 לחריץ j. */
function toothMMF(theta) {
  const F = new Array(NS); let acc = 0;
  for (let j = 0; j < NS; j++) { F[j] = acc; const s = SLOTS[j]; acc += s.sign * current(s.ph, theta); }
  const mean = F.reduce((a, b) => a + b, 0) / NS;
  return F.map((x) => x - mean);
}
/** הזווית החשמלית של שיא השדה (הרכיב הבסיסי), מהערכים בשיניים. */
function fieldPhase(theta) {
  const F = toothMMF(theta); let re = 0, im = 0;
  F.forEach((f, j) => { const a = P * j * PITCH * D2R; re += f * Math.cos(a); im += f * Math.sin(a); });
  return Math.atan2(im, re) / D2R;
}
const wrap180 = (d) => ((d % 360) + 540) % 360 - 180;
// השדה מסתובב באופן ליניארי עם θ: מוצאים פעם אחת את נקודת ההתחלה ואת הכיוון
const PHI0 = fieldPhase(0);
const DIR = Math.sign(wrap180(fieldPhase(10) - PHI0)) || 1;
const F_MAX = Math.max(...Array.from({ length: 13 }, (_, k) => Math.max(...toothMMF(k * 5).map(Math.abs))));
// שן עם F חיובי = קוטב N של הסטטור (אדום). קוטב N של הרוטור נמשך אל קוטב S של הסטטור (180° חשמליות
// מהשיא החיובי), ומפגר אחריו בזווית העומס. התוצאה בזווית מכנית.
const rotorMech = (theta) => (PHI0 + DIR * theta + 180 - DIR * LOAD) / P;

const C = { U: '#d97706', V: '#0d9488', W: '#7c3aed', N: '#dc2626', S: '#2563eb' };
const STEP_COL = [C.U, C.W, C.V, C.U, C.W, C.V];

// גאומטריה (יחידות סצנה)
const R_OUT = 1.12, R_SLOT = 0.93, R_BORE = 0.68, R_ROT = 0.655, R_SHAFT = 0.14, LEN = 0.9, SLOT_HW = 0.024;
// מגנט V: מהקצה הפנימי (רדיוס 0.47, ±0.02) אל הקצה החיצוני (רדיוס 0.585, ±0.17). פתח ה־V כ־105°,
// גשר דק במרכז הקוטב ומעבר פלדה רחב בין הקטבים (ציר q), כמו ברוטור IPM אמיתי
const V_IN = [0.47, 0.02], V_OUT = [0.585, 0.17];
const V_MID = [(V_IN[0] + V_OUT[0]) / 2, (V_IN[1] + V_OUT[1]) / 2];
const V_LEN = Math.hypot(V_OUT[0] - V_IN[0], V_OUT[1] - V_IN[1]);
const V_ANG = Math.atan2(V_OUT[1] - V_IN[1], V_OUT[0] - V_IN[0]);

const LABELS = [[5, 3, 8, 1], [7, 4, 11], [6, 3, 4, 10], [5, 1, 2, 12], [7, 10, 11, 9, 12], [6, 11, 2]];

export default {
  id: 'motor3d',
  meta: {
    pageTitle: 'המנוע החשמלי בתלת־ממד: שדה מגנטי מסתובב',
    fig: 'איור 02',
    caption: 'מנוע הנעה IPMSM · 8 קטבים · 48 חריצים · שלוש פאזות · חתך',
    title: 'איך <em>שלוש פאזות</em> מסובבות את הרוטור',
    lede: 'מנוע הנעה סינכרוני עם מגנטים קבועים פנימיים (IPMSM, Interior Permanent Magnet Synchronous Motor). המהפך מזרים לליפופי הסטטור זרם חילופין בשלוש פאזות. בשיני הסטטור נוצרים 8 קטבים מגנטיים שמסתובבים, והמגנטים ברוטור נגררים אחריהם.',
    titleBlock: { title: 'מנוע IPMSM, p = 4', dwg: 'EM-IPM-737919', scale: 'ללא קנה מידה' },
    alt: 'מודל תלת־ממדי של מנוע הנעה סינכרוני בחתך: סטטור עם 48 חריצים ומוטות נחושת בשלוש פאזות, רוטור עם 8 קטבים של מגנטים פנימיים בצורת V, ציר, מיסבים, ליפופי קצה ומהפך',
    layout: 'sheet',
  },
  strings: {
    prevAria: 'חזרה לשלב הקודם', nextAria: 'מעבר לשלב הבא', stepping: 'עובר שלב',
    time: 'מיקום במחזור (מעלות חשמליות)',
    chartAria: 'גרף הזרמים בשלוש הפאזות. גררו כדי לסובב את השדה',
  },
  cycle: 360,
  start: 20,
  phases: [
    { name: 'שלב 1: U חיובי', nick: 'פאזה U בשיא', list: 'U חיובי', short: 'U+', key: 'U+', color: STEP_COL[0],
      text: 'הזרם בפאזה U הכי חזק. בשיני הסטטור נוצרים 8 קטבים: 4 צפוניים (N, אדום) ו־4 דרומיים (S, כחול). כל זוג מגנטים צפוני ברוטור נמשך אל קוטב דרומי של הסטטור שנמצא קצת לפניו.' },
    { name: 'שלב 2: W שלילי', nick: 'השדה זז 15°', list: 'W שלילי', short: 'W−', key: 'W−', color: STEP_COL[1],
      text: 'הזרם ב־U יורד, והזרם ב־W הכי חזק בכיוון ההפוך. דפוס הקטבים בסטטור זז 60° חשמליות, שהן רק 15° מכניות (60 ÷ 4). אף חלק בסטטור לא זז: רק הזרמים בחריצים השתנו.' },
    { name: 'שלב 3: V חיובי', nick: 'השדה זז 30°', list: 'V חיובי', short: 'V+', key: 'V+', color: STEP_COL[2],
      text: 'עכשיו פאזה V בשיא. כל פאזה מגיעה לשיא 120° חשמליות אחרי הקודמת, ולכן השדה מסתובב בכיוון אחד בלבד. הרוטור מסתובב באותה מהירות בדיוק: זה מנוע סינכרוני.' },
    { name: 'שלב 4: U שלילי', nick: 'חצי מחזור', list: 'U שלילי', short: 'U−', key: 'U−', color: STEP_COL[3],
      text: 'הזרם ב־U בשיא, בכיוון ההפוך. כל קוטב בסטטור התחלף: איפה שהיה צפוני יש עכשיו דרומי. עבר חצי מחזור חשמלי, והרוטור הסתובב 45°, בדיוק קוטב אחד.' },
    { name: 'שלב 5: W חיובי', nick: 'השדה זז 60°', list: 'W חיובי', short: 'W+', key: 'W+', color: STEP_COL[4],
      text: 'פאזה W בשיא. הקטבים לא "קופצים": השדה מסתובב ברציפות, כי שלושת הזרמים הם גלי סינוס חלקים. המהפך יוצר אותם ממתח הסוללה במיתוג מהיר (PWM, Pulse Width Modulation, אפנון רוחב פולס).' },
    { name: 'שלב 6: V שלילי', nick: 'סוף המחזור', list: 'V שלילי', short: 'V−', key: 'V−', color: STEP_COL[5],
      text: 'פאזה V בשיא השלילי. אחרי מחזור חשמלי שלם (360°) הרוטור הסתובב רק 90°, כי יש לו 4 זוגות קטבים. לכן n = 60·f / p: סיבוב שלם של הרוטור דורש 4 מחזורים של הזרם.' },
  ],
  instances: { count: 1, label: 'מנוע', short: 'מנוע', offset: [0] },
  driver: {
    inputLabel: 'תדר מהמהפך',
    inputHint: 'המהפך שולט במהירות דרך התדר: n = 60·f / p. עם 4 זוגות קטבים, 100 הרץ הם 1,500 סל"ד.',
    input: 0.23,
    start: rpmOf(freqOf(0.23)),
    target: (x) => rpmOf(freqOf(x)),
    inputFormat: (x) => `${Math.round(freqOf(x))} Hz`,
    inertia: 2.2,
    degPerSec: (rpm) => (rpm / 60) * 360 * P,       // מעלות חשמליות בשנייה
  },
  speeds: [800, 200, 50],
  speed: 200,
  gauge: { max: 6000, red: 5500, minor: 250, major: 1000, tick: (v) => v / 1000, label: '×1000 סל"ד', unit: 'סל"ד',
    value: (s) => s.rate, readout: (v) => Math.round(v / 10) * 10 },
  chart: {
    label: 'זרם בשלוש הפאזות',
    aria: 'גרף הזרמים בשלוש הפאזות U, V ו־W. גררו כדי לסובב את השדה',
    note: 'גררו על הגרף כדי לסובב את השדה. הזרם בכל פאזה הוא גל סינוס, והפאזות מוזזות ב־120° חשמליות זו מזו. מחזור שלם של הגרף מסובב את הרוטור 90°.',
    lift: {
      range: [-1, 1],
      tick: 60,
      zeroLabel: '0',
      labelAt: 90,
      first: { label: 'זווית חשמלית' },
      curves: [
        { label: 'U', color: C.U, dash: [], f: (t) => current('U', t) },
        { label: 'V', color: C.V, dash: [7, 4], f: (t) => current('V', t) },
        { label: 'W', color: C.W, dash: [2, 3], f: (t) => current('W', t) },
      ],
    },
  },
  layers: [{ key: 'casing', label: 'בית המנוע', on: true }, { key: 'flow', label: 'זרם בכבלים', on: true }],
  view: { target: [-0.25, 0.1, 0], dir: [9, 2.6, -3.4], radius: 1.85, radiusCompact: 2.1, radiusFigure: 1.75, minDist: 3.5, maxDist: 20,
    box: [[-1.9, -1.3, -1.3], [0.7, 1.4, 1.3]] },
  // התוויות שמוצגות בטלפון: בכל שלב רק אלה שמדברים עליהן. לוח התוויות קורא את הרשימה בכל ציור
  get compactCallouts() { const s = globalThis.__sheet; return LABELS[s ? s.api.phaseOf(s.state.phi[s.state.focus]) : 0]; },
  keyStates: [
    { at: 30, label: 'U בשיא' },
    { at: 90, label: 'W הפוך בשיא' },
    { at: 150, label: 'V בשיא' },
    { at: 210, label: 'U הפוך בשיא' },
  ],
  formula: ({ s: state }) => {
    const f = freqOf(state.input);
    return { f: Math.round(f), n: Math.round(rpmOf(f)),
      html: `<span dir="ltr" class="formula">n = 60 · ${Math.round(f)} Hz ÷ ${P} = ${Math.round(rpmOf(f) / 10) * 10} <bdi>סל"ד</bdi></span>` };
  },

  build(kit, { state }) {
    const { THREE, part, ghost, toon, M, xCyl, markLine, stream, scene } = kit;
    const root = new THREE.Group();
    scene.add(root);
    // נקודה בזווית a (מעלות) ורדיוס r במישור החתך YZ
    const at = (a, r, x = 0) => new THREE.Vector3(x, r * Math.cos(a * D2R), r * Math.sin(a * D2R));
    // צורות דו־ממדיות: אחרי rotateY(90°) נקודה (xs, ys) עוברת ל־(y, z) = (ys, −xs)
    const P2 = (a, r) => new THREE.Vector2(-r * Math.sin(a * D2R), r * Math.cos(a * D2R));
    // נקודה ברדיוס r, מוזזת t בניצב לקו הרדיאלי של a (t חיובי = לכיוון זווית גדולה יותר)
    const P2off = (a, r, t) => { const v = P2(a, r); return new THREE.Vector2(v.x - t * Math.cos(a * D2R), v.y - t * Math.sin(a * D2R)); };
    const toYZ = (g, x0) => { g.rotateY(Math.PI / 2); g.translate(x0, 0, 0); return g; };
    const COPPER = new THREE.Color('#c98a54'), STEEL = new THREE.Color('#cfd6e0');
    const PCOL = { U: new THREE.Color(C.U), V: new THREE.Color(C.V), W: new THREE.Color(C.W) };
    const NCOL = new THREE.Color(C.N), SCOL = new THREE.Color(C.S);
    const dB = Math.asin(SLOT_HW / R_BORE) / D2R;   // חצי רוחב פתח החריץ בקדח, במעלות

    /* ---------- סטטור: פחי פלדה עם 48 חריצים ---------- */
    const stator = new THREE.Group();
    root.add(stator);
    const lam = new THREE.Shape();
    lam.absarc(0, 0, R_OUT, 0, Math.PI * 2, false);
    const holePts = [];
    for (let k = 0; k < NS; k++) {
      const a = SLOTS[k].a;
      holePts.push(P2(a - dB, R_BORE), P2off(a, R_SLOT, -SLOT_HW), P2off(a, R_SLOT, SLOT_HW), P2(a + dB, R_BORE));
      for (let q = 1; q < 3; q++) holePts.push(P2(a + dB + (PITCH - 2 * dB) * q / 3, R_BORE));
    }
    lam.holes.push(new THREE.Path(holePts));
    const lamGeo = toYZ(new THREE.ExtrudeGeometry(lam, { depth: LEN, bevelEnabled: false, curveSegments: 72 }), -LEN / 2);
    stator.add(part(lamGeo, M.steel, { edges: 40 }));

    // שכבה דקה על הפנים הקדמיות של כל שן: הצבע מראה את הקוטב (אדום N, כחול S)
    const teeth = [];
    for (let j = 0; j < NS; j++) {
      const aR = SLOTS[(j + NS - 1) % NS].a, aL = aR + PITCH;    // החריץ שלפני השן והחריץ שאחריה
      const pts = [P2(aR + dB, R_BORE)];
      for (let q = 1; q < 4; q++) pts.push(P2(aR + dB + (PITCH - 2 * dB) * q / 4, R_BORE));
      pts.push(P2(aL - dB, R_BORE), P2off(aL, R_SLOT, -SLOT_HW), P2off(aR, R_SLOT, SLOT_HW));
      const mat = new THREE.MeshBasicMaterial({ color: STEEL.clone() });
      stator.add(new THREE.Mesh(toYZ(new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 0.006, bevelEnabled: false }), LEN / 2 + 0.001), mat));
      teeth.push(mat);
    }

    // מוטות נחושת: 4 בכל חריץ (hairpin). בחזית הם חתוכים בגובה הפחים (לא בולטים ולא מסתירים את השיניים),
    // ומאחור נכנסים לליפופי הקצה. כל חריץ בגוון הפאזה שלו, חזק יותר כשהזרם חזק
    const slotMats = [];
    const BAR_T = (R_SLOT - R_BORE - 0.03) / 4;
    const bars = [0, 1, 2, 3].map((i) => new THREE.BoxGeometry(LEN + 0.063, BAR_T - 0.009, SLOT_HW * 1.6).translate(-0.03, R_BORE + 0.02 + BAR_T * (i + 0.5), 0));
    SLOTS.forEach((s) => {
      const g = new THREE.Group();
      g.rotation.x = s.a * D2R;
      const mat = toon('#c98a54');
      bars.forEach((b) => g.add(new THREE.Mesh(b, mat)));
      stator.add(g);
      slotMats.push(mat);
    });
    // ליפופי קצה בצד האחורי (בצד הקדמי המנוע חתוך, כדי לראות את החריצים)
    const endTurn = part(new THREE.TorusGeometry((R_BORE + R_SLOT) / 2, 0.1, 12, 96).rotateY(Math.PI / 2), toon('#c98a54'), { edges: false });
    endTurn.position.x = -LEN / 2 - 0.09;
    stator.add(endTurn);

    /* ---------- רוטור: פחי פלדה, 8 קטבים, שני מגנטים בצורת V בכל קוטב ---------- */
    const rotor = new THREE.Group();
    root.add(rotor);
    rotor.add(part(xCyl(R_ROT, LEN, 96), M.steel, { edges: 40 }));
    const MAG = new THREE.BoxGeometry(LEN + 0.014, V_LEN, 0.032);
    const POCKET = new THREE.BoxGeometry(LEN + 0.008, V_LEN + 0.03, 0.044);   // חלל האוויר סביב המגנט (מחסום שטף)
    const magN = toon(C.N), magS = toon(C.S), pocketMat = toon('#3a4252');
    for (let k = 0; k < 2 * P; k++) {
      const pole = new THREE.Group();
      pole.rotation.x = k * (180 / P) * D2R;
      rotor.add(pole);
      [1, -1].forEach((side) => {
        const pk = new THREE.Mesh(POCKET, pocketMat);
        const m = part(MAG, k % 2 ? magS : magN, { edges: 30 });
        for (const o of [pk, m]) { o.position.set(0, V_MID[0], side * V_MID[1]); o.rotation.x = side * V_ANG; pole.add(o); }
      });
    }
    const shaft = part(xCyl(R_SHAFT, 2.9, 32), M.steel);
    shaft.position.x = -0.5;
    rotor.add(shaft);
    // סימני סיבוב: פס אדום על פני הרוטור לאורך ציר q (מעבר הפלדה בין שני קטבים, בלי להסתיר מגנט), ופס על קצה הציר
    const mk = markLine(0.46, 0.17, { width: 0.08 }); mk.position.x = LEN / 2 + 0.002; mk.rotation.x = (90 / P) * D2R; rotor.add(mk);
    const mkShaft = markLine(0.11, 0.02, { width: 0.06 }); mkShaft.position.x = 0.952; rotor.add(mkShaft);
    [-0.74, 0.62].forEach((x) => { const b = part(xCyl(0.24, 0.12, 32), M.dark); b.position.x = x; root.add(b); });

    /* ---------- מהפך, קופסת חיבורים וכבלים ---------- */
    const inv = new THREE.Group();
    inv.position.set(-1.55, 0.95, 0);
    root.add(inv);
    inv.add(part(new THREE.BoxGeometry(0.5, 0.26, 0.9), toon('#9aa6b6'), { edges: 20 }));
    for (let k = -4; k <= 4; k++) { const f = part(new THREE.BoxGeometry(0.4, 0.05, 0.035), M.dark, { outline: false }); f.position.set(0, 0.155, k * 0.095); inv.add(f); }
    const tbox = part(new THREE.BoxGeometry(0.3, 0.12, 0.42), toon('#9aa6b6'));
    tbox.position.set(-0.32, R_OUT + 0.14, 0);
    root.add(tbox);
    const cables = {};
    const flow = new THREE.Group();
    root.add(flow);
    PH.forEach((ph, j) => {
      const z = (j - 1) * 0.13;
      const pts = [new THREE.Vector3(-1.3, 0.95, z), new THREE.Vector3(-1.0, 1.12, z), new THREE.Vector3(-0.7, 1.26, z), new THREE.Vector3(-0.47, R_OUT + 0.16, z)];
      root.add(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.03, 10), toon(C[ph]), { edges: false }));
      cables[ph] = stream(pts, new THREE.Color(C[ph]), { count: 12, size: 5, parent: flow });
      cables[ph].mat.opacity = 0.95;
    });

    /* ---------- בית המנוע (קווים נסתרים) ---------- */
    const casing = new THREE.Group();
    root.add(casing);
    const shell = ghost(xCyl(R_OUT + 0.08, LEN + 0.55, 64, true));
    shell.position.x = -0.1;
    casing.add(shell);

    /* ---------- pose ---------- */
    let lastTheta = state.theta;
    function pose(theta) {
      const step = Math.abs(theta - lastTheta) < 180 ? theta - lastTheta : 0;
      lastTheta = theta;
      rotor.rotation.x = rotorMech(theta) * D2R;
      const F = toothMMF(theta);
      for (let j = 0; j < NS; j++) {
        const f = F[j] / F_MAX;
        teeth[j].color.copy(STEEL).lerp(f > 0 ? NCOL : SCOL, Math.min(1, Math.abs(f) * 1.35) * 0.95);
      }
      SLOTS.forEach((sl, k) => {
        const i = current(sl.ph, theta);
        slotMats[k].color.copy(COPPER).lerp(PCOL[sl.ph], 0.25 + 0.6 * Math.min(1, Math.abs(i)));
      });
      for (const ph of PH) cables[ph].advance(step * current(ph, theta) * 0.004);
    }

    const pct = (i) => `${i >= 0 ? '+' : '−'}${Math.round(Math.abs(i) * 100)}%`;
    const curRead = (ph) => ({ phi }) => { const i = current(ph, phi); return { text: pct(i), cls: Math.abs(i) > 0.86 ? 'on' : '' }; };
    // חריץ חיובי של כל פאזה בצד הקרוב למצלמה, לתוויות
    const slotIdx = (ph, from) => SLOTS.findIndex((x) => x.ph === ph && x.sign > 0 && x.a > from);
    const kU = slotIdx('U', 180), kV = slotIdx('V', 180), kW = slotIdx('W', 180);
    const slotPt = (k, v) => v.copy(at(SLOTS[k].a, R_BORE + 0.13, LEN / 2 + 0.03));
    const magPt = (k, v) => {   // אמצע המגנט הימני של קוטב k, על הפנים הקדמיות של הרוטור
      const a = k * (180 / P) * D2R;
      return rotor.localToWorld(v.set(LEN / 2 + 0.008, V_MID[0] * Math.cos(a) - V_MID[1] * Math.sin(a), V_MID[0] * Math.sin(a) + V_MID[1] * Math.cos(a)));
    };
    return {
      root,
      pose,
      setLayer(key, on) {
        if (key === 'casing') casing.visible = on;
        if (key === 'flow') flow.visible = on;
      },
      callouts: [
        { n: 1, name: 'סטטור (פחי פלדה)', short: 'סטטור', at: (v) => v.copy(at(300, (R_SLOT + R_OUT) / 2, LEN / 2)) },
        { n: 2, name: 'רוטור (פחי פלדה)', short: 'רוטור', at: (v) => rotor.localToWorld(v.set(LEN / 2, 0.26, 0.0)) },
        { n: 3, name: 'זוג מגנטים בצורת V: קוטב N', short: 'מגנטים: N', at: (v) => magPt(0, v) },
        { n: 4, name: 'זוג מגנטים בצורת V: קוטב S', short: 'מגנטים: S', at: (v) => magPt(1, v) },
        { n: 5, name: 'מוטות נחושת, פאזה U', short: 'פאזה U', at: (v) => slotPt(kU, v) },
        { n: 6, name: 'מוטות נחושת, פאזה V', short: 'פאזה V', at: (v) => slotPt(kV, v) },
        { n: 7, name: 'מוטות נחושת, פאזה W', short: 'פאזה W', at: (v) => slotPt(kW, v) },
        { n: 8, name: 'שן בסטטור: אדום = N, כחול = S', short: 'שן: N או S', at: (v) => v.copy(at(SLOTS[40].a + PITCH / 2, R_BORE + 0.04, LEN / 2 + 0.008)) },
        { n: 9, name: 'ציר המנוע', at: (v) => v.set(0.9, 0, 0) },
        { n: 10, name: 'מהפך (Inverter)', short: 'מהפך', at: (v) => inv.localToWorld(v.set(0, 0.13, -0.45)) },
        { n: 11, name: 'כבלי מתח גבוה U, V, W', short: 'כבלים U, V, W', at: (v) => v.set(-0.85, 1.2, 0.13) },
        { n: 12, name: 'מיסב', at: (v) => v.set(0.62, -0.24, 0) },
      ],
      readouts: [
        { label: 'זווית חשמלית', value: ({ phi }) => `${Math.round(phi)}° / 360°` },
        { label: 'סיבוב הרוטור', value: ({ phi }) => `${Math.round(phi / P)}° מכניות (÷ 4)` },
        { label: 'זרם בפאזה U', value: curRead('U') },
        { label: 'זרם בפאזה V', value: curRead('V') },
        { label: 'זרם בפאזה W', value: curRead('W') },
        { label: 'קטבים', value: () => '8 קטבים, p = 4 זוגות' },
        { label: 'תדר ומהירות', value: ({ s }) => `${Math.round(freqOf(s.input))} Hz · ${Math.round(s.rate / 10) * 10} סל"ד` },
      ],
    };
  },
};

export { current, toothMMF, rotorMech, freqOf, rpmOf, P, NS, DIR, LOAD };
