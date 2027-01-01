/* =========================================================================
   מנגנון: מצמד יבש (Dry clutch) עם קפיץ צלחת, בתלת־ממד, לאורך זינוק אחד של 10 שניות.
   כתוב במבנה של מנגנוני Inkworks (רישיון MIT), לאתר מוטיטק. מודל מקורי.

   התרחיש (המשתנה היחיד theta = זמן, 36° = שנייה אחת):
     0–100   מנותק: הדוושה לחוצה, הנהג משלב הילוך ראשון (בשנייה 1.25). הרכב עומד.
     100–195 החלקה: הדוושה עולה דרך נקודת המגע, הדסקה מחליקה ומאיצה את גל המבוא.
     195–300 מחובר: הדוושה למעלה, הקפיץ לוחץ במלוא הכוח, המנוע והתיבה באותה מהירות.
     300–360 לחיצה: הנהג לוחץ שוב על הדוושה ועוצר.
   המודל פשוט ומואץ: כוחות, מומנטים וסל"ד לדוגמה בלבד.
   ========================================================================= */
import { D2R, mod } from 'inkworks/kit.js';

const B1 = 100, B2 = 195, B3 = 300, DEG_PER_S = 36, T_GEAR = 45;
const F0 = 5000, MU = 0.3, RM = 0.1, Z = 2, TE = 200;   // N, מקדם חיכוך, m, משטחי חיכוך, N·m
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// תקלה: 'ok' תקין, 'judder' רעידה (שמן על הרפידות), 'drag' גרירה (אוויר במערכת ההידראולית)
let fault = 'ok';
let wear = 0.2;

/** כוח קפיץ הצלחת לפי שחיקת הרפידות: כמעט קבוע, ויורד רק כשהרפידות כמעט גמורות */
const springF = (w) => F0 * (w <= 0.6 ? 1 - 0.02 * w : 0.988 - 1.1 * (w - 0.6));
/** מהלך הדוושה (0 = למעלה, 1 = לחוצה עד הסוף) לאורך התרחיש */
function pedalAt(t) {
  if (t < 60) return 1;
  if (t < B1) return 1 - 0.55 * sm(60, B1, t);
  if (t < 190) return 0.45 - 0.33 * ((t - B1) / (190 - B1));
  if (t < 205) return 0.12 * (1 - sm(190, 205, t));
  if (t < B3) return 0;
  return sm(B3, 330, t);
}

function stateAt(t, f = fault, w = wear) {
  t = mod(t, 360);
  const p = pedalAt(t);
  const pe = f === 'drag' ? 0.42 * p : p;                 // אוויר במערכת: המסב זז פחות
  const fr = 1 - sm(0.12, 0.5, pe);                       // חלק הכוח שנשאר על הדסקה (מרווח חופשי עד 0.12)
  const F = springF(w) * fr;
  const mu = f === 'judder' ? 0.22 : MU;
  const cap = mu * F * RM * Z;                            // M = μ · F · r · z
  const capFull = mu * springF(w) * RM * Z;
  let ne, ni, grind = false, judder = 0;
  const flare = capFull < TE ? Math.min(1300, (TE - capFull) / TE * 3000) : 0;
  if (t < B1) {
    ne = 850;
    const dragN = f === 'drag' ? 380 : 0;
    ni = t < T_GEAR ? dragN : 0;
    grind = f === 'drag' && t >= T_GEAR && t < T_GEAR + 10;
  } else if (t < B2) {
    const u = (t - B1) / (B2 - B1);
    ne = 850 + 550 * sm(0, 0.4, u);
    ni = ne * Math.pow(u, 1.3) * (flare ? 0.8 : 1);
    if (f === 'judder') { judder = Math.sin((t - B1) * 2 * Math.PI / 5) * (1 - u); ni = Math.max(0, ni + 160 * judder); }
  } else if (t < B3) {
    const u = (t - B2) / (B3 - B2);
    ni = (flare ? 1120 : 1400) + (flare ? 500 : 1200) * u;
    ne = ni + flare * sm(0, 0.25, u);
  } else {
    const u = (t - B3) / (360 - B3);
    const n0 = flare ? 1620 : 2600;
    ne = 850 + (n0 + flare - 850) * (1 - sm(0, 0.6, u));
    ni = n0 * Math.pow(1 - u, 2);
    if (f === 'drag') ni = Math.max(ni, 380 * sm(0.3, 0.7, u) + ni * (1 - sm(0.3, 0.7, u)));
  }
  const slip = Math.max(0, ne - ni);
  const state = p > 0.5 ? (f === 'drag' ? 'drag' : 'off') : slip > 30 ? 'slip' : 'on';
  return { t, p, pe, F, cap, capFull, mu, ne, ni, slip, state, grind, judder, flare,
    torque: Math.min(cap, t >= B1 && t < B3 + 10 ? TE : 0) };
}

