/* =========================================================================
   מנגנון: מערכות סיוע לנהג, ACC ו־LKS, בתלת־ממד. מודל מקורי לאתר מוטיטק,
   כתוב במבנה של מנגנוני Inkworks (רישיון MIT).

   כביש עם שני נתיבים. הרכב שלנו בנתיב הימני, מהירות שנקבעה 100 קמ"ש. רכב איטי לפנים, 70 קמ"ש.
   מכ"ם בחזית (טווח 100 מ'), מצלמה בשמשה. ללא קנה מידה: הרכבים מוגדלים, המרחקים מכווצים.
   התרחיש (theta, 360° = 30 שניות, זמן אמיתי):
     0–60     שיוט: אין רכב קרוב, נשמרת המהירות שנקבעה. המכ"ם כבר רואה רכב רחוק.
     60–170   רכב איטי לפנים: ה־ACC מוריד מצערת ובולם, עד שנשמר מרווח הזמן שנבחר.
     170–220  הרכב שלפנים עובר לנתיב השמאלי: הדרך פנויה, ה־ACC מאיץ חזרה ל־100.
     220–300  סטייה בלי איתות: המצלמה מזהה שהרכב מתקרב לקו. התרעה (LDW) ותיקון בהגה (LKS).
     300–360  איתות ומעבר נתיב: הנהג מאותת, ה־LKS לא מתערב.
   הערכים לדוגמה בלבד.
   ========================================================================= */
import { mod } from 'inkworks/kit.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const V_SET = 100 / 3.6, V_LEAD = 70 / 3.6, RANGE = 100, D0 = 122;
const B = [0, 60, 170, 220, 300];
const ZS = 1 / 12;                 // יחידות ציור למטר (לאורך הכביש)
const LANE = 0.6, XR = 0.3, XL = -0.3, HALF_W = 0.18;
const fmt = (x, d = 1) => x.toFixed(d).replace(/\.0+$/, '');
let curGap = 2;

const phaseIdx = (phi) => (phi < 60 ? 0 : phi < 170 ? 1 : phi < 220 ? 2 : phi < 300 ? 3 : 4);
/** מיקום הצד של הרכב שלנו (מרכז הרכב, יחידות ציור). */
function egoX(phi) {
  let x = XR;
  if (phi >= 220 && phi < 300) x += 0.17 * sm(220, 250, phi) * (1 - sm(255, 285, phi));
  if (phi >= 300) x = XR + (XL - XR) * sm(310, 340, phi);
  return x;
}
const leadX = (phi) => XR + (XL - XR) * sm(170, 195, phi);
/** המרחק (מטרים) מהצד של הרכב לקו הקרוב בנתיב שלו. רוחב נתיב 3.5 מ' = 0.6 יחידות ציור. */
const lineDist = (phi) => { const x = egoX(phi), c = x > 0 ? XR : XL; const g = Math.min(c + LANE / 2 - (x + HALF_W), (x - HALF_W) - (c - LANE / 2)); return Math.max(0, g) * (3.5 / LANE); };
const ldw = (phi) => phi >= 238 && phi < 285;
const signal = (phi) => phi >= 300;

