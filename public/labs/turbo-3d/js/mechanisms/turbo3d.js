/* =========================================================================
   מנגנון: מגדש טורבו (Turbocharger) בתלת־ממד, לאורך האצה אחת של 10 שניות.
   כתוב במבנה של מנגנוני Inkworks (רישיון MIT), לאתר מוטיטק. מודל מקורי.

   התרחיש (המשתנה היחיד theta = זמן, 36° = שנייה אחת):
     0–40   סרק / עומס קל: מעט פליטה, הטורבו מסתובב לאט, אין גידוש.
     40     הנהג לוחץ על הגז עד הסוף.
     40–100 השהיית טורבו: יותר פליטה, הציר מאיץ, הלחץ עולה באיחור.
     100–270 הלחץ הגיע לרצוי: ה־wastegate נפתח ומעביר חלק מהפליטה מסביב לטורבינה.
     270    הנהג עוזב את הגז: המצערת נסגרת, שסתום השחרור פותח, והטורבו מאט.
   המודל הפיזיקלי פשוט ומואץ: לחץ, מהירות ותגובה לדוגמה בלבד (בכל מנוע הם שונים).
   ========================================================================= */
import { D2R, mod } from 'inkworks/kit.js';

const T1 = 40, T4 = 270, NMAX = 200000, OFF = 20, DEG_PER_S = 36;
// מפעיל פנאומטי: דיאפרגמה בשטח A, קפיץ שמחזיק את הדש סגור. F = p · A (p ב־N/cm² = kPa ÷ 10)
const AREA = 12, SPRING = 168, STROKE_N = 40;
const LIMIT = (SPRING / AREA) * 10;          // 140 kPa: מכאן הדש מתחיל להיפתח
const forceOf = (boost) => (boost / 10) * AREA;
// טמפרטורה אחרי המדחס (נצילות 72%, אוויר נכנס ב־25°C) וכמות האוויר במילוי לעומת מנוע בלי טורבו
const T_IN = 298, ETA = 0.72, T_IC = 318;
const prOf = (boost) => (100 + boost) / 100;
const tOut = (boost) => T_IN * (1 + (Math.pow(prOf(boost), 0.286) - 1) / ETA);
const fillHot = (boost) => prOf(boost) * T_IN / tOut(boost);
const fillCool = (boost) => prOf(boost) * T_IN / Math.min(tOut(boost), T_IC);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const rpmOf = (x) => 1500 + 3500 * x;
const thrAt = (t) => (t < T1 ? 0.15 : t < T4 ? 1 : 0.03);

/** טבלת התרחיש לסל"ד נתון: לחץ, לחץ רצוי, מהירות טורבו, פתיחת wastegate, שסתום שחרור. כל 0.25°. */
function makeTable(R) {
  const bm = (thr) => 270 * Math.pow(clamp((R - 1000) / 2500), 0.8) * Math.pow(0.1 + 0.9 * thr, 2);
  const run = (n0) => {
    const rows = [];
    let n = n0, boost = 0, c = 1;
    for (let i = 0; i <= 1441; i++) {
      const t = i * 0.25, dt = 0.25 / DEG_PER_S, thr = thrAt(t);
      const D = LIMIT;
      const bmax = bm(thr);
      // הלחץ דוחף את הדיאפרגמה נגד הקפיץ. c = 1: ה־wastegate סגור, כל הגזים בטורבינה
      const ct = 1 - clamp((forceOf(boost) - SPRING) / STROKE_N);
      c += (ct - c) * clamp(dt / 0.15);
      const pot = Math.max(4, bmax * (0.2 + 0.8 * c));
      n += (NMAX * Math.sqrt(pot / 270) - n) * clamp(dt / (t > T4 ? 1.6 : 1.0));
      let b = Math.max(0, 270 * Math.pow(n / NMAX, 2) - OFF);
      const bov = t > T4 && boost > 8;
      if (t > T4) b = Math.min(b, boost * Math.exp(-dt / 0.25));   // שסתום השחרור מרוקן את הלחץ מהר
      boost = clamp(b, 0, 240);
      rows.push({ D, boost, n, wg: 1 - c, thr, bov });
    }
    return rows;
  };
  const first = run(NMAX * 0.12);
  return run(first[1440].n);       // סוף המחזור = תחילתו: בלי קפיצה במעבר
}
let curR = rpmOf(0.43), TAB = makeTable(curR);
const rowAt = (phi) => TAB[Math.round(mod(phi, 360) * 4)];