const C = { off: '#7b8494', slip: '#d98e04', on: '#2f7de1', press: '#e5482f',
  pedal: '#7b8494', force: '#0d9488', ne: '#e5482f', ni: '#2f7de1', fluid: '#a16207' };

const actBtns = () => [0, 1, 2].map((k) => document.getElementById(`act${k}`)).filter(Boolean);
function setFault(f, k) {
  fault = f;
  actBtns().forEach((b, j) => { b.classList.toggle('on', j === k); b.setAttribute('aria-pressed', String(j === k)); });
}
setTimeout(() => setFault(fault, ['ok', 'judder', 'drag'].indexOf(fault)), 0);

const symptom = (st) => {
  if (st.grind) return { text: 'חריקה בשילוב ההילוך: הדסקה עדיין מסתובבת', cls: 'hot' };
  if (st.flare && st.t >= B2 && st.t < B3) return { text: 'מצמד מחליק: הסל"ד עולה, המהירות לא', cls: 'hot' };
  if (fault === 'judder' && st.t >= B1 && st.t < B2) return { text: 'רעידות בזינוק (Judder)', cls: 'hot' };
  if (fault === 'drag' && st.p > 0.5) return { text: 'גרירה: גל המבוא לא עוצר', cls: 'hot' };
  return 'אין';
};

const LABELS = [[9, 8, 7, 6, 5], [1, 2, 11, 10], [1, 2, 3, 4], [5, 4, 6, 12]];