/* ---------- הדמיית ה־ACC: טבלה לכל חצי מעלה, מחושבת מחדש כשמשנים את מרווח הזמן ---------- */
let table = null, tableGap = -1;
function build(gap) {
  const N = 721, dt = 0.5 / 12;
  const v = new Float32Array(N), d = new Float32Array(N), a = new Float32Array(N), s = new Float32Array(N);
  let vv = V_SET, dd = D0, ss = 0;
  for (let i = 0; i < N; i++) {
    const phi = i * 0.5;
    const sameLane = Math.abs(leadX(phi) - egoX(phi)) < 0.3;
    const seen = sameLane && dd > 0 && dd < RANGE;
    let acc = 0.6 * (V_SET - vv);
    if (seen) {
      const aGap = 0.22 * (dd - gap * vv) + 0.9 * (V_LEAD - vv);
      acc = Math.min(acc, aGap);
    }
    acc = clamp(acc, -3.5, 1.5);
    v[i] = vv; d[i] = dd; a[i] = acc; s[i] = ss;
    vv = Math.max(0, vv + acc * dt);
    dd += (V_LEAD - vv) * dt;
    ss += vv * dt;
  }
  return { v, d, a, s };
}
function T() { if (!table || Math.abs(tableGap - curGap) > 0.02) { table = build(curGap); tableGap = curGap; } return table; }
const at = (arr, phi) => { const f = clamp(phi, 0, 359.99) * 2, i = Math.floor(f), k = f - i; return arr[i] * (1 - k) + arr[i + 1] * k; };
const vEgo = (phi) => at(T().v, phi), dist = (phi) => at(T().d, phi), accel = (phi) => at(T().a, phi), sEgo = (phi) => at(T().s, phi);
const inLane = (phi) => Math.abs(leadX(phi) - egoX(phi)) < 0.3;
const seen = (phi) => inLane(phi) && dist(phi) > 0 && dist(phi) < RANGE;
function action(phi) {
  const a = accel(phi);
  if (a < -0.8) return 'בולם';
  if (a < -0.1) return 'מוריד מצערת';
  if (a > 0.3) return 'מאיץ';
  return seen(phi) ? 'שומר מרווח' : 'שיוט';
}
const ttc = (phi) => { const vr = vEgo(phi) - V_LEAD; return seen(phi) && vr > 0.3 ? dist(phi) / vr : Infinity; };
const kmh = (ms) => Math.round(ms * 3.6);

const C = { cruise: '#2f7de1', follow: '#d98e04', free: '#16a34a', lks: '#e5482f', sig: '#7c3aed', radar: '#2f7de1', cam: '#16a34a', warn: '#f59e0b' };

const LABELS = [[1, 2, 5], [1, 3, 5, 6], [1, 3, 4], [2, 4], [2, 4, 7]];

