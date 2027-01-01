/* =========================================================================
   מנגנון: הגה חשמלי (EPS, Electric Power Steering) על עמוד ההגה, בתלת־ממד.
   מודל מקורי לאתר מוטיטק, כתוב במבנה של מנגנוני Inkworks (רישיון MIT).

   השרשרת: גלגל הגה → ציר עליון → מוט פיתול בתוך חיישן המומנט → גלגל תולעת (על הציר התחתון)
   ← תולעת ← מנוע חשמלי עם מחשב. הציר התחתון → מפרק → פיניון → מסרק → מוטות היגוי → גלגלים.
   המחשב מודד את מומנט הנהג (פיתול המוט) ואת מהירות הנסיעה, ומוסיף מומנט עזר:
       T_assist = K(v) · T_driver ,  T_driver + T_assist = T_needed
   K גדול בחניה וקטן במהירות גבוהה. במתח מצבר נמוך המחשב מקטין את העזרה.
   התרחיש (theta, 360° = 36 שניות):
     0–80     חניה, 3 קמ"ש: סיבוב גדול של ההגה, הרבה עזרה.
     80–160   עיר, 50 קמ"ש: פנייה ימינה, עזרה בינונית.
     160–230  כביש מהיר, 110 קמ"ש: מעבר נתיב, מעט עזרה, הגה יציב.
     230–290  החזרה למרכז: הנהג משחרר את ההגה, המנוע מחזיר ומרסן.
     290–360  שמירה על נתיב: המחשב (LKS) מבקש מומנט, והמנוע מסובב את ההגה בלי הנהג.
   צירים: עמוד ההגה נטוי אל הנהג, כלומר אל ‎+Z, ולכן קדימה = ‎−Z, ימין = ‎+X ושמאל = ‎−X. העמוד בצד שמאל, כמו ברכב בישראל.
   הערכים לדוגמה בלבד. תמסורת התולעת 16.5:1, קבוע המומנט של המנוע 0.04 N·m/A, יחס היגוי 15:1.
   ========================================================================= */
import { mod } from 'inkworks/kit.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const fmt = (x, d = 1) => x.toFixed(d).replace(/\.0+$/, '').replace(/^-0$/, '0');
const B = [0, 80, 160, 230, 290];
const WORM = 16.5, KT = 0.04, RATIO = 15;
let curV = 12.6;   // מתח המצבר (מהמחוון)

const phaseIdx = (phi) => (phi < 80 ? 0 : phi < 160 ? 1 : phi < 230 ? 2 : phi < 290 ? 3 : 4);
const bump = (a, b, c, d, x) => sm(a, b, x) * (1 - sm(c, d, x));
/** זווית גלגל ההגה במעלות (חיובי = שמאלה). */
function delta(phi) {
  if (phi < 80) return 420 * bump(5, 32, 50, 76, phi);
  if (phi < 160) return -90 * bump(88, 108, 128, 150, phi);
  if (phi < 230) return 14 * Math.sin(Math.PI * 2 * clamp((phi - 172) / 46)) * (phi > 172 && phi < 218 ? 1 : 0);
  if (phi < 290) return 180 * sm(232, 246, phi) * (1 - sm(252, 280, phi));
  return 7 * bump(298, 312, 318, 332, phi) - 4 * bump(334, 342, 348, 356, phi);
}
/** מהירות הנסיעה, קמ"ש. */
function speed(phi) {
  if (phi < 80) return 3 + 47 * sm(74, 86, phi);
  if (phi < 160) return 50 + 60 * sm(152, 168, phi);
  if (phi < 230) return 110 - 80 * sm(222, 236, phi);
  if (phi < 290) return 30 + 70 * sm(282, 296, phi);
  return 100;
}
const K = (v) => 0.6 + 8.4 * Math.exp(-v / 25);                 // הגבר העזרה לפי המהירות
const volt = () => clamp((curV - 9.5) / 1.5);                     // מתח נמוך: פחות עזרה
const EFFORT = [36, 14, 5, 12, 3];                                // מומנט נדרש (N·m) בזווית המרבית של כל שלב
const DMAX = [420, 90, 14, 180, 7];
const released = (phi) => phi >= 249 && phi < 290;
const lks = (phi) => phi >= 290;
/** מצב מלא: מומנט נדרש, מומנט הנהג, מומנט העזרה (בעמוד), זרם המנוע. */
function st(phi) {
  const p = phaseIdx(phi), d = delta(phi), v = speed(phi);
  const need = EFFORT[p] * (d / DMAX[p]);
  let drv, ast, k = K(v) * volt();
  if (released(phi)) {
    // הנהג שחרר: כוח ההחזרה של הגלגלים ומנוע ההגה מחזירים, והמנוע גם מרסן כדי שלא יעבור את המרכז
    const rate = (delta(phi + 0.5) - delta(phi - 0.5));
    drv = 0; ast = -0.015 * d - 0.6 * rate;
  } else if (lks(phi)) {
    drv = 0; ast = need;                                            // המחשב מבקש, המנוע מבצע
  } else {
    drv = need / (1 + k); ast = need - drv;
  }
  const amps = Math.abs(ast) / (WORM * KT) + 0.8;
  return { p, d, v, need, drv, ast, k, amps };
}