export default {
  id: 'clutch3d',
  meta: {
    pageTitle: 'מצמד יבש בתלת־ממד',
    fig: 'איור 09',
    caption: 'מצמד חיכוך יבש עם קפיץ צלחת ומערכת התרה הידראולית · המכסה בקווים נסתרים · זינוק אחד',
    title: 'איך <em>קפיץ צלחת</em> מחבר ומנתק',
    lede: 'קפיץ הצלחת לוחץ את לוחית הלחץ, והיא לוחצת את דיסקת המצמד אל גלגל התנופה. החיכוך מעביר את המומנט מהמנוע לגל המבוא של התיבה. כשלוחצים על הדוושה, מסב השחרור דוחף את אצבעות הקפיץ, ולוחית הלחץ מתרחקת מהדסקה.',
    titleBlock: { title: 'מצמד יבש', dwg: 'CL-97006', scale: 'ללא קנה מידה' },
    alt: 'מודל תלת־ממדי של מצמד יבש: גלגל תנופה עם גלגל שיניים, דיסקת מצמד עם רפידות וקפיצי פיתול, לוחית לחץ, קפיץ צלחת עם אצבעות, מסב שחרור, מזלג התרה, צילינדר עבד, צינור הידראולי, משאבה מפעילה ודוושה',
    layout: 'sheet',
  },
  strings: {
    prevAria: 'חזרה לשלב הקודם', nextAria: 'מעבר לשלב הבא', stepping: 'עובר שלב',
    prev: 'שלב קודם', next: 'שלב הבא',
    time: 'זמן',
    valueText: (phase, deg) => `${phase}, ${(deg / DEG_PER_S).toFixed(1)} שניות`,
    chartAria: 'גרף מהלך הדוושה, כוח ההצמדה, סל"ד המנוע וסל"ד גל המבוא לאורך זינוק אחד. גררו כדי לזוז בזמן',
  },
  cycle: 360,
  start: 20,
  bounds: () => [0, B1, B2, B3],
  phases: [
    { name: 'מנותק', nick: 'הדוושה לחוצה', list: 'מנותק', short: 'מנותק', key: 'אין מגע', color: C.off,
      text: 'הדוושה לחוצה עד הסוף. השמן מהמשאבה המפעילה (צילינדר אדון) דוחף את הבוכנה בצילינדר העבד, והוא מזיז את מזלג ההתרה. המזלג דוחף את מסב השחרור אל קצות האצבעות של קפיץ הצלחת. הקפיץ מתהפך סביב נקודת המשען במכסה, ומושך את לוחית הלחץ אחורה. הדסקה חופשית: המנוע מסתובב, וגל המבוא של התיבה עומד. עכשיו אפשר לשלב הילוך בלי חריקה.' },
    { name: 'החלקה', nick: 'נקודת המגע', list: 'החלקה', short: 'החלקה', key: 'הדסקה מאיצה', color: C.slip,
      text: 'הנהג מרים לאט את הדוושה. אחרי המרווח החופשי, לוחית הלחץ מתחילה ללחוץ את הדסקה: זו נקודת המגע (Bite point). הכוח עולה בהדרגה, והדסקה מחליקה בין גלגל התנופה ללוחית הלחץ. החיכוך מאיץ את גל המבוא ואת הרכב. ההחלקה הזו רצויה, אבל היא מחממת ושוחקת את הרפידות. קפיצי הפיתול בדסקה מרככים את הזעזוע.' },
    { name: 'מחובר', nick: 'מלוא הכוח', list: 'מחובר', short: 'מחובר', key: 'אותה מהירות', color: C.on,
      text: 'הדוושה למעלה. קפיץ הצלחת לוחץ במלוא הכוח, והמנוע וגל המבוא מסתובבים באותה מהירות. המומנט שהמצמד יכול להעביר: M = μ · F · r · z. כל עוד הוא גדול ממומנט המנוע, אין החלקה. כשהרפידות כמעט גמורות, הכוח יורד: המנוע מאיץ אבל הרכב לא (מצמד מחליק). בשחיקה רגילה קפיץ צלחת כמעט לא מאבד כוח, בניגוד לקפיצים סליליים.' },
    { name: 'לחיצה', nick: 'ניתוק לעצירה', list: 'לחיצה', short: 'לחיצה', key: 'המסב דוחף', color: C.press,
      text: 'הנהג לוחץ על הדוושה כדי לעצור. המסב דוחף את האצבעות, לוחית הלחץ מתרחקת, והמנוע חוזר לסרק. גל המבוא ממשיך להסתובב עם הרכב ונעצר בעצירה. בגרירה (Drag), כשיש אוויר במערכת ההידראולית או מרווח חופשי גדול מדי, המסב לא זז מספיק: הדסקה נשארת לחוצה קצת, וגל המבוא לא עוצר.' },
  ],
  instances: { count: 1, label: 'מצמד', short: 'מצמד', offset: [0] },
  driver: {
    inputLabel: 'שחיקת הרפידות',
    inputHint: 'הזיזו ועקבו אחרי כוח ההצמדה: עד כ־60% שחיקה הוא כמעט לא משתנה, ומעבר לזה הוא צונח. מעל כ־90% המצמד מחליק. בחרו גם תקלה בכפתורים.',
    input: 0.2,
    start: 0.2,
    target: (x) => x,
    inputFormat: (x) => `${Math.round(x * 100)}%`,
    inertia: 4,
    degPerSec: () => DEG_PER_S,
  },
  actions: [
    { label: 'מצמד תקין', run: () => setFault('ok', 0) },
    { label: 'תקלה: רעידה בזינוק (שמן על הרפידות)', run: () => setFault('judder', 1) },
    { label: 'תקלה: גרירה (אוויר במערכת)', run: () => setFault('drag', 2) },
  ],
  speeds: [4, 2, 1],
  speed: 1,
  gauge: { max: 400, red: null, minor: 20, major: 100, label: 'N·m יכולת המצמד', unit: 'N·m',
    value: (s) => stateAt(s.phi[0]).cap, readout: (v) => Math.round(v) },
  chart: {
    label: 'דוושה, כוח הצמדה וסל"ד',
    aria: 'גרף מהלך הדוושה, כוח ההצמדה, סל"ד המנוע וסל"ד גל המבוא לאורך זינוק אחד. גררו כדי לזוז בזמן',
    note: 'גררו על הגרף כדי לזוז בזמן. האפור המקווקו הוא מהלך הדוושה, והירוק הוא כוח ההצמדה: כשהדוושה לחוצה אין כוח. האדום הוא סל"ד המנוע והכחול סל"ד גל המבוא. בתחום המוצלל הם נפגשים: זו ההחלקה בזינוק. בשחיקה של 95% הם לא נפגשים גם כשהדוושה למעלה.',
    lift: {
      range: [0, 1],
      tick: 36,
      tickLabel: (d) => `${Math.round(d / DEG_PER_S)}`,
      labelAt: 330,
      first: { label: 'זמן (שניות)' },
      shade: { color: C.slip, label: 'החלקה', spans: [[B1, B2]] },
      marks: [{ at: T_GEAR, label: 'הילוך' }, { at: B1, label: 'מגע' }, { at: B3, label: 'לחיצה' }],
      curves: [
        { label: 'דוושה', color: C.pedal, dash: [6, 4], f: (t) => 0.04 + 0.85 * pedalAt(Math.min(t, 359.9)), labelAt: 25 },
        { label: 'כוח', color: C.force, dash: [], f: (t) => 0.04 + 0.85 * stateAt(Math.min(t, 359.9)).F / F0, labelAt: 250 },
        { label: 'מנוע', color: C.ne, dash: [2, 3], f: (t) => 0.04 + 0.85 * stateAt(Math.min(t, 359.9)).ne / 3000, labelAt: 285 },
        { label: 'גל המבוא', color: C.ni, dash: [], f: (t) => 0.04 + 0.85 * stateAt(Math.min(t, 359.9)).ni / 3000, labelAt: 170 },
      ],
    },
  },
  layers: [{ key: 'casing', label: 'מכסה המצמד', on: true }, { key: 'flow', label: 'הפעלה הידראולית', on: true }],
  view: { target: [0.1, -0.35, 0.35], dir: [-2.6, 1.3, 4.2], radius: 1.1, radiusCompact: 1.45, radiusFigure: 1.0, minDist: 3, maxDist: 20,
    box: [[-1, -1.5, -1], [1, 1, 1.2]] },
  // התוויות שמוצגות בטלפון: בכל שלב רק אלה שמדברים עליהן. לוח התוויות קורא את הרשימה בכל ציור
  get compactCallouts() { const s = globalThis.__sheet; return LABELS[s ? s.api.phaseOf(s.state.phi[s.state.focus]) : 0]; },
  keyStates: [
    { at: 20, label: 'מנותק' },
    { at: 150, label: 'החלקה' },
    { at: 250, label: 'מחובר' },
    { at: 345, label: 'לחיצה' },
  ],
  formula: ({ s }) => {
    const st = stateAt(s.phi[0]);
    const cmp = st.cap >= TE ? '≥' : '<';
    return { html: `<span dir="ltr" class="formula">M = μ · F · r<sub>m</sub> · z = ${st.mu.toFixed(2)} × ${Math.round(st.F)} N × ${RM} m × ${Z} = ${Math.round(st.cap)} N·m ${cmp} ${TE} N·m <bdi>(מנוע)</bdi></span>` };
  },

  build(kit) {
    const { THREE, part, ghost, toon, M, xCyl, stream, scene, markLine, axialMark, gearGeometry, springGeometry } = kit;
    const root = new THREE.Group();
    scene.add(root);
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const atX = (o, x) => { o.position.x = x; return o; };
    const ann = (r0, r1, d) => { const s = new THREE.Shape(); s.absarc(0, 0, r1, 0, Math.PI * 2, false); const hl = new THREE.Path(); hl.absarc(0, 0, r0, 0, Math.PI * 2, true); s.holes.push(hl); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 48 }); g.rotateY(Math.PI / 2); return g; };

    /* ---------- צד המנוע: גל ארכובה וגלגל תנופה (מסתובבים עם המנוע) ---------- */
    const engineG = new THREE.Group();
    const crank = part(xCyl(0.13, 0.3, 24), M.steel);
    crank.position.x = 0.78;
    engineG.add(crank);
    const fly = part(xCyl(0.84, 0.1, 64), M.dark, { edges: 40 });
    fly.position.x = 0.58;
    engineG.add(fly);
    const ring = part(gearGeometry(0.9, 80, 0.05, 0.84, 0.03), M.steel, { edges: 20 });
    ring.position.x = 0.6;
    engineG.add(ring);
    // סימני סיבוב: פס אדום דרך כל עובי גלגל התנופה (נראה גם בשפה שלו, מעבר ללוחית הלחץ), ופס לאורך גל הארכובה
    engineG.add(atX(markLine(0.6, 0.245, { width: 0.12, depth: 0.11 }), 0.58));
    engineG.add(atX(axialMark(0.13, 0.26, { width: 0.1 }), 0.78));
    root.add(engineG);
    const FW = 0.53;             // פני גלגל התנופה

    /* ---------- דיסקת המצמד וגל המבוא (מסתובבים עם התיבה) ---------- */
    const discG = new THREE.Group();
    const LIN = toon('#b07a4f');
    const l1 = part(ann(0.45, 0.76, 0.012), LIN, { edges: 40 }); l1.position.x = 0.006; discG.add(l1);
    const l2 = part(ann(0.45, 0.76, 0.012), LIN, { edges: 40 }); l2.position.x = -0.018; discG.add(l2);
    const plate = part(ann(0.1, 0.62, 0.008), M.steel, { edges: 40 }); plate.position.x = -0.004; discG.add(plate);
    const hub = part(gearGeometry(0.1, 16, 0.1, 0.06, 0.015), M.alloy, { edges: 30 }); discG.add(hub);
    const sg = springGeometry(0.03, 5, 0.007);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const sp = part(sg, M.copper, { edges: false, outline: false });
      sp.scale.set(1, 0.16, 1);
      const arm = new THREE.Group();
      sp.position.set(0, 0.28, -0.08);
      sp.rotation.x = Math.PI / 2;
      arm.add(sp);
      arm.rotation.x = a;
      discG.add(arm);
    }
    discG.add(atX(markLine(0.18, 0.62, { width: 0.1, depth: 0.036 }), 0));   // בולט מעט מהרפידות, נראה ברווח שבין גלגל התנופה ללוחית
    root.add(discG);
    const shaftG = new THREE.Group();
    const shaft = part(xCyl(0.055, 1.75, 24), M.steel);
    shaft.position.x = -0.32;
    shaftG.add(shaft);
    shaftG.add(atX(axialMark(0.055, 0.75, { width: 0.065 }), -0.78));
    root.add(shaftG);

    /* ---------- מכסה, לוחית לחץ וקפיץ צלחת (מסתובבים עם המנוע) ---------- */
    const coverG = new THREE.Group();
    const casing = ghost(new THREE.LatheGeometry([V3(0.86, FW, 0), V3(0.86, 0.3, 0), V3(0.7, 0.24, 0), V3(0.22, 0.22, 0)].map((v) => new THREE.Vector2(v.x, v.y)), 48).rotateZ(-Math.PI / 2), 40);
    coverG.add(casing);
    const ppG = new THREE.Group();
    const pp = part(ann(0.45, 0.78, 0.07), M.alloy, { edges: 40 });
    ppG.add(pp);
    coverG.add(ppG);
    const XF = 0.3, RF = 0.6;    // נקודת המשען של הקפיץ במכסה
    const DIA = toon('#9fb2c9');
    const fingers = [];
    const fingerGeo = new THREE.BoxGeometry(0.012, 0.45, 0.045); fingerGeo.translate(0, -0.225, 0);
    const padGeo = new THREE.BoxGeometry(0.012, 0.14, 0.22); padGeo.translate(0, 0.06, 0);
    for (let k = 0; k < 18; k++) {
      const spoke = new THREE.Group();
      spoke.rotation.x = (k / 18) * Math.PI * 2;
      const pivot = new THREE.Group();
      pivot.position.set(XF, RF, 0);
      pivot.add(part(fingerGeo, DIA, { edges: 40 }));
      pivot.add(part(padGeo, DIA, { edges: 40 }));
      if (k === 0) pivot.add(markLine(0.36, -0.42, { width: 0.055, depth: 0.022 }));   // אצבע אחת אדומה: רואים את המכסה מסתובב
      spoke.add(pivot);
      fingers.push(pivot);
      coverG.add(spoke);
    }
    const fulcrum = part(new THREE.TorusGeometry(RF, 0.012, 6, 64).rotateY(Math.PI / 2), M.dark, { edges: false });
    fulcrum.position.x = XF - 0.012;
    coverG.add(fulcrum);
    root.add(coverG);

    /* ---------- מסב שחרור, שרוול מוביל ומזלג ---------- */
    const bearing = part(ann(0.1, 0.19, 0.07), toon('#f5c542'), { edges: 40 });
    root.add(bearing);
    const sleeve = ghost(xCyl(0.085, 0.45, 24, true));
    sleeve.position.x = -0.12;
    root.add(sleeve);
    const forkPivot = new THREE.Group();
    forkPivot.position.set(-0.02, -0.4, 0);
    const fork = part(new THREE.BoxGeometry(0.035, 0.55, 0.06).translate(0, 0.0, 0), M.steel);
    fork.position.set(0, -0.0, 0);
    forkPivot.add(fork);
    root.add(forkPivot);
    const ball = part(new THREE.SphereGeometry(0.03, 12, 8), M.dark, { edges: false });
    ball.position.set(-0.05, -0.4, 0);
    root.add(ball);
    // צילינדר עבד: דוחף את הקצה התחתון של המזלג
    const slave = part(xCyl(0.05, 0.2, 24), toon('#9aa6b6'));
    slave.position.set(0.18, -0.67, 0);
    root.add(slave);
    const slaveRod = part(xCyl(0.012, 0.16, 8), M.steel);
    root.add(slaveRod);

    /* ---------- דוושה ומשאבה מפעילה ---------- */
    const pedalPivot = new THREE.Group();
    pedalPivot.position.set(-0.2, -0.75, 1.0);
    const lever = part(new THREE.BoxGeometry(0.03, 0.62, 0.04).translate(0, -0.31, 0), M.dark);
    pedalPivot.add(lever);
    const pad = part(new THREE.BoxGeometry(0.06, 0.08, 0.18), M.rubber);
    pad.position.set(-0.03, -0.62, 0);
    pedalPivot.add(pad);
    root.add(pedalPivot);
    const master = part(xCyl(0.05, 0.22, 24), toon('#9aa6b6'));
    master.position.set(0.2, -0.9, 1.0);
    root.add(master);
    const reservoir = part(new THREE.BoxGeometry(0.08, 0.1, 0.08), M.glass);
    reservoir.position.set(0.22, -0.8, 1.0);
    root.add(reservoir);
    const pushRod = part(xCyl(0.012, 0.2, 8), M.steel);
    root.add(pushRod);

    /* ---------- צינור הידראולי ושמן ---------- */
    const flow = new THREE.Group();
    root.add(flow);
    const LINE = [V3(0.31, -0.9, 1.0), V3(0.45, -0.95, 0.85), V3(0.5, -0.85, 0.4), V3(0.42, -0.7, 0.08), V3(0.28, -0.67, 0)];
    flow.add(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(LINE), 32, 0.016, 8), M.rubber, { edges: false }));
    const fluid = stream(LINE, new THREE.Color(C.fluid), { count: 14, size: 5, parent: flow });
    fluid.mat.opacity = 0;

    /* ---------- pose ---------- */
    let last = null, aE = 0, aI = 0, lastP = null;
    const T_ENG = -0.2, T_OFF = 0.03;                    // זווית האצבעות: מחובר / לחוץ עד הסוף
    const LIN0 = new THREE.Color('#b07a4f'), LINS = new THREE.Color('#f5a442'), LINJ = new THREE.Color('#5b4636');
    function pose(theta, dt, state) {
      if (state) wear = state.rate;
      const st = stateAt(theta);
      const step = last == null || Math.abs(theta - last) > 180 ? 0 : theta - last;
      last = theta;
      const K = 0.012 * D2R;
      aE += step * st.ne * K;
      aI += step * st.ni * K;
      engineG.rotation.x = aE;
      coverG.rotation.x = aE;
      discG.rotation.x = aI;
      shaftG.rotation.x = aI;
      // מהלך: אחרי המרווח החופשי (0.12) הקפיץ מתהפך
      const travel = sm(0.12, 1, st.pe);
      const th = T_ENG + (T_OFF - T_ENG) * travel;
      fingers.forEach((f) => (f.rotation.z = th));
      // לוחית הלחץ עוקבת אחרי הקצה החיצוני של הקפיץ; הדסקה מתרחקת מעט מגלגל התנופה
      const back = 0.1 * (Math.sin(th) - Math.sin(T_ENG)) * 1.0;
      const wearShift = 0.02 * wear;
      const discX = FW - 0.019 - wearShift * 0.5 - back * 0.25;
      discG.position.x = discX;
      ppG.position.x = discX - 0.019 - 0.07 - back * 1.6;
      const tipX = XF + 0.45 * Math.sin(th);
      const freeGap = 0.025 * (1 - sm(0, 0.12, st.pe));
      bearing.position.x = tipX - 0.08 - freeGap;
      const fa = Math.asin(clamp((bearing.position.x - (XF + 0.45 * Math.sin(T_ENG) - 0.08 - 0.025)) / 0.27, -1, 1));
      forkPivot.rotation.z = -fa;
      const lowX = -0.02 - 0.27 * Math.sin(fa);
      slaveRod.position.set(lowX + 0.08, -0.67, 0);
      pedalPivot.rotation.z = -0.42 * st.p;
      pushRod.position.set(-0.2 + 0.2 * Math.sin(0.42 * st.p) + 0.06, -0.9, 1.0);
      // השמן זורם רק כשהדוושה זזה
      const dp = lastP == null ? 0 : st.p - lastP;
      lastP = st.p;
      fluid.advance(Math.abs(dp) * 0.8);
      fluid.mat.opacity = Math.abs(dp) > 1e-4 ? 0.95 : 0.25;
      // רפידות: חמות בהחלקה, כהות כשיש שמן
      LIN.color.copy(fault === 'judder' ? LINJ : LIN0).lerp(LINS, st.state === 'slip' ? Math.min(1, st.slip / 900) : 0);
      // רעידה: כל הצד של התיבה רועד מעט
      const shake = fault === 'judder' ? 0.012 * st.judder : 0;
      shaftG.position.y = shake;
      discG.position.y = shake;
    }

    const stName = { off: 'מנותק', slip: 'מחליק', on: 'מחובר', drag: 'לא מנתק עד הסוף' };
    return {
      root,
      pose,
      setLayer(key, on) {
        if (key === 'casing') casing.visible = on;
        if (key === 'flow') flow.visible = on;
      },
      callouts: [
        { n: 1, name: 'גלגל תנופה (Flywheel)', short: 'גלגל תנופה', at: (v) => v.set(0.58, 0.8, 0.2) },
        { n: 2, name: 'דיסקת מצמד עם רפידות (Friction disc)', short: 'דיסקת מצמד', at: (v) => v.set(0.5, 0.3, 0.6) },
        { n: 3, name: 'לוחית לחץ (טס לחץ, Pressure plate)', short: 'לוחית לחץ', at: (v) => v.set(0.42, -0.55, 0.45) },
        { n: 4, name: 'קפיץ צלחת (קפיץ שמש, Diaphragm spring)', short: 'קפיץ צלחת', at: (v) => v.set(0.27, 0.4, 0.08) },
        { n: 5, name: 'מסב שחרור (מסב לחץ, Release bearing)', short: 'מסב שחרור', at: (v) => v.set(0.12, 0.15, 0.06) },
        { n: 6, name: 'מזלג ההתרה (Release fork)', short: 'מזלג', at: (v) => v.set(-0.02, -0.55, 0.03) },
        { n: 7, name: 'צילינדר עבד (Slave cylinder)', short: 'צילינדר עבד', at: (v) => v.set(0.18, -0.72, 0.04) },
        { n: 8, name: 'משאבה מפעילה (צילינדר אדון, Master cylinder)', short: 'משאבה', at: (v) => v.set(0.2, -0.95, 1.04) },
        { n: 9, name: 'דוושת המצמד', short: 'דוושה', at: (v) => v.set(-0.2, -1.37, 1.0) },
        { n: 10, name: 'גל המבוא לתיבה (Input shaft)', short: 'גל המבוא', at: (v) => v.set(-1.0, 0.06, 0) },
        { n: 11, name: 'קפיצי פיתול בדסקה', short: 'קפיצי פיתול', at: (v) => v.set(0.45, 0.28, 0.02) },
        { n: 12, name: 'מכסה המצמד: נקודת המשען של הקפיץ', short: 'מכסה', at: (v) => v.set(0.27, -0.6, -0.05) },
      ],
      readouts: [
        { label: 'זמן', value: ({ phi }) => `${(phi / DEG_PER_S).toFixed(1)} מתוך 10 שניות` },
        { label: 'מהלך הדוושה', value: ({ phi }) => `${Math.round(stateAt(phi).p * 100)}%` },
        { label: 'כוח ההצמדה של הקפיץ', value: ({ phi }) => `${Math.round(stateAt(phi).F / 10) * 10} N` },
        { label: 'מומנט שהמצמד יכול להעביר', value: ({ phi }) => { const st = stateAt(phi); return { text: `${Math.round(st.cap)} N·m (מנוע ${TE})`, cls: st.capFull < TE ? 'hot' : '' }; } },
        { label: 'סל"ד המנוע', value: ({ phi }) => `${Math.round(stateAt(phi).ne / 10) * 10}` },
        { label: 'סל"ד גל המבוא', value: ({ phi }) => `${Math.round(stateAt(phi).ni / 10) * 10}` },
        { label: 'הפרש (החלקה)', value: ({ phi }) => `${Math.round(stateAt(phi).slip / 10) * 10} סל"ד` },
        { label: 'מצב המצמד', value: ({ phi }) => { const st = stateAt(phi); return { text: stName[st.state], cls: st.state === 'on' ? 'on' : '' }; } },
        { label: 'תסמין', value: ({ phi }) => symptom(stateAt(phi)) },
      ],
    };
  },
};

export { stateAt, pedalAt, springF, setFault, B1, B2, B3, TE };