export default {
  id: 'adas3d',
  meta: {
    pageTitle: 'מערכות סיוע לנהג: ACC ו־LKS בתלת־ממד',
    fig: 'איור 12',
    caption: 'מהירות שנקבעה 100 קמ"ש · רכב לפנים 70 קמ"ש · מכ"ם קדמי, טווח 100 מ\' · מצלמה בשמשה · ללא קנה מידה',
    title: 'איך הרכב <em>שומר מרחק</em> ו<em>נשאר בנתיב</em>',
    lede: 'בקרת שיוט מסתגלת (ACC) משתמשת במכ"ם כדי לשמור מהירות ומרווח זמן מהרכב שלפנים. שמירה על נתיב (LDW / LKS) משתמשת במצלמה כדי לזהות את הקווים, ומתקנת בעזרת ההגה החשמלי. עקבו אחרי המהירות, המרחק והמרחק מהקו.',
    titleBlock: { title: 'ACC ו־LKS', dwg: 'ADAS-737911', scale: 'ללא קנה מידה' },
    alt: 'מודל תלת־ממדי של כביש עם שני נתיבים: הרכב שלנו עם אלומת מכ"ם כחולה מהחזית ומצלמה בשמשה שרואה את קווי הנתיב, ורכב איטי לפנים',
    layout: 'sheet',
  },
  strings: {
    prevAria: 'חזרה לשלב הקודם', nextAria: 'מעבר לשלב הבא', stepping: 'עובר שלב',
    prev: 'שלב קודם', next: 'שלב הבא',
    time: 'זמן',
    valueText: (phase, deg) => `${phase}, ${kmh(vEgo(deg))} קמ"ש`,
    chartAria: 'גרף המהירות של שני הרכבים והמרחק ביניהם לאורך התרחיש. גררו כדי לזוז בזמן',
  },
  cycle: 360,
  start: 30,
  bounds: () => B,
  phases: [
    { name: 'שיוט', nick: '100 קמ"ש', list: 'שיוט', short: 'שיוט', key: 'נשמרת המהירות', color: C.cruise,
      text: 'הנהג הפעיל את ה־ACC וקבע 100 קמ"ש ומרווח זמן. אין רכב קרוב, וה־ACC מתנהג כמו בקרת שיוט רגילה: שולח למודול המנוע את מהירות היעד. המכ"ם (77 GHz, בגריל) כבר מזהה רכב רחוק ומודד את המרחק אליו ואת מהירות ההתקרבות.' },
    { name: 'רכב איטי לפנים', nick: '70 קמ"ש', list: 'מרווח', short: 'מרווח', key: 'מוריד מצערת ובולם', color: C.follow,
      text: 'הרכב שלפנים נוסע 70 קמ"ש, והמרחק מתקצר. ה־ACC מוריד קודם מצערת, ואם זה לא מספיק שולח פקודת בלימה למודול הבלמים (ABS/ESP), שמדליק גם את אורות הבלימה. בסוף הרכב נוסע במהירות של הרכב שלפנים, ובמרחק של מרווח הזמן שנבחר: d = v · t. שנו את מרווח הזמן במחוון.' },
    { name: 'הדרך פנויה', nick: 'חוזר ל־100', list: 'פנוי', short: 'פנוי', key: 'מאיץ', color: C.free,
      text: 'הרכב שלפנים עבר לנתיב השמאלי. המכ"ם כבר לא רואה רכב בנתיב שלנו, וה־ACC מאיץ בהדרגה חזרה למהירות שנקבעה. לחיצה על דוושת הבלם או על Cancel הייתה מנתקת את המערכת מיד.' },
    { name: 'סטייה מהנתיב', nick: 'בלי איתות', list: 'סטייה', short: 'סטייה', key: 'התרעה ותיקון', color: C.lks,
      text: 'הנהג מוסח, והרכב נסחף ימינה בלי איתות. המצלמה שבשמשה מזהה את סימוני הנתיב ומודדת את המרחק מהקו. כשהרכב מתקרב לקו, LDW מתריע בצליל או ברטט בהגה, ו־LKS מוסיף מומנט קל במנוע ההגה החשמלי (EPS) ומחזיר את הרכב למרכז הנתיב.' },
    { name: 'מעבר נתיב באיתות', nick: 'LKS לא מתערב', list: 'איתות', short: 'איתות', key: 'הנהג מתכוון', color: C.sig,
      text: 'עכשיו הנהג מאותת ועובר לנתיב השמאלי. חיישן האיתות אומר למערכת שהסטייה מכוונת, ולכן LKS לא מתערב. גם אחיזה חזקה בהגה (חיישן המומנט) מבטלת את התיקון. בסנוור, בערפל או כשהקווים שחוקים המצלמה לא רואה, והמערכת מושבתת ומודיעה לנהג.' },
  ],
  instances: { count: 1, label: 'רכב', short: 'רכב', offset: [0] },
  driver: {
    inputLabel: 'מרווח זמן',
    inputHint: 'הנהג בוחר מרווח זמן מהרכב שלפנים. ב־70 קמ"ש (19.4 m/s), 2 שניות = 39 מ\'.',
    input: (2 - 1) / 1.5,
    start: 2,
    target: (x) => 1 + 1.5 * x,
    inputFormat: (x) => `${fmt(1 + 1.5 * x)} s`,
    inertia: 30,
    degPerSec: () => 12,
  },
  speeds: [4, 2, 1],
  speed: 1,
  gauge: { max: 140, red: 120, minor: 5, major: 20, tick: (v) => v, label: 'קמ"ש מהירות', unit: 'km/h',
    value: (s) => vEgo(mod(s.phi[0], 360)) * 3.6, readout: (v) => Math.round(v) },
  chart: {
    label: 'מהירות ומרחק',
    aria: 'גרף המהירות של שני הרכבים והמרחק ביניהם לאורך התרחיש. גררו כדי לזוז בזמן',
    note: 'גררו על הגרף כדי לזוז בזמן. כחול: המהירות שלנו. אפור מקווקו: הרכב שלפנים (70 קמ"ש). כתום: המרחק אליו, עד 120 מ\'. כשהרכב שלפנים עובר נתיב אנחנו עוקפים אותו, והמרחק יורד לאפס ומתחת.',
    lift: {
      range: [0, 1],
      tick: 60,
      tickLabel: (d) => `${Math.round(d / 12)}`,
      labelAt: 330,
      first: { label: 'זמן (שניות)' },
      marks: [{ at: 60, label: 'מרווח' }, { at: 220, label: 'סטייה' }],
      curves: [
        { label: 'מהירות', color: C.cruise, dash: [], f: (t) => 0.04 + 0.86 * vEgo(Math.min(t, 359.9)) * 3.6 / 140, labelAt: 200 },
        { label: 'רכב לפנים', color: '#7b8494', dash: [3, 3], f: () => 0.04 + 0.86 * 70 / 140, labelAt: 290 },
        { label: 'מרחק', color: C.follow, dash: [6, 4], f: (t) => 0.04 + 0.86 * clamp(dist(Math.min(t, 359.9)) / 120), labelAt: 20 },
      ],
    },
  },
  layers: [{ key: 'radar', label: 'אלומת מכ"ם', on: true }, { key: 'cam', label: 'שדה מצלמה', on: true }],
  view: { target: [0, 0, -1.7], dir: [0.5, 1.0, 1.3], radius: 2.3, radiusCompact: 2.8, radiusFigure: 2.0, minDist: 1, maxDist: 14,
    box: [[-1, 0, -6], [1, 0.3, 1]] },
  // התוויות שמוצגות בטלפון: בכל שלב רק אלה שמדברים עליהן. לוח התוויות קורא את הרשימה בכל ציור
  get compactCallouts() { const s = globalThis.__sheet; return LABELS[s ? s.api.phaseOf(s.state.phi[s.state.focus]) : 0]; },
  keyStates: [
    { at: 30, label: 'שיוט' },
    { at: 150, label: 'שומר מרווח' },
    { at: 205, label: 'הדרך פנויה' },
    { at: 250, label: 'סטייה ותיקון' },
    { at: 330, label: 'מעבר נתיב באיתות' },
  ],
  formula: ({ s }) => {
    const phi = mod(s.phi[0], 360), p = phaseIdx(phi), v = vEgo(phi), d = dist(phi);
    const t = ttc(phi);
    const lines = [
      `v = v<sub>set</sub> = 100 km/h · d = ${Math.round(d)} m`,
      `d<sub>target</sub> = v · t = ${fmt(v)} × ${fmt(curGap)} = ${Math.round(v * curGap)} m · d = ${Math.round(d)} m${Number.isFinite(t) ? ` · TTC = d ÷ v<sub>rel</sub> = ${Math.round(d)} ÷ ${fmt(v - V_LEAD)} = ${fmt(t)} s` : ''}`,
      `v → v<sub>set</sub>: ${kmh(v)} → 100 km/h`,
      `מרחק מהקו: ${fmt(lineDist(phi), 2)} m${ldw(phi) ? ' · LDW + LKS' : ''}`,
      `איתות → LKS לא מתערב`,
    ];
    return { html: `<span dir="ltr" class="formula">${lines[p]}</span>` };
  },

  build(kit) {
    const { THREE, part, toon, M, scene } = kit;
    const root = new THREE.Group();
    scene.add(root);

    /* ---------- הכביש ---------- */
    const road = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#dfe3ea' }));
    road.position.set(0, 0, -3);
    root.add(road);
    const white = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const edgeMat = new THREE.MeshBasicMaterial({ color: '#4b5563' });
    for (const x of [-LANE, LANE]) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.004, 9), edgeMat);
      l.position.set(x, 0.002, -3);
      root.add(l);
    }
    // קו מקווקו באמצע: זז לפי הדרך שעברנו
    const DASH = 0.25, PERIOD = 0.5, NDASH = 20;
    const dashes = [];
    for (let i = 0; i < NDASH; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.004, DASH), edgeMat);
      root.add(m);
      dashes.push(m);
    }

    /* ---------- רכב ---------- */
    function car(color) {
      const g = new THREE.Group();
      g.add(part(new THREE.BoxGeometry(0.36, 0.1, 0.8), toon(color), { edges: 30 }).translateY(0.09));
      g.add(part(new THREE.BoxGeometry(0.32, 0.09, 0.4), toon(color), { edges: 30 }).translateY(0.18).translateZ(0.05));
      const glass = part(new THREE.BoxGeometry(0.3, 0.07, 0.01), M.glass, { edges: false, outline: false });
      glass.position.set(0, 0.185, -0.155);
      g.add(glass);
      for (const [x, z] of [[-0.18, -0.26], [0.18, -0.26], [-0.18, 0.26], [0.18, 0.26]]) {
        const w = part(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 16).rotateZ(Math.PI / 2), M.rubber, { edges: false });
        w.position.set(x, 0.06, z);
        g.add(w);
      }
      const brakeMat = new THREE.MeshBasicMaterial({ color: '#7f1d1d' });
      for (const x of [-0.13, 0.13]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.03, 0.01), brakeMat); b.position.set(x, 0.12, 0.401); g.add(b); }
      const sigMat = new THREE.MeshBasicMaterial({ color: '#9a6b1f' });
      for (const z of [-0.39, 0.39]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.025, 0.03), sigMat); s.position.set(-0.17, 0.12, z); g.add(s); }
      root.add(g);
      return { g, brakeMat, sigMat };
    }
    const ego = car('#2f7de1');
    const lead = car('#c3ccd8');

    // מכ"ם בגריל ומצלמה בשמשה
    const radarBox = part(new THREE.BoxGeometry(0.08, 0.05, 0.02), toon('#161b26'));
    radarBox.position.set(0, 0.09, -0.41);
    ego.g.add(radarBox);
    const camBox = part(new THREE.BoxGeometry(0.05, 0.03, 0.03), toon('#161b26'));
    camBox.position.set(0, 0.215, -0.13);
    ego.g.add(camBox);

    // אלומת מכ"ם: חרוט שקוף לאורך הטווח
    const radar = new THREE.Group();
    ego.g.add(radar);
    const RL = RANGE * ZS;
    const beamMat = new THREE.MeshBasicMaterial({ color: C.radar, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide });
    const beam = new THREE.Mesh(new THREE.ConeGeometry(0.32, RL, 32, 1, true).rotateX(Math.PI / 2).translate(0, 0, -RL / 2), beamMat);   // הקודקוד במכ"ם, והאלומה מתרחבת קדימה
    beam.position.set(0, 0.09, -0.42);
    radar.add(beam);
    // קו מדידה מהמכ"ם לרכב שלפנים
    const hitGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    const hit = new THREE.Line(hitGeo, new THREE.LineBasicMaterial({ color: '#e5482f' }));
    radar.add(hit);

    // שדה מצלמה: משולש שקוף על הכביש, וסימון של שני הקווים שהמצלמה מזהה
    const cam = new THREE.Group();
    root.add(cam);
    const camMat = new THREE.MeshBasicMaterial({ color: C.cam, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide });
    const fovGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    const fov = new THREE.Mesh(fovGeo, camMat);
    cam.add(fov);
    const seenMat = new THREE.MeshBasicMaterial({ color: C.cam });
    const seenL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.006, 1.6), seenMat);
    const seenR = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.006, 1.6), seenMat);
    cam.add(seenL, seenR);
    // סימן אזהרה מעל הרכב (LDW)
    const warn = part(new THREE.ConeGeometry(0.06, 0.1, 3), toon(C.warn));
    warn.position.set(0, 0.42, 0);
    ego.g.add(warn);

    const BRAKE_ON = new THREE.Color('#ef4444'), BRAKE_OFF = new THREE.Color('#7f1d1d');
    const SIG_ON = new THREE.Color('#fbbf24'), SIG_OFF = new THREE.Color('#9a6b1f');
    const CAM_OK = new THREE.Color(C.cam), CAM_WARN = new THREE.Color(C.warn);
    let wallT = 0;
    function pose(theta, dt, state) {
      if (state && Number.isFinite(state.rate)) curGap = Math.round(state.rate * 10) / 10;
      wallT += dt;
      const phi = mod(theta, 360);
      const ex = egoX(phi);
      ego.g.position.set(ex, 0, 0);
      // סיבוב קל של הרכב בזמן סטייה ומעבר נתיב
      const dx = (egoX(phi + 1) - egoX(phi - 1)) / 2;
      ego.g.rotation.y = -dx * 4;
      // הרכב שלפנים: מרחק לפי ההדמיה (מכווץ), נעלם מאחור
      const d = dist(phi);
      lead.g.position.set(leadX(phi), 0, -0.82 - d * ZS);
      lead.g.visible = d * ZS < 7.5 && d > -14;
      lead.g.rotation.y = -((leadX(phi + 1) - leadX(phi - 1)) / 2) * 4;
      // קווים מקווקווים זזים
      const off = mod(sEgo(phi) * ZS, PERIOD);
      dashes.forEach((m, i) => m.position.set(0, 0.003, 1 - i * PERIOD + off));
      // אורות בלימה ואיתות
      ego.brakeMat.color.copy(accel(phi) < -0.8 ? BRAKE_ON : BRAKE_OFF);
      const blink = signal(phi) && Math.floor(wallT * 2.5) % 2 === 0;
      ego.sigMat.color.copy(blink ? SIG_ON : SIG_OFF);
      lead.sigMat.color.copy(phi > 168 && phi < 196 && Math.floor(wallT * 2.5) % 2 === 0 ? SIG_ON : SIG_OFF);
      // מכ"ם
      const sn = seen(phi);
      beamMat.opacity = sn ? 0.16 : 0.08;
      hit.visible = sn;
      if (sn) {
        const a = hitGeo.attributes.position.array;
        a.set([0, 0.09, -0.42, (leadX(phi) - ex), 0.1, -0.82 - d * ZS + 0.4]);
        hitGeo.attributes.position.needsUpdate = true;
        hitGeo.computeBoundingSphere();
      }
      // מצלמה: שדה ראייה מהשמשה קדימה, והקווים שהיא רואה
      const cz = -0.13, far = -2.2;
      fovGeo.attributes.position.array.set([ex, 0.215, cz, ex - 0.45, 0.004, far, ex + 0.45, 0.004, far]);
      fovGeo.attributes.position.needsUpdate = true;
      fovGeo.computeBoundingSphere();
      const laneC = ex > 0 ? XR : XL;
      seenL.position.set(laneC - LANE / 2 - 0.0, 0.006, -1.2);
      seenR.position.set(laneC + LANE / 2, 0.006, -1.2);
      const w = ldw(phi);
      seenMat.color.copy(w ? CAM_WARN : CAM_OK);
      camMat.opacity = w ? 0.16 : 0.08;
      warn.visible = w && Math.floor(wallT * 3) % 2 === 0;
      warn.rotation.y += dt * 2;
    }

    return {
      root,
      pose,
      setLayer(key, on) {
        if (key === 'radar') radar.visible = on;
        if (key === 'cam') cam.visible = on;
      },
      callouts: [
        { n: 1, name: 'מכ"ם קדמי (77 GHz)', short: 'מכ"ם קדמי', at: (v) => v.set(ego.g.position.x, 0.09, -0.43) },
        { n: 2, name: 'מצלמה בשמשה', short: 'מצלמה', at: (v) => v.set(ego.g.position.x, 0.23, -0.13) },
        { n: 3, name: 'הרכב שלפנים', at: (v) => v.set(lead.g.position.x, 0.22, lead.g.position.z) },
        { n: 4, name: 'סימוני הנתיב שהמצלמה רואה', short: 'סימוני הנתיב', at: (v) => v.set(seenR.position.x, 0.01, -1.6) },
        { n: 5, name: 'אלומת המכ"ם', at: (v) => v.set(ego.g.position.x + 0.25, 0.1, -3.2) },
        { n: 6, name: 'אורות בלימה', at: (v) => v.set(ego.g.position.x + 0.13, 0.12, 0.4) },
        { n: 7, name: 'פנס איתות', at: (v) => v.set(ego.g.position.x - 0.17, 0.12, -0.39) },
      ],
      readouts: [
        { label: 'מצב', value: ({ phi }) => ['שיוט', 'רכב איטי לפנים', 'הדרך פנויה', 'סטייה מהנתיב', 'מעבר נתיב באיתות'][phaseIdx(phi)] },
        { label: 'מהירות', value: ({ phi }) => `${kmh(vEgo(phi))} קמ"ש` },
        { label: 'פעולת ACC', value: ({ phi }) => { const a = action(phi); return { text: a, cls: a === 'בולם' ? 'hot' : '' }; } },
        { label: 'מרחק לרכב בנתיב', value: ({ phi }) => (seen(phi) ? `${Math.round(dist(phi))} מ'` : 'אין רכב בטווח') },
        { label: 'מרווח זמן', value: ({ phi }) => (seen(phi) ? `${fmt(dist(phi) / vEgo(phi))} s (נבחר ${fmt(curGap)} s)` : `נבחר ${fmt(curGap)} s`) },
        { label: 'זמן עד התנגשות', value: ({ phi }) => { const t = ttc(phi); return Number.isFinite(t) ? `${fmt(t)} s` : '—'; } },
        { label: 'מרחק מהקו', value: ({ phi }) => `${fmt(lineDist(phi), 2)} מ'` },
        { label: 'LDW / LKS', value: ({ phi }) => (signal(phi) ? 'איתות: לא מתערב' : ldw(phi) ? { text: 'התרעה ותיקון בהגה', cls: 'hot' } : 'מוכן') },
      ],
    };
  },
};

export { vEgo, dist, accel, egoX };