const C = { idle: '#7b8494', lag: '#d98e04', boost: '#e5482f', lift: '#2f7de1',
  air: '#2f7de1', exh: '#e5482f', oil: '#a16207', want: '#7b8494', n: '#b91c1c', wg: '#0d9488' };

const LABELS = [[2, 1, 4, 5, 11], [9, 6, 3, 1], [13, 10, 11, 14], [8, 12, 7]];

export default {
  id: 'turbo3d',
  meta: {
    pageTitle: 'מגדש טורבו בתלת־ממד',
    fig: 'איור 07',
    caption: 'מגדש טורבו עם wastegate ושסתום שחרור · בתי המדחס והטורבינה בקווים נסתרים · האצה אחת',
    title: 'איך <em>גזי הפליטה</em> דוחסים את האוויר',
    lede: 'הפליטה מסובבת את הטורבינה, והמדחס על אותו ציר דוחס אוויר אל המנוע. צינור דק מביא את לחץ הגידוש אל מפעיל ה־wastegate: כשהכוח על הדיאפרגמה גדול מכוח הקפיץ, הדש נפתח והפליטה עוקפת את הטורבינה.',
    titleBlock: { title: 'מגדש טורבו', dwg: 'TC-97007', scale: 'ללא קנה מידה' },
    alt: 'מודל תלת־ממדי של מגדש טורבו: גלגל מדחס וגלגל טורבינה על ציר אחד, בית מסבים עם צינור הזנת שמן וצינור החזר, בתי מדחס וטורבינה בצורת חילזון, שסתום wastegate עם מפעיל, ושסתום שחרור על צינור הלחץ',
    layout: 'sheet',
  },
  strings: {
    prevAria: 'חזרה לשלב הקודם', nextAria: 'מעבר לשלב הבא', stepping: 'עובר שלב',
    prev: 'שלב קודם', next: 'שלב הבא',
    time: 'זמן',
    valueText: (phase, deg) => `${phase}, ${(deg / DEG_PER_S).toFixed(1)} שניות`,
    chartAria: 'גרף לחץ הגידוש, סף הפתיחה של ה־wastegate, מהירות הטורבו ופתיחת ה־wastegate לאורך האצה אחת. גררו כדי לזוז בזמן',
  },
  cycle: 360,
  start: 20,
  bounds: () => [0, T1, 100, T4],
  phases: [
    { name: 'עומס קל', nick: 'כמעט בלי גידוש', list: 'עומס קל', short: 'קל', key: 'מעט פליטה', color: C.idle,
      text: 'הדוושה כמעט משוחררת. יוצאת מעט פליטה, והטורבינה מסתובבת לאט, כמה עשרות אלפי סל"ד. המדחס כמעט לא דוחס: הלחץ ביניקה קרוב ללחץ האטמוספרה. ה־wastegate סגור: הקפיץ במפעיל מחזיק את הדש. השמן מהמנוע זורם כל הזמן אל המסבים של הציר.' },
    { name: 'השהיית טורבו', nick: 'הלחץ מאחר', list: 'השהיה', short: 'השהיה', key: 'הציר מאיץ', color: C.lag,
      text: 'הנהג לחץ על הגז עד הסוף. המנוע פולט יותר גזים חמים, והם מאיצים את הטורבינה. אבל לציר ולגלגלים יש מסה, ולוקח זמן עד שהם מגיעים למהירות. בגרף: הנהג לחץ ברגע אחד, והלחץ עולה באיחור. זו השהיית הטורבו (turbo lag). בסל"ד נמוך היא ארוכה יותר, ולפעמים הלחץ לא מגיע בכלל לסף של ה־wastegate.' },
    { name: 'wastegate פתוח', nick: 'שומר על הלחץ', list: 'בקרה', short: 'בקרה', key: 'הלחץ ברצוי', color: C.boost,
      text: 'לחץ הגידוש מגיע דרך הצינור הדק אל הדיאפרגמה במפעיל. הכוח עליה הוא לחץ כפול שטח (F = p · A). כשהוא עובר את כוח הקפיץ, המוט נדחף והדש נפתח: חלק מגזי הפליטה עוקפים את הטורבינה ויוצאים ישר לצינור הפליטה. הטורבינה לא מאיצה יותר, והלחץ נשאר ליד הסף. בסל"ד גבוה יש יותר פליטה, ולכן הדש נפתח יותר. במנועים חדשים המחשב שולט במפעיל (חשמלי, או שסתום שמווסת את הלחץ לדיאפרגמה), ובטורבו VGT אותו תפקיד עושים הלהבים.' },
    { name: 'שחרור הגז', nick: 'שסתום השחרור פותח', list: 'שחרור', short: 'שחרור', key: 'המצערת נסגרת', color: C.lift,
      text: 'הנהג עזב את הגז. המצערת נסגרת, הלחץ יורד והקפיץ סוגר את ה־wastegate. האוויר הדחוס נתקע מול המצערת. שסתום השחרור (blow-off) פותח ומשחרר את הלחץ, כדי שהאוויר לא יהדוף חזרה אל המדחס ויבלום אותו. הטורבו ממשיך להסתובב עוד כמה שניות. לכן לא מכבים מנוע מיד אחרי נסיעה מאומצת: השמן צריך לקרר את המסבים.' },
  ],
  instances: { count: 1, label: 'טורבו', short: 'טורבו', offset: [0] },
  driver: {
    inputLabel: 'סל"ד המנוע בהאצה',
    inputHint: 'בסל"ד נמוך יש פחות פליטה: השהיית הטורבו ארוכה יותר, ובסל"ד נמוך מאוד הלחץ לא מגיע לסף של ה־wastegate. בסל"ד גבוה הטורבו מגיע ללחץ מהר, וה־wastegate נפתח יותר.',
    input: 0.43,
    start: rpmOf(0.43),
    target: (x) => rpmOf(x),
    inputFormat: (x) => `${Math.round(rpmOf(x) / 100) * 100} סל"ד`,
    inertia: 3,
    degPerSec: () => DEG_PER_S,
  },
  speeds: [4, 2, 1],
  speed: 1,
  gauge: { max: 250, red: 200, minor: 10, major: 50, tick: (v) => v, label: 'kPa גידוש', unit: 'kPa',
    value: (s) => rowAt(s.phi[0]).boost, readout: (v) => Math.round(v) },
  chart: {
    label: 'לחץ גידוש ומהירות הטורבו',
    aria: 'גרף לחץ הגידוש, סף הפתיחה של ה־wastegate, מהירות הטורבו ופתיחת ה־wastegate לאורך האצה אחת. גררו כדי לזוז בזמן',
    note: 'גררו על הגרף כדי לזוז בזמן. הכתום הוא לחץ הגידוש, והמקווקו האפור הוא הסף שבו כוח הלחץ על הדיאפרגמה שווה לכוח הקפיץ. התחום המוצלל הוא השהיית הטורבו. הקו הירוק הוא פתיחת ה־wastegate: הוא עולה רק כשהלחץ עובר את הסף. שנו את הסל"ד במחוון וראו איך הקווים זזים.',
    lift: {
      range: [0, 1],
      tick: 36,
      tickLabel: (d) => `${Math.round(d / DEG_PER_S)}`,
      labelAt: 330,
      first: { label: 'זמן (שניות)' },
      shade: { color: C.lag, label: 'השהיה', spans: [[T1, 100]] },
      marks: [{ at: T1, label: 'גז' }, { at: T4, label: 'שחרור' }],
      curves: [
        { label: 'סף הקפיץ', color: C.want, dash: [6, 4], f: (t) => 0.04 + 0.8 * rowAt(Math.min(t, 359.9)).D / 200, labelAt: 18 },
        { label: 'לחץ בפועל', color: C.lag, dash: [], f: (t) => 0.04 + 0.8 * rowAt(Math.min(t, 359.9)).boost / 200, labelAt: 150 },
        { label: 'מהירות טורבו', color: C.n, dash: [2, 3], f: (t) => 0.04 + 0.8 * rowAt(Math.min(t, 359.9)).n / NMAX, labelAt: 320 },
        { label: 'wastegate', color: C.wg, dash: [], f: (t) => 0.04 + 0.5 * rowAt(Math.min(t, 359.9)).wg, labelAt: 200 },
      ],
    },
  },
  layers: [{ key: 'casing', label: 'בתי הטורבו', on: true }, { key: 'flow', label: 'זרימה', on: true }],
  view: { target: [0, 0.05, 0], dir: [3.2, 2.2, 7], radius: 1.3, radiusCompact: 1.7, radiusFigure: 1.1, minDist: 3, maxDist: 20,
    box: [[-1.4, -1.1, -0.8], [1.5, 1.3, 0.8]] },
  // התוויות שמוצגות בטלפון: בכל שלב רק אלה שמדברים עליהן. לוח התוויות קורא את הרשימה בכל ציור
  get compactCallouts() { const s = globalThis.__sheet; return LABELS[s ? s.api.phaseOf(s.state.phi[s.state.focus]) : 0]; },
  keyStates: [
    { at: 20, label: 'עומס קל' },
    { at: 65, label: 'השהיית טורבו' },
    { at: 200, label: 'wastegate פתוח' },
    { at: 282, label: 'שחרור הגז' },
  ],
  formula: ({ s }) => {
    const r = rowAt(s.phi[0]), p = r.boost / 10, F = forceOf(r.boost);
    const cmp = F > SPRING ? '>' : '<', word = F > SPRING ? 'הדש נפתח' : 'הדש סגור';
    return { html: `<span dir="ltr" class="formula">F = p · A = ${p.toFixed(1)} N/cm² · ${AREA} cm² = ${Math.round(F)} N ${cmp} ${SPRING} N <bdi>(קפיץ): ${word}</bdi></span>` };
  },

  build(kit) {
    const { THREE, part, ghost, ghostRings, toon, M, xCyl, stream, scene, markLine, axialMark, markMat, MARK_HEX, ghostFill } = kit;
    const root = new THREE.Group();
    scene.add(root);
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const ring = (x, R, a) => V3(x, R * Math.cos(a * D2R), R * Math.sin(a * D2R));

    /** להב: פרופיל במישור (x, רדיוס), מעובה ומפותל סביב הציר. dir = +1 כניסה בצד +x (מדחס), −1 (טורבינה). */
    function bladeGeo(dir, s, twist) {
      const P = [[0.17, 0.07], [0.17, 0.21], [0.08, 0.245], [-0.04, 0.29], [-0.12, 0.31], [-0.12, 0.27], [-0.04, 0.17], [0.08, 0.1]];
      const sh = new THREE.Shape(P.map(([x, r]) => new THREE.Vector2(dir * x * s, r * s)));
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.014, bevelEnabled: false });
      g.translate(0, 0, -0.007);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = twist * (dir * x / s + 0.12);
        p.setXYZ(i, x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a));
      }
      g.computeVertexNormals();
      return g;
    }
    function wheel(dir, s, count, mat, twist) {
      const g = new THREE.Group();
      const hub = new THREE.CylinderGeometry(0.07 * s, 0.3 * s, 0.29 * s, 40).rotateZ(-dir * Math.PI / 2);
      hub.translate(dir * 0.025 * s, 0, 0);
      g.add(part(hub, mat, { edges: 40 }));
      const back = part(xCyl(0.315 * s, 0.025, 48), mat, { edges: 40 });
      back.position.x = -dir * 0.13 * s;
      g.add(back);
      const bg = bladeGeo(dir, s, twist);
      // להב אחד אדום ופס על הצלחת האחורית: סימני הסיבוב של הגלגל
      for (let k = 0; k < count; k++) { const b = part(bg, k === 0 ? markMat(MARK_HEX) : mat, { edges: 50 }); b.rotation.x = (k / count) * Math.PI * 2; g.add(b); }
      const nut = part(xCyl(0.045, 0.06, 6), M.steel);
      nut.position.x = dir * 0.2 * s;
      g.add(nut);
      const mk = markLine(0.2 * s, 0.1 * s, { width: 0.07 * s, depth: 0.037 }); mk.position.x = -dir * 0.13 * s; g.add(mk);
      return g;
    }

    /* ---------- הציר, הגלגלים והמסבים ---------- */
    const XC = 0.55, XT = -0.55;
    const comp = wheel(1, 1, 12, toon('#e4e9f0'), 1.7);
    comp.position.x = XC;
    root.add(comp);
    const turb = wheel(-1, 0.9, 11, toon('#c99a6a'), 1.2);
    turb.position.x = XT;
    root.add(turb);
    const shaft = part(xCyl(0.04, 1.32, 24), M.steel);
    shaft.position.x = 0.02;
    root.add(shaft);
    const shMark = axialMark(0.04, 0.22, { width: 0.05 }); shMark.position.x = -0.02; shaft.add(shMark);
    const spin = new THREE.Group();   // הציר מסתובב יחד עם הגלגלים: רק סימן
    root.add(spin);
    [-0.17, 0.17].forEach((x) => { const b = part(xCyl(0.075, 0.08, 32), M.copper); b.position.x = x; root.add(b); });
    const thrust = part(xCyl(0.1, 0.025, 32), M.copper);
    thrust.position.x = 0.27;
    root.add(thrust);

    /* ---------- בתים (קווים נסתרים) ---------- */
    const casing = new THREE.Group();
    root.add(casing);
    const tubeGhost = (pts, r) => {
      const cv = new THREE.CatmullRomCurve3(pts);
      const g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.TubeGeometry(cv, 32, r, 16), ghostFill));
      g.add(ghostRings(cv, r, 5));
      return g;
    };
    const torus = (x, R, r) => { const g = ghost(new THREE.TorusGeometry(R, r, 10, 40).rotateY(Math.PI / 2), 40); g.position.x = x; return g; };
    // בית המדחס: חילזון, כניסה צירית, יציאה משיקית אל מצנן הביניים
    casing.add(torus(0.45, 0.45, 0.12));
    const cin = ghost(xCyl(0.2, 0.55, 32, true)); cin.position.x = 0.98; casing.add(cin);
    const OUT = [V3(0.45, 0.45, 0), V3(0.45, 0.5, -0.3), V3(0.45, 0.7, -0.55), V3(0.45, 1.0, -0.62), V3(0.45, 1.25, -0.62)];
    casing.add(tubeGhost(OUT, 0.1));
    // בית המסבים
    casing.add(ghost(xCyl(0.2, 0.62, 32, false)));
    // בית הטורבינה: חילזון, כניסה מהסעפת מלמטה, יציאה צירית לצינור הפליטה
    casing.add(torus(-0.45, 0.4, 0.12));
    const IN = [V3(-0.45, -1.05, 0.55), V3(-0.45, -0.75, 0.5), V3(-0.45, -0.48, 0.3), V3(-0.45, -0.4, 0)];
    casing.add(tubeGhost(IN, 0.1));
    const tout = ghost(xCyl(0.19, 0.6, 32, true)); tout.position.x = -0.95; casing.add(tout);
    const flange = part(new THREE.BoxGeometry(0.34, 0.04, 0.34), M.dark);
    flange.position.set(-0.45, -1.07, 0.55);
    root.add(flange);
    // מעקף ה־wastegate
    casing.add(tubeGhost([V3(-0.45, -0.72, 0.48), V3(-0.62, -0.45, 0.32), V3(-0.78, -0.18, 0.12)], 0.05));

    /* ---------- wastegate: דש, זרוע, מוט ומפעיל ---------- */
    const hinge = new THREE.Group();
    hinge.position.set(-0.8, -0.13, 0.17);
    root.add(hinge);
    const flap = part(new THREE.CylinderGeometry(0.065, 0.065, 0.016, 24).rotateZ(Math.PI / 2), M.dark);
    flap.position.set(0, -0.06, -0.04);
    hinge.add(flap);
    const lever = part(new THREE.BoxGeometry(0.03, 0.16, 0.03), M.steel);
    lever.position.set(0, -0.08, 0.06);
    hinge.add(lever);
    const act = part(xCyl(0.12, 0.13, 32), toon('#9aa6b6'));
    act.position.set(0.15, -0.38, 0.56);
    root.add(act);
    // צינור הלחץ: מיציאת המדחס אל ראש המפעיל
    root.add(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0.45, 0.42, 0.13), V3(0.62, 0.15, 0.45), V3(0.45, -0.2, 0.66), V3(0.24, -0.38, 0.6)]), 24, 0.014, 8), M.rubber, { edges: false }));
    const rod = part(xCyl(0.012, 0.88, 8), M.steel);
    root.add(rod);
    const ROD0 = new THREE.Vector3(-0.29, -0.3, 0.5);

    /* ---------- שמן ---------- */
    root.add(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0, 0.85, 0.05), V3(0, 0.55, 0.02), V3(0, 0.2, 0)]), 16, 0.03, 10), M.copper, { edges: false }));
    root.add(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0, -0.2, 0), V3(0, -0.45, 0.02), V3(0, -0.75, 0.1)]), 16, 0.055, 12), M.rubber, { edges: false }));

    /* ---------- שסתום שחרור על צינור הלחץ ---------- */
    const bovMat = toon('#9aa6b6');
    const bov = part(xCyl(0.07, 0.14, 24), bovMat);
    bov.position.set(0.6, 0.85, -0.6);
    root.add(bov);

    /* ---------- זרימות ---------- */
    const flow = new THREE.Group();
    root.add(flow);
    const AIR = [V3(1.45, 0, 0), V3(1.0, 0, 0), V3(0.75, 0.02, 0.02), V3(0.5, 0.2, 0.14),
      ...[300, 240, 180, 120, 60, 10].map((a) => ring(0.45, 0.45, a)), ...OUT.slice(1)];
    const EXH = [...IN, ...[240, 300, 360, 60, 110].map((a) => ring(-0.45, 0.4, a)), V3(-0.62, 0.05, 0.05), V3(-0.85, 0, 0), V3(-1.35, 0, 0)];
    const BYP = [V3(-0.45, -1.05, 0.55), V3(-0.45, -0.72, 0.48), V3(-0.62, -0.45, 0.32), V3(-0.85, -0.12, 0.08), V3(-1.05, -0.03, 0.02), V3(-1.35, 0, 0)];
    const OIL = [V3(0, 0.85, 0.05), V3(0, 0.3, 0), V3(0.12, 0.08, 0), V3(-0.12, -0.08, 0), V3(0, -0.3, 0.01), V3(0, -0.75, 0.1)];
    const BOV = [V3(0.67, 0.85, -0.6), V3(0.85, 0.95, -0.6), V3(1.05, 1.12, -0.55)];
    const air = stream(AIR, new THREE.Color(C.air), { count: 46, size: 5, parent: flow });
    const exh = stream(EXH, new THREE.Color(C.exh), { count: 36, size: 5, parent: flow });
    const byp = stream(BYP, new THREE.Color(C.exh), { count: 14, size: 5, parent: flow });
    const oil = stream(OIL, new THREE.Color(C.oil), { count: 16, size: 4, parent: flow });
    const bovS = stream(BOV, new THREE.Color(C.air), { count: 12, size: 5, parent: flow });
    [air, exh, oil].forEach((s) => (s.mat.opacity = 0.9));

    /* ---------- pose ---------- */
    let last = null, ang = 0;
    const GREY = new THREE.Color('#9aa6b6'), GOLD = new THREE.Color('#f5c542');
    function pose(theta, dt, state) {
      if (state && Math.abs(state.rate - curR) > 40) { curR = state.rate; TAB = makeTable(curR); }
      const phi = mod(theta, 360), r = rowAt(phi);
      const step = last == null || Math.abs(theta - last) > 180 ? 0 : theta - last;
      last = theta;
      ang += step * (r.n / NMAX) * 14 * D2R;
      comp.rotation.x = ang;
      turb.rotation.x = ang;
      shaft.rotation.x = ang;
      hinge.rotation.z = -r.wg * 0.9;
      rod.position.copy(ROD0).add(V3(-r.wg * 0.05, 0, 0));
      bovMat.color.copy(r.bov ? GOLD : GREY);
      const flowK = 0.004 + 0.012 * (r.n / NMAX);
      air.advance(Math.abs(step) * flowK);
      exh.advance(Math.abs(step) * flowK * (1 - 0.6 * r.wg));
      byp.advance(Math.abs(step) * 0.012);
      byp.mat.opacity = 0.95 * clamp(r.wg * 2.5);
      oil.advance(Math.abs(step) * 0.003);
      bovS.advance(Math.abs(step) * 0.02);
      bovS.mat.opacity = r.bov ? 0.95 : 0;
    }

    const pct = (x) => `${Math.round(x * 100)}%`;
    return {
      root,
      pose,
      setLayer(key, on) {
        if (key === 'casing') casing.visible = on;
        if (key === 'flow') flow.visible = on;
      },
      callouts: [
        { n: 1, name: 'גלגל המדחס', short: 'מדחס', at: (v) => v.set(XC - 0.02, 0.26, 0.12) },
        { n: 2, name: 'גלגל הטורבינה', short: 'טורבינה', at: (v) => v.set(XT + 0.02, 0.22, 0.12) },
        { n: 3, name: 'ציר משותף', at: (v) => v.set(-0.08, 0.04, 0.03) },
        { n: 4, name: 'מסבים משומנים בשמן המנוע', short: 'מסבים', at: (v) => v.set(0.17, 0.075, 0.04) },
        { n: 5, name: 'הזנת שמן מהמנוע', short: 'הזנת שמן', at: (v) => v.set(0, 0.7, 0.04) },
        { n: 6, name: 'החזר שמן לאגן', short: 'החזר שמן', at: (v) => v.set(0, -0.6, 0.06) },
        { n: 7, name: 'כניסת אוויר מהמסנן', short: 'כניסת אוויר', at: (v) => v.set(1.2, 0.2, 0) },
        { n: 8, name: 'אוויר דחוס אל מצנן הביניים', short: 'למצנן הביניים', at: (v) => v.set(0.45, 1.1, -0.62) },
        { n: 9, name: 'פליטה מהסעפת', short: 'פליטה מהמנוע', at: (v) => v.set(-0.45, -0.9, 0.53) },
        { n: 10, name: 'שסתום wastegate', short: 'דש wastegate', at: (v) => v.set(-0.8, -0.2, 0.15) },
        { n: 11, name: 'מפעיל: דיאפרגמה וקפיץ', short: 'מפעיל', at: (v) => v.set(0.15, -0.38, 0.68) },
        { n: 12, name: 'שסתום שחרור (blow-off)', short: 'שסתום שחרור', at: (v) => v.set(0.67, 0.92, -0.6) },
        { n: 13, name: 'אל צינור הפליטה', short: 'לצינור הפליטה', at: (v) => v.set(-1.2, 0.19, 0) },
        { n: 14, name: 'צינור לחץ הגידוש למפעיל', short: 'צינור לחץ', at: (v) => v.set(0.6, 0.12, 0.45) },
      ],
      readouts: [
        { label: 'זמן', value: ({ phi }) => `${(phi / DEG_PER_S).toFixed(1)} מתוך 10 שניות` },
        { label: 'דוושת גז', value: ({ phi }) => pct(rowAt(phi).thr) },
        { label: 'לחץ גידוש', value: ({ phi }) => `${Math.round(rowAt(phi).boost)} kPa (מוחלט ${Math.round(100 + rowAt(phi).boost)})` },
        { label: 'כוח על הדיאפרגמה', value: ({ phi }) => { const F = forceOf(rowAt(phi).boost); return { text: `${Math.round(F)} N מול קפיץ ${SPRING} N`, cls: F > SPRING ? 'on' : '' }; } },
        { label: 'מהירות הטורבו', value: ({ phi }) => `${Math.round(rowAt(phi).n / 1000)} אלף סל"ד` },
        { label: 'wastegate', value: ({ phi }) => { const w = rowAt(phi).wg; return w < 0.03 ? 'סגור' : { text: `פתוח ${pct(w)}`, cls: 'on' }; } },
        { label: 'אוויר אחרי המדחס', value: ({ phi }) => { const b = rowAt(phi).boost; return { text: `${Math.round(tOut(b) - 273)} °C`, cls: tOut(b) - 273 > 100 ? 'hot' : '' }; } },
        { label: 'אוויר בכל מילוי, לעומת בלי טורבו', value: ({ phi }) => { const b = rowAt(phi).boost; return `×${fillHot(b).toFixed(2)} בלי מצנן · ×${fillCool(b).toFixed(2)} עם מצנן`; } },
        { label: 'שסתום שחרור', value: ({ phi }) => (rowAt(phi).bov ? { text: 'פתוח', cls: 'on' } : 'סגור') },
      ],
    };
  },
};

export { makeTable, rowAt, rpmOf, T1, T4, LIMIT, forceOf, tOut, fillHot, fillCool };