const C = { park: '#2f7de1', city: '#d98e04', hwy: '#16a34a', ret: '#7c3aed', lks: '#e5482f' };

export default {
  id: 'eps3d',
  meta: {
    pageTitle: 'הגה חשמלי (EPS) בתלת־ממד',
    fig: 'איור 13',
    caption: 'EPS על עמוד ההגה · תמסורת תולעת 16.5:1 · יחס היגוי 15:1 · הערכים לדוגמה · פיתול מוט הפיתול מוגדל פי 8',
    title: 'איך <em>מנוע חשמלי</em> עוזר לנהג לסובב את ההגה',
    lede: 'חיישן המומנט מודד כמה חזק הנהג מסובב (לפי פיתול של מוט דק). המחשב מוסיף מומנט במנוע החשמלי דרך תמסורת תולעת: הרבה עזרה בחניה, מעט עזרה במהירות. אותו מנוע גם מחזיר את ההגה למרכז ומבצע את בקשות שמירת הנתיב.',
    titleBlock: { title: 'EPS על עמוד ההגה', dwg: 'EPS-737913', scale: 'ללא קנה מידה' },
    alt: 'מודל תלת־ממדי של הגה חשמלי: גלגל הגה, עמוד הגה עם חיישן מומנט, תמסורת תולעת ומנוע חשמלי עם מחשב, ציר עם מפרק, פיניון, מסרק, מוטות היגוי ושני גלגלים. ההגה בצד שמאל של הרכב, וחץ ירוק מראה את כיוון הנסיעה. המבט מלפנים',
    layout: 'sheet',
  },
  strings: {
    prevAria: 'חזרה לשלב הקודם', nextAria: 'מעבר לשלב הבא', stepping: 'עובר שלב',
    prev: 'שלב קודם', next: 'שלב הבא',
    time: 'זמן',
    valueText: (phase, deg) => `${phase}, ${Math.round(st(deg).amps)} אמפר`,
    chartAria: 'גרף מומנט הנהג, מומנט העזרה ומהירות הנסיעה לאורך התרחיש. גררו כדי לזוז בזמן',
  },
  cycle: 360,
  start: 30,
  bounds: () => B,
  phases: [
    { name: 'חניה', nick: '3 קמ"ש', list: 'חניה', short: 'חניה', key: 'הרבה עזרה', color: C.park,
      text: 'הרכב כמעט עומד, והנהג מסובב את ההגה סיבוב גדול. הצמיגים נגררים על הכביש, וצריך מומנט גדול. מוט הפיתול מתפתל מעט, וחיישן המומנט מודד את הפיתול. המחשב רואה מומנט נהג ומהירות נמוכה, ונותן הגבר גדול: המנוע מסובב את התולעת מהר, והתולעת מסובבת את גלגל התולעת שעל העמוד. הנהג מרגיש הגה קל.' },
    { name: 'עיר', nick: '50 קמ"ש', list: 'עיר', short: 'עיר', key: 'עזרה בינונית', color: C.city,
      text: 'פנייה ימינה ב־50 קמ"ש. מהירות הנסיעה מגיעה למחשב ההגה מרשת ה־CAN (ממודול ה־ABS). ההגבר קטן יותר, ולכן הנהג נותן חלק גדול יותר מהמומנט. כך ההגה מרגיש "חי" ומדויק.' },
    { name: 'כביש מהיר', nick: '110 קמ"ש', list: 'מהיר', short: 'מהיר', key: 'מעט עזרה', color: C.hwy,
      text: 'מעבר נתיב ב־110 קמ"ש: זווית הגה קטנה, ומעט עזרה. הגה כבד יותר במהירות הוא בכוונה: הוא יציב, לא רגיש לתנועות קטנות של הידיים, והנהג מרגיש את הכביש. המנוע עובד רק כשיש מומנט, ולכן הוא כמעט לא צורך חשמל בנסיעה ישרה.' },
    { name: 'החזרה למרכז', nick: 'ידיים משוחררות', list: 'החזרה', short: 'החזרה', key: 'המנוע מחזיר ומרסן', color: C.ret,
      text: 'אחרי פנייה הנהג משחרר את ההגה. גאומטריית הגלגלים (קסטר) מחזירה את ההגה, והמחשב עוזר במנוע: מחזיר למרכז לפי חיישן זווית ההגה, ומרסן כדי שההגה לא יעבור את המרכז ויתנדנד. לכן אחרי החלפת עמוד או כיוון גלגלים צריך לכייל את נקודת האפס של חיישן הזווית.' },
    { name: 'שמירה על נתיב', nick: 'המחשב מסובב', list: 'LKS', short: 'LKS', key: 'בקשת מומנט מ־LKS', color: C.lks,
      text: 'מערכת שמירת הנתיב שולחת למחשב ההגה בקשה דרך ה־CAN, והמנוע מסובב את ההגה מעט, בלי הנהג. המומנט מוגבל לכמה N·m, כך שהנהג תמיד חזק ממנו. חיישן המומנט מזהה אם הידיים על ההגה: בלי ידיים לאורך זמן המערכת מתריעה ונכבית.' },
  ],
  instances: { count: 1, label: 'הגה', short: 'הגה', offset: [0] },
  driver: {
    inputLabel: 'מתח מצבר',
    inputHint: 'במתח נמוך (מצבר חלש, מגע רופף, הארקה גרועה) המחשב מקטין את העזרה כדי להגן על המערכת, וההגה מתכבד. נסו 10 V.',
    input: (12.6 - 9) / 5.5,
    start: 12.6,
    target: (x) => 9 + 5.5 * x,
    inputFormat: (x) => `${fmt(9 + 5.5 * x)} V`,
    inertia: 20,
    degPerSec: () => 10,
  },
  speeds: [4, 2, 1],
  speed: 1,
  gauge: { max: 80, red: 65, minor: 5, major: 20, tick: (v) => v, label: 'זרם המנוע', unit: 'A',
    value: (s) => st(mod(s.phi[0], 360)).amps, readout: (v) => Math.round(v) },
  chart: {
    label: 'מומנט ומהירות',
    aria: 'גרף מומנט הנהג, מומנט העזרה ומהירות הנסיעה לאורך התרחיש. גררו כדי לזוז בזמן',
    note: 'גררו על הגרף כדי לזוז בזמן. כחול: מומנט הנהג (עד 10 N·m). כתום: מומנט העזרה של המנוע, בעמוד ההגה (עד 40 N·m). אפור מקווקו: מהירות הנסיעה (עד 140 קמ"ש). שימו לב: מומנט הנהג כמעט קבוע, והעזרה משתנה.',
    lift: {
      range: [0, 1],
      tick: 60,
      tickLabel: (d) => `${Math.round(d / 10)}`,
      labelAt: 340,
      first: { label: 'זמן (שניות)' },
      marks: [{ at: 80, label: 'עיר' }, { at: 230, label: 'החזרה' }],
      curves: [
        { label: 'נהג', color: C.park, dash: [], f: (t) => 0.04 + 0.86 * clamp(Math.abs(st(Math.min(t, 359.9)).drv) / 10), labelAt: 125 },
        { label: 'עזרה', color: C.city, dash: [6, 4], f: (t) => 0.04 + 0.86 * clamp(Math.abs(st(Math.min(t, 359.9)).ast) / 40), labelAt: 30 },
        { label: 'מהירות', color: '#7b8494', dash: [3, 3], f: (t) => 0.04 + 0.86 * speed(Math.min(t, 359.9)) / 140, labelAt: 200 },
      ],
    },
  },
  layers: [{ key: 'wheels', label: 'גלגלים', on: true }, { key: 'flow', label: 'זרם למנוע', on: true }],
  view: { target: [0, 0.3, 0.1], dir: [0.85, 0.75, -1.0], radius: 1.8, radiusCompact: 2.2, radiusFigure: 1.5, minDist: 0.5, maxDist: 6,
    box: [[-0.85, -0.22, -0.35], [0.85, 1.05, 0.95]] },
  compactCallouts: [1, 3, 4, 8, 11],
  keyStates: [
    { at: 30, label: 'חניה' },
    { at: 115, label: 'עיר' },
    { at: 180, label: 'כביש מהיר' },
    { at: 262, label: 'החזרה למרכז' },
    { at: 312, label: 'שמירה על נתיב' },
  ],
  formula: ({ s }) => {
    const phi = mod(s.phi[0], 360), x = st(phi);
    const a = Math.abs(x.drv), b = Math.abs(x.ast);
    const lines = [
      `T<sub>assist</sub> = K · T<sub>driver</sub> = ${fmt(x.k)} × ${fmt(a)} = ${fmt(b)} N·m · I = ${fmt(b)} ÷ (16.5 × 0.04) ≈ ${Math.round(x.amps)} A`,
      `T<sub>assist</sub> = K · T<sub>driver</sub> = ${fmt(x.k)} × ${fmt(a)} = ${fmt(b)} N·m`,
      `T<sub>assist</sub> = K · T<sub>driver</sub> = ${fmt(x.k)} × ${fmt(a)} = ${fmt(b)} N·m`,
      released(phi) ? `T<sub>driver</sub> = 0 · T<sub>motor</sub> = ${fmt(x.ast)} N·m (החזרה וריסון)` : `T<sub>driver</sub> + T<sub>assist</sub> = ${fmt(a)} + ${fmt(b)} = ${fmt(a + b)} N·m`,
      `T<sub>driver</sub> = 0 · T<sub>LKS</sub> = ${fmt(b)} N·m (מוגבל)`,
    ];
    return { html: `<span dir="ltr" class="formula">${lines[x.p]}</span>` };
  },

  build(kit) {
    const { THREE, part, toon, M, xCyl, gearGeometry, springGeometry, stream, scene } = kit;
    const root = new THREE.Group();
    scene.add(root);
    const Y = new THREE.Vector3(0, 1, 0);

    /* ---------- מסרק ובית המסרק (ציר X) ---------- */
    const RACK_Y = 0, PIN_X = -0.18;   // שמאל הרכב: הגה בצד שמאל
    const rackG = new THREE.Group();
    root.add(rackG);
    rackG.add(part(new THREE.BoxGeometry(0.86, 0.026, 0.026), M.steel));
    for (let i = 0; i < 9; i++) {
      const t = part(new THREE.BoxGeometry(0.008, 0.008, 0.026), M.dark, { edges: false });
      t.position.set(PIN_X - 0.06 + i * 0.015, 0.016, 0);
      rackG.add(t);
    }
    const housing = new THREE.Mesh(xCyl(0.03, 0.62, 28, true), new THREE.MeshBasicMaterial({ color: '#9aa7b8', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
    housing.position.set(0.0, RACK_Y, 0);
    root.add(housing);
    for (const x of [-0.33, 0.33]) {
      const boot = part(xCyl(0.034, 0.06, 20), M.rubber, { edges: false });
      boot.position.set(x, RACK_Y, 0);
      root.add(boot);
    }

    /* ---------- גלגלים ומוטות היגוי ---------- */
    const wheels = new THREE.Group();
    root.add(wheels);
    const WX = 0.68, WZ = -0.14, ARM = 0.13;
    const sides = [-1, 1].map((sgn) => {
      const g = new THREE.Group();
      g.position.set(sgn * WX, 0, WZ);
      wheels.add(g);
      const tyre = part(xCyl(0.2, 0.1, 40), M.rubber, { edges: false });
      g.add(tyre);
      const rim = part(xCyl(0.12, 0.104, 32), toon('#cfd6e0'));
      g.add(rim);
      const arm = part(new THREE.BoxGeometry(0.02, 0.02, ARM), M.dark);
      arm.position.set(-sgn * 0.09, 0, ARM / 2);
      g.add(arm);
      const rod = part(new THREE.CylinderGeometry(0.009, 0.009, 1, 12), M.steel);
      wheels.add(rod);
      return { sgn, g, rod };
    });

    /* ---------- עמוד ההגה: ציר Y מקומי לאורך העמוד ---------- */
    const col = new THREE.Group();
    col.position.set(PIN_X, RACK_Y, 0);
    col.rotation.x = 0.75;
    root.add(col);
    // פיניון (משתלב במסרק) וציר תחתון עם מפרק
    const outG = new THREE.Group();            // מסתובב עם הציר התחתון (θ_out)
    col.add(outG);
    const pinion = part(gearGeometry(0.024, 10, 0.05, 0.006, 0.008).rotateZ(Math.PI / 2), toon('#f6b73c'), { edges: 40 });
    pinion.position.y = 0.035;
    outG.add(pinion);
    outG.add(part(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 16).translate(0, 0.27, 0), M.steel));
    const joint = part(new THREE.SphereGeometry(0.022, 16, 12), M.dark);
    joint.position.y = 0.2;
    outG.add(joint);
    // גלגל תולעת על הציר התחתון
    const WW_Y = 0.42, WW_R = 0.075;
    const wormWheel = part(gearGeometry(WW_R, 34, 0.032, 0.014, 0.01).rotateZ(Math.PI / 2), toon('#a9c7dc'), { edges: 40 });
    wormWheel.position.y = WW_Y;
    outG.add(wormWheel);
    const wwMark = part(new THREE.BoxGeometry(0.012, 0.036, 0.05), new THREE.MeshBasicMaterial({ color: '#e5482f' }), { edges: false });
    wwMark.position.set(0, WW_Y, 0.04);
    outG.add(wwMark);
    // סימן תחתון של מוט הפיתול (מסתובב עם הציר התחתון)
    const lowMark = part(new THREE.BoxGeometry(0.006, 0.012, 0.03), new THREE.MeshBasicMaterial({ color: '#161b26' }), { edges: false });
    lowMark.position.set(0, 0.475, 0.024);
    outG.add(lowMark);

    // תולעת ומנוע (ציר Z מקומי), משיקים לגלגל התולעת
    const WX0 = WW_R + 0.024;
    const wormG = new THREE.Group();
    wormG.position.set(WX0, WW_Y, 0);
    col.add(wormG);
    const wormSpin = new THREE.Group();
    wormG.add(wormSpin);
    wormSpin.add(part(new THREE.CylinderGeometry(0.014, 0.014, 0.13, 16).rotateX(Math.PI / 2), M.steel));
    const helix = part(springGeometry(0.018, 7, 0.006).translate(0, -0.5, 0).scale(1, 0.12, 1).rotateX(Math.PI / 2), toon('#f6b73c'), { edges: false });
    wormSpin.add(helix);
    const motorMat = toon('#3b4a63');
    const motor = part(new THREE.CylinderGeometry(0.045, 0.045, 0.15, 28).rotateX(Math.PI / 2), motorMat);
    motor.position.z = 0.15;
    wormG.add(motor);
    const capSpin = new THREE.Group();
    capSpin.position.z = 0.226;
    wormG.add(capSpin);
    const cap = part(new THREE.BoxGeometry(0.012, 0.06, 0.006), new THREE.MeshBasicMaterial({ color: '#e5482f' }), { edges: false });
    capSpin.add(cap);
    const ecu = part(new THREE.BoxGeometry(0.085, 0.04, 0.11), toon('#1f2937'));
    ecu.position.set(0, 0.066, 0.15);
    wormG.add(ecu);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.006, 0.014), new THREE.MeshBasicMaterial({ color: '#22c55e' }));
    led.position.set(0.02, 0.088, 0.18);
    wormG.add(led);

    // מוט פיתול בתוך חיישן המומנט
    const bar = part(new THREE.CylinderGeometry(0.007, 0.007, 0.1, 12).translate(0, 0.51, 0), toon('#e5482f'), { edges: false });
    col.add(bar);
    const sensor = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.07, 28, 1, true).translate(0, 0.51, 0),
      new THREE.MeshBasicMaterial({ color: '#2f7de1', transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }));
    col.add(sensor);
    for (const y of [0.475, 0.545]) {
      const ring = part(new THREE.TorusGeometry(0.042, 0.004, 8, 32).rotateX(Math.PI / 2), toon('#2f7de1'), { edges: false });
      ring.position.y = y;
      col.add(ring);
    }

    // ציר עליון, חיישן זווית וגלגל ההגה (θ_in)
    const inG = new THREE.Group();
    col.add(inG);
    inG.add(part(new THREE.CylinderGeometry(0.014, 0.014, 0.42, 16).translate(0, 0.77, 0), M.steel));
    const hiMark = part(new THREE.BoxGeometry(0.006, 0.012, 0.03), new THREE.MeshBasicMaterial({ color: '#161b26' }), { edges: false });
    hiMark.position.set(0, 0.545, 0.024);
    inG.add(hiMark);
    const sasRing = part(new THREE.CylinderGeometry(0.045, 0.045, 0.016, 28).translate(0, 0.9, 0), toon('#475569'));
    col.add(sasRing);
    const sasMark = part(new THREE.BoxGeometry(0.008, 0.02, 0.02), new THREE.MeshBasicMaterial({ color: '#f59e0b' }), { edges: false });
    sasMark.position.set(0, 0.9, 0.04);
    inG.add(sasMark);
    const rim = part(new THREE.TorusGeometry(0.17, 0.016, 12, 48).rotateX(Math.PI / 2), toon('#2a2f3a'));
    rim.position.y = 1.0;
    inG.add(rim);
    for (const a of [0, 2.2, -2.2]) {
      const sp = part(new THREE.BoxGeometry(0.16, 0.014, 0.024).translate(0.08, 0, 0), toon('#2a2f3a'));
      sp.position.y = 1.0; sp.rotation.y = a + Math.PI / 2;
      inG.add(sp);
    }
    inG.add(part(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 24).translate(0, 1.0, 0), toon('#2a2f3a')));
    const topMark = part(new THREE.BoxGeometry(0.03, 0.02, 0.03), new THREE.MeshBasicMaterial({ color: '#e5482f' }), { edges: false });
    topMark.position.set(0, 1.0, -0.17);
    inG.add(topMark);

    // חץ "קדימה" על הכביש
    const fwd = new THREE.Group();
    fwd.position.set(0.3, -0.2, -0.05);
    root.add(fwd);
    const fwdMat = toon('#16a34a');
    fwd.add(part(new THREE.BoxGeometry(0.05, 0.014, 0.26).translate(0, 0, -0.06), fwdMat));
    const head = new THREE.Shape([new THREE.Vector2(-0.06, 0), new THREE.Vector2(0.06, 0), new THREE.Vector2(0, 0.12)]);
    fwd.add(part(new THREE.ExtrudeGeometry(head, { depth: 0.014, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -0.007, -0.19), fwdMat));

    // זרם מהמחשב למנוע
    const flow = new THREE.Group();
    col.add(flow);
    const fs = stream([new THREE.Vector3(WX0 + 0.03, WW_Y + 0.07, 0.2), new THREE.Vector3(WX0 + 0.05, WW_Y + 0.03, 0.2), new THREE.Vector3(WX0 + 0.05, WW_Y, 0.1)], '#f59e0b', { count: 10, size: 6, parent: flow });

    const MOTOR_IDLE = new THREE.Color('#3b4a63'), MOTOR_HOT = new THREE.Color('#e5482f');
    const LED_OK = new THREE.Color('#22c55e'), LED_LOW = new THREE.Color('#f59e0b');
    const wp = new THREE.Vector3(), ap = new THREE.Vector3(), dir = new THREE.Vector3();
    let wormAng = 0;
    function pose(theta, dt, state) {
      if (state && Number.isFinite(state.rate)) curV = Math.round(state.rate * 10) / 10;
      const phi = mod(theta, 360), x = st(phi);
      const dIn = x.d * Math.PI / 180;
      const twist = (x.drv / 2) * Math.PI / 180 * 8;      // ~2 N·m למעלה, מוגדל פי 8
      const dOut = dIn - twist;
      inG.rotation.y = dIn;
      outG.rotation.y = dOut;
      // התולעת מסתובבת פי 16.5 מגלגל התולעת
      wormAng = -dOut * WORM;
      wormSpin.rotation.z = wormAng;
      capSpin.rotation.z = wormAng;
      // מסרק וגלגלים: זווית הגלגל = זווית ההגה ÷ 15
      const a = dIn / RATIO;
      const rx = ARM * Math.sin(a);
      rackG.position.set(rx, RACK_Y, 0);
      for (const s of sides) {
        s.g.rotation.y = a;
        ap.set(-s.sgn * 0.09, 0, ARM).applyAxisAngle(Y, a).add(s.g.position);
        wp.set(s.sgn * 0.43 + rx, RACK_Y, 0);
        dir.subVectors(ap, wp);
        const len = dir.length();
        s.rod.position.copy(wp).addScaledVector(dir, 0.5);
        s.rod.scale.set(1, len, 1);
        s.rod.quaternion.setFromUnitVectors(Y, dir.normalize());
      }
      // צבע המנוע לפי הזרם, ונורית המחשב לפי המתח
      motorMat.color.copy(MOTOR_IDLE).lerp(MOTOR_HOT, clamp(x.amps / 60));
      led.material.color.copy(volt() < 0.99 ? LED_LOW : LED_OK);
      const on = x.amps > 3;
      fs.advance(on ? dt * clamp(x.amps / 40, 0.2, 1.5) * (state && state.playing ? 1 : 0) : 0);
      fs.mat.opacity = on ? 0.95 : 0;
    }

    return {
      root,
      pose,
      setLayer(key, on) {
        if (key === 'wheels') wheels.visible = on;
        if (key === 'flow') flow.visible = on;
      },
      callouts: [
        { n: 1, name: 'גלגל ההגה', at: (v) => col.localToWorld(v.set(0, 1.0, 0.17)) },
        { n: 2, name: 'חיישן זווית הגה (SAS)', at: (v) => col.localToWorld(v.set(0, 0.9, 0.045)) },
        { n: 3, name: 'חיישן מומנט ומוט פיתול', at: (v) => col.localToWorld(v.set(-0.042, 0.51, 0)) },
        { n: 4, name: 'מנוע חשמלי', at: (v) => col.localToWorld(v.set(WX0 + 0.045, WW_Y, 0.15)) },
        { n: 5, name: 'תמסורת תולעת', at: (v) => col.localToWorld(v.set(-WW_R, WW_Y, 0)) },
        { n: 6, name: 'מחשב ההגה (ECU)', at: (v) => col.localToWorld(v.set(WX0, WW_Y + 0.086, 0.15)) },
        { n: 7, name: 'ציר ביניים ומפרק', at: (v) => col.localToWorld(v.set(0, 0.2, 0)) },
        { n: 8, name: 'פיניון ומסרק', at: (v) => v.set(PIN_X + 0.03, 0.02, 0.02) },
        { n: 9, name: 'מוט היגוי', at: (v) => v.copy(sides[0].rod.position) },
        { n: 10, name: 'גלגל שמאל', at: (v) => v.set(-WX - 0.05, 0.2, WZ) },
        { n: 11, name: 'קדימה: כיוון הנסיעה', at: (v) => v.set(0.3, -0.19, -0.28) },
      ],
      readouts: [
        { label: 'מצב', value: ({ phi }) => ['חניה', 'עיר', 'כביש מהיר', released(phi) ? 'החזרה למרכז, ידיים משוחררות' : 'החזרה למרכז', 'שמירה על נתיב'][phaseIdx(phi)] },
        { label: 'מהירות נסיעה (CAN)', value: ({ phi }) => `${Math.round(speed(phi))} קמ"ש` },
        { label: 'זווית ההגה (SAS)', value: ({ phi }) => `${Math.round(delta(phi))}° (גלגלים ${fmt(delta(phi) / RATIO)}°)` },
        { label: 'מומנט הנהג', value: ({ phi }) => `${fmt(Math.abs(st(phi).drv))} N·m` },
        { label: 'הגבר העזרה K', value: ({ phi }) => { const x = st(phi); return x.p >= 3 && (released(phi) || lks(phi)) ? '—' : fmt(x.k); } },
        { label: 'מומנט המנוע (בעמוד)', value: ({ phi }) => `${fmt(Math.abs(st(phi).ast))} N·m` },
        { label: 'זרם המנוע', value: ({ phi }) => `${Math.round(st(phi).amps)} A` },
        { label: 'מתח מצבר', value: () => (volt() < 0.99 ? { text: `${fmt(curV)} V: עזרה מוקטנת`, cls: 'hot' } : `${fmt(curV)} V`) },
      ],
    };
  },
};

export { st, delta, speed };
