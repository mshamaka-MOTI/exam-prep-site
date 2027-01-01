/* =========================================================================
   מנגנון: ממיר מומנט (Torque Converter) בתלת־ממד, לאורך זינוק אחד של 10 שניות.
   כתוב במבנה של מנגנוני Inkworks (רישיון MIT), לאתר מוטיטק. מודל מקורי.

   התרחיש (המשתנה היחיד theta = זמן, 36° = שנייה אחת):
     0–60    עצירה בהילוך (Stall): הבלם לחוץ, הגז לחוץ, הטורבינה עומדת. הגברת מומנט מרבית.
     60      הנהג עוזב את הבלם.
     60–200  האצה: הטורבינה מדביקה את המשאבה, הגברת המומנט יורדת. הסטטור נעול.
     200     נקודת הצימוד (Coupling point): יחס מהירויות כ־0.87, הסטטור משתחרר ומסתובב חופשי.
     270     מצמד הגישור (TCC) נסגר: אין החלקה, המנוע והתיבה באותה מהירות.
   המודל הפיזיקלי פשוט ומואץ: סל"ד, מומנט ויחסים לדוגמה בלבד (בכל תיבה הם שונים).
   ========================================================================= */
import { D2R, mod } from 'inkworks/kit.js';

const B1 = 60, B2 = 200, B3 = 270, DEG_PER_S = 36;
const SRC = 0.87;            // יחס המהירויות בנקודת הצימוד
const TR0 = 2.2;             // הגברת המומנט בעצירה (Stall)
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const thrOf = (x) => 0.3 + 0.7 * x;

// תקלה נבחרת: 'ok' תקין, 'tcc' מצמד הגישור לא ננעל (P0741), 'stator' המצבט של הסטטור מחליק
let fault = 'ok';
let thr = thrOf(0.7);

/** מצב הממיר ברגע t (מעלות 0–360): סל"ד משאבה ונטורבינה, יחס, הגברה, סטטור ומצמד הגישור. */
function stateAt(t, f = fault, th = thr) {
  t = mod(t, 360);
  const Te = Math.round(120 + 150 * th);                    // מומנט המנוע (N·m)
  const Ns = (f === 'stator' ? 0.82 : 1) * (1300 + 1100 * th);  // סל"ד עצירה (Stall speed)
  const Nc = 1700 + 600 * th;                               // סל"ד המנוע בנקודת הצימוד
  let sr, ne, slip = null, tcc = 0;
  if (t < B1) { sr = 0; ne = Ns; }
  else if (t < B2) {
    const u = (t - B1) / (B2 - B1);
    sr = f === 'stator' ? SRC * Math.pow(u, 1.5) : SRC * (1 - Math.pow(1 - u, 1.6));
    ne = Ns + (Nc - Ns) * u;
  } else if (t < B3) {
    const u = (t - B2) / (B3 - B2);
    sr = SRC + 0.03 * u;
    ne = Nc + 300 * u;
  } else {
    const u = (t - B3) / (360 - B3);
    tcc = sm(B3, B3 + 25, t);                               // פיקוד הנעילה עולה
    slip = 0.10 * (1 - (f === 'tcc' ? 0.4 : 1) * tcc);      // תקין: ל־0. תקלה: נתקע ב־6%
    const nt = 0.9 * (Nc + 300) + 200 * u;
    ne = nt / (1 - slip);
    sr = 1 - slip;
  }
  const nt = sr * ne;
  const freeSt = f === 'stator' || sr >= SRC - 1e-6;      // הסטטור מסתובב חופשי
  const tr = f === 'stator' || t >= B2 ? 1 : TR0 - (TR0 - 1) * sr / SRC;
  // הסטטור: נעול = 0. חופשי אחרי הצימוד: מסתובב עם השמן כמעט במהירות הטורבינה.
  // מצבט פגום בזמן עצירה/האצה: השמן דוחף אותו אחורה, והוא מסתובב הפוך.
  const ns = !freeSt ? 0 : sr >= SRC - 1e-6 ? 0.85 * nt : -0.35 * ne * (1 - sr / SRC);
  const lockedTcc = t >= B3 && f !== 'tcc' && tcc > 0.98;
  return { t, Te, ne, nt, sr, slipPct: (1 - sr) * 100, tr, ns, freeSt, tcc, lockedTcc, eff: sr * tr,
    out: tr * Te, kmh: nt * 0.04, p0741: f === 'tcc' && t > B3 + 35 };
}

const C = { stall: '#e5482f', acc: '#d98e04', cpl: '#2f7de1', lock: '#7b8494',
  oil: '#d9480f', ne: '#7b8494', nt: '#d98e04', tr: '#e5482f', tcc: '#0d9488' };

const actBtns = () => [0, 1, 2].map((k) => document.getElementById(`act${k}`)).filter(Boolean);
function setFault(f, k) {
  fault = f;
  actBtns().forEach((b, j) => { b.classList.toggle('on', j === k); b.setAttribute('aria-pressed', String(j === k)); });
}
// כפתורי התקלות מקבלים מצב לחוץ אחרי שהדף נבנה
setTimeout(() => setFault(fault, ['ok', 'tcc', 'stator'].indexOf(fault)), 0);

const LABELS = [[1, 3, 2, 5], [11, 1, 3, 2], [3, 4, 2], [8, 2, 5, 7]];

export default {
  id: 'tc3d',
  meta: {
    pageTitle: 'ממיר מומנט בתלת־ממד',
    fig: 'איור 08',
    caption: 'ממיר מומנט עם מצמד גישור · הבית בקווים נסתרים · זינוק אחד',
    title: 'איך <em>שמן</em> מעביר ומגביר מומנט',
    lede: 'המשאבה מסתובבת עם המנוע וזורקת שמן על להבי הטורבינה, שמחוברת לתיבה. הסטטור באמצע מחזיר את השמן אל המשאבה בזווית שעוזרת לה, ולכן בזינוק המומנט ביציאה גדול מהמומנט של המנוע. במהירות שיוט מצמד הגישור מחבר את המנוע לתיבה ישירות.',
    titleBlock: { title: 'ממיר מומנט', dwg: 'TC-97006', scale: 'ללא קנה מידה' },
    alt: 'מודל תלת־ממדי של ממיר מומנט: משאבה עם להבים מחוברת לבית ולמנוע, טורבינה מולה מחוברת לגל הכניסה של התיבה, סטטור עם להבים על מצמד חד־כיווני באמצע, ומצמד גישור בין הטורבינה למכסה הקדמי. נקודות שמן זורמות במעגל בין המשאבה, הטורבינה והסטטור',
    layout: 'sheet',
  },
  strings: {
    prevAria: 'חזרה לשלב הקודם', nextAria: 'מעבר לשלב הבא', stepping: 'עובר שלב',
    prev: 'שלב קודם', next: 'שלב הבא',
    time: 'זמן',
    valueText: (phase, deg) => `${phase}, ${(deg / DEG_PER_S).toFixed(1)} שניות`,
    chartAria: 'גרף סל"ד המנוע, סל"ד הטורבינה, הגברת המומנט ופיקוד מצמד הגישור לאורך זינוק אחד. גררו כדי לזוז בזמן',
  },
  cycle: 360,
  start: 30,
  bounds: () => [0, B1, B2, B3],
  phases: [
    { name: 'עצירה בהילוך', nick: 'Stall: הגברה מרבית', list: 'עצירה', short: 'עצירה', key: 'הטורבינה עומדת', color: C.stall,
      text: 'הרכב בהילוך D, הנהג לוחץ על הבלם ועל הגז. המשאבה מסתובבת עם המנוע וזורקת שמן על להבי הטורבינה, אבל הטורבינה עומדת: ההחלקה 100%. השמן שחוזר מהטורבינה פוגע בלהבי הסטטור מהצד ה"הפוך", ודוחף אותו אחורה. המצמד החד־כיווני (מצבט חופשי) ננעל, והסטטור מפנה את השמן אל המשאבה בכיוון הסיבוב שלה. לכן המומנט על הטורבינה גדול בערך פי 2.2 מהמומנט של המנוע. זה גם מבחן העצירה (Stall test): הסל"ד שהמנוע מגיע אליו כאן אומר הרבה על הממיר ועל התיבה.' },
    { name: 'האצה', nick: 'הטורבינה מדביקה', list: 'האצה', short: 'האצה', key: 'ההגברה יורדת', color: C.acc,
      text: 'הנהג עזב את הבלם. הטורבינה מתחילה להסתובב ומאיצה, ויחס המהירויות (טורבינה חלקי משאבה) עולה. ככל שהטורבינה מהירה יותר, השמן יוצא ממנה בזווית אחרת ופוגע פחות חזק בלהבי הסטטור. הסטטור עדיין נעול, אבל הגברת המומנט יורדת בהדרגה מפי 2.2 לפי 1. בגרף: הקו האדום יורד והקו הכתום מתקרב לאפור.' },
    { name: 'נקודת הצימוד', nick: 'הסטטור משתחרר', list: 'צימוד', short: 'צימוד', key: 'הסטטור מסתובב חופשי', color: C.cpl,
      text: 'יחס המהירויות הגיע לכ־0.87. עכשיו השמן פוגע בלהבי הסטטור מהגב שלהם ודוחף אותו קדימה, בכיוון הסיבוב. המצמד החד־כיווני משתחרר, והסטטור מסתובב חופשי עם השמן. אין יותר הגברת מומנט: הממיר עובד כמצמד הידראולי (פי 1). עדיין יש החלקה של כ־10%, והיא הופכת לחום בשמן ולבזבוז דלק.' },
    { name: 'מצמד הגישור סגור', nick: 'TCC: אפס החלקה', list: 'נעילה', short: 'נעילה', key: 'המנוע והתיבה כאחד', color: C.lock,
      text: 'במהירות שיוט יחידת הבקרה של התיבה (TCM) מפעילה את סולנואיד מצמד הגישור (TCC, Torque Converter Clutch). לחץ שמן דוחף את לוחית הגישור אל המכסה הקדמי, והמכסה (המנוע) והטורבינה (התיבה) מסתובבים יחד. סל"ד המנוע יורד מעט בלי שהמהירות משתנה, ההחלקה יורדת ל־0, והשמן מפסיק להתחמם. אם המחשב רואה שעדיין יש הפרש סל"ד אחרי שפיקד נעילה, הוא רושם P0741 ומדליק את נורית MIL.' },
  ],
  instances: { count: 1, label: 'ממיר', short: 'ממיר', offset: [0] },
  driver: {
    inputLabel: 'דוושת הגז',
    inputHint: 'יותר גז = מומנט מנוע גדול יותר וסל"ד עצירה (Stall) גבוה יותר. בחרו גם תקלה בכפתורים, ועקבו אחרי הסל"ד, ההחלקה וההגברה.',
    input: 0.7,
    start: thrOf(0.7),
    target: (x) => thrOf(x),
    inputFormat: (x) => `${Math.round(thrOf(x) * 100)}%`,
    inertia: 3,
    degPerSec: () => DEG_PER_S,
  },
  actions: [
    { label: 'ממיר תקין', run: () => setFault('ok', 0) },
    { label: 'תקלה: מצמד הגישור לא ננעל (P0741)', run: () => setFault('tcc', 1) },
    { label: 'תקלה: המצבט של הסטטור מחליק', run: () => setFault('stator', 2) },
  ],
  speeds: [4, 2, 1],
  speed: 1,
  gauge: { max: 250, red: null, minor: 10, major: 50, tick: (v) => (v / 100).toFixed(1), label: 'הגברת מומנט ×', unit: '×',
    value: (s) => stateAt(s.phi[0]).tr * 100, readout: (v) => `×${(v / 100).toFixed(2)}` },
  chart: {
    label: 'סל"ד, הגברת מומנט ומצמד הגישור',
    aria: 'גרף סל"ד המנוע, סל"ד הטורבינה, הגברת המומנט ופיקוד מצמד הגישור לאורך זינוק אחד. גררו כדי לזוז בזמן',
    note: 'גררו על הגרף כדי לזוז בזמן. האפור הוא סל"ד המנוע (המשאבה) והכתום הוא סל"ד הטורבינה (גל הכניסה לתיבה). המרחק ביניהם הוא ההחלקה. האדום הוא הגברת המומנט: הוא גבוה רק כל עוד הסטטור נעול (התחום המוצלל). הירוק הוא פיקוד מצמד הגישור. בתקלת P0741 הקווים האפור והכתום לא נפגשים גם אחרי הפיקוד.',
    lift: {
      range: [0, 1],
      tick: 36,
      tickLabel: (d) => `${Math.round(d / DEG_PER_S)}`,
      labelAt: 330,
      first: { label: 'זמן (שניות)' },
      shade: { color: C.stall, label: 'סטטור נעול', spans: [[0, B2]] },
      marks: [{ at: B1, label: 'בלם' }, { at: B2, label: 'צימוד' }, { at: B3, label: 'TCC' }],
      curves: [
        { label: 'מנוע', color: C.ne, dash: [6, 4], f: (t) => 0.04 + 0.8 * stateAt(Math.min(t, 359.9)).ne / 3000, labelAt: 30 },
        { label: 'טורבינה', color: C.nt, dash: [], f: (t) => 0.04 + 0.8 * stateAt(Math.min(t, 359.9)).nt / 3000, labelAt: 150 },
        { label: 'הגברה', color: C.tr, dash: [2, 3], f: (t) => 0.04 + 0.8 * (stateAt(Math.min(t, 359.9)).tr - 1) / 1.4, labelAt: 95 },
        { label: 'TCC', color: C.tcc, dash: [], f: (t) => 0.02 + 0.25 * stateAt(Math.min(t, 359.9)).tcc, labelAt: 320 },
      ],
    },
  },
  layers: [{ key: 'casing', label: 'בית הממיר', on: true }, { key: 'flow', label: 'זרימת השמן', on: true }],
  view: { target: [-0.2, -0.22, 0], dir: [1.1, 1.4, 5], radius: 1.05, radiusCompact: 1.35, radiusFigure: 0.98, minDist: 3, maxDist: 20,
    box: [[-1.3, -1, -1], [0.85, 1, 1]] },
  // התוויות שמוצגות בטלפון: בכל שלב רק אלה שמדברים עליהן. לוח התוויות קורא את הרשימה בכל ציור
  get compactCallouts() { const s = globalThis.__sheet; return LABELS[s ? s.api.phaseOf(s.state.phi[s.state.focus]) : 0]; },
  keyStates: [
    { at: 30, label: 'עצירה בהילוך' },
    { at: 120, label: 'האצה' },
    { at: 235, label: 'נקודת הצימוד' },
    { at: 320, label: 'מצמד הגישור סגור' },
  ],
  formula: ({ s }) => {
    const r = stateAt(s.phi[0]);
    return { html: `<span dir="ltr" class="formula">SR = n<sub>T</sub> / n<sub>P</sub> = ${Math.round(r.nt)} / ${Math.round(r.ne)} = ${r.sr.toFixed(2)} · s = ${r.slipPct.toFixed(0)}% · M<sub>out</sub> = ${r.tr.toFixed(2)} × ${r.Te} = ${Math.round(r.out)} N·m</span>` };
  },

  build(kit) {
    const { THREE, part, ghost, toon, M, xCyl, stream, scene, markLine, axialMark, markMat, MARK_HEX, gearGeometry } = kit;
    const root = new THREE.Group();
    scene.add(root);
    const R = 0.55, r = 0.22, rc = 0.45 * r;     // מרכז הטבעת, רדיוס החתך, רדיוס הליבה

    /** פרופיל חצי טבעת סביב ציר X (side −1 = צד המשאבה, +1 = צד הטורבינה) */
    const shellGeo = (side, rad) => {
      const pts = [];
      for (let k = 0; k <= 24; k++) { const a = (k / 24) * Math.PI; pts.push(new THREE.Vector2(R - rad * Math.cos(a), side * rad * Math.sin(a))); }
      return new THREE.LatheGeometry(pts, 48).rotateZ(-Math.PI / 2);
    };
    /** להב: חצי טבעת במישור (x, רדיוס) בין הקליפה לליבה */
    const bladeGeo = (side) => {
      const s = new THREE.Shape();
      const a0 = side < 0 ? Math.PI / 2 : -Math.PI / 2, a1 = side < 0 ? 1.5 * Math.PI : Math.PI / 2;
      s.absarc(0, R, r - 0.01, a0, a1, false);
      s.absarc(0, R, rc, a1, a0, true);
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false, curveSegments: 10 });
      g.translate(side * 0.012, 0, -0.006);
      return g;
    };
    function wheel(side, count, mat) {
      const g = new THREE.Group();
      const bg = bladeGeo(side);
      // להב אחד אדום: סימן הסיבוב של הגלגל
      for (let k = 0; k < count; k++) { const b = part(bg, k === 0 ? markMat(MARK_HEX) : mat, { edges: 40 }); b.rotation.x = (k / count) * Math.PI * 2; g.add(b); }
      const core = part(new THREE.TorusGeometry(R, 0.012, 8, 64).rotateY(Math.PI / 2), mat, { edges: false });
      core.position.x = side * rc * 0.7;
      g.add(core);
      return g;
    }

    /* ---------- משאבה (מחוברת לבית ולמנוע) ---------- */
    const pump = wheel(-1, 18, toon('#a9c1df'));
    const pumpShell = ghost(shellGeo(-1, r + 0.015), 40);
    pump.add(pumpShell);
    const pumpHub = part(xCyl(0.17, 0.42, 32), toon('#a9c1df'));
    pumpHub.position.x = -0.42;
    pump.add(pumpHub);
    const pumpDisk = part(new THREE.CylinderGeometry(R - r, R - r, 0.02, 40, 1, false).rotateZ(Math.PI / 2), toon('#a9c1df'), { edges: 40 });
    pumpDisk.position.x = -0.22;
    pump.add(pumpDisk);
    const pdMark = markLine(0.2, 0.12, { width: 0.08, depth: 0.03 }); pdMark.position.x = -0.22; pump.add(pdMark);
    const phMark = axialMark(0.17, 0.3, { width: 0.12 }); phMark.position.x = -0.45; pump.add(phMark);
    root.add(pump);

    /* ---------- טורבינה (מחוברת לגל הכניסה של התיבה) ---------- */
    const TURB = toon('#e7c08a');
    const turb = wheel(1, 16, TURB);
    turb.add(ghost(shellGeo(1, r + 0.015), 40));
    const tHub = part(new THREE.CylinderGeometry(R - 0.05, R - 0.05, 0.025, 40).rotateZ(Math.PI / 2), TURB, { edges: 40 });
    tHub.position.x = 0.245;
    turb.add(tHub);
    const shaft = part(xCyl(0.07, 1.55, 24), M.steel);
    shaft.position.x = -0.5;
    turb.add(shaft);
    const smk = axialMark(0.07, 0.4, { width: 0.075 }); smk.position.x = -1.03; turb.add(smk);
    root.add(turb);

    /* ---------- מצמד הגישור: לוחית עם רפידה, מסתובבת עם הטורבינה ---------- */
    const lockG = new THREE.Group();
    const ann = (r0, r1, d) => { const s = new THREE.Shape(); s.absarc(0, 0, r1, 0, Math.PI * 2, false); const hl = new THREE.Path(); hl.absarc(0, 0, r0, 0, Math.PI * 2, true); s.holes.push(hl); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 48 }); g.rotateY(Math.PI / 2); return g; };
    const piston = part(ann(0.1, 0.78, 0.022), M.alloy, { edges: 40 });
    lockG.add(piston);
    const LINING = toon('#c08a5a');
    const lining = part(ann(0.6, 0.77, 0.012), LINING, { edges: 40 });
    lining.position.x = 0.022;
    lockG.add(lining);
    const lmk = markLine(0.43, 0.15, { width: 0.09, depth: 0.034 }); lmk.position.x = 0.011; lockG.add(lmk);
    root.add(lockG);

    /* ---------- סטטור על מצמד חד־כיווני ---------- */
    const statorG = new THREE.Group();
    const ST = toon('#b9d9a8');
    const sBlade = new THREE.BoxGeometry(0.085, r - rc - 0.02, 0.012);
    for (let k = 0; k < 13; k++) {
      const arm = new THREE.Group();
      const b = part(sBlade, k === 0 ? markMat(MARK_HEX) : ST, { edges: 40 });   // להב אחד אדום
      b.position.y = R - (r + rc) / 2;
      b.rotation.y = 0.65;
      arm.add(b);
      arm.rotation.x = (k / 13) * Math.PI * 2;
      statorG.add(arm);
    }
    const sRing = part(new THREE.CylinderGeometry(R - r + 0.005, R - r + 0.005, 0.07, 40, 1, true).rotateZ(Math.PI / 2), ST, { edges: 40 });
    statorG.add(sRing);
    const outerRace = part(ann(0.21, R - r, 0.05), ST, { edges: 40 });
    outerRace.position.x = -0.025;
    statorG.add(outerRace);
    root.add(statorG);
    // גופי הנעילה (גלילים) והמסלול הפנימי: המסלול הפנימי מחובר לצינור תמיכה קבוע בבית התיבה
    const ROLL = toon('#f5c542');
    const rollers = new THREE.Group();
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      const c = part(xCyl(0.022, 0.1, 12), ROLL, { edges: false });
      c.position.set(0, 0.19 * Math.cos(a), 0.19 * Math.sin(a));
      rollers.add(c);
    }
    root.add(rollers);
    const innerRace = part(ann(0.105, 0.165, 0.06), M.dark, { edges: 40 });
    innerRace.position.x = -0.03;
    root.add(innerRace);
    const support = part(xCyl(0.105, 0.75, 24, true), M.dark, { edges: false });
    support.position.x = -0.42;
    root.add(support);

    /* ---------- בית: מכסה קדמי, לוח גמיש עם גלגל שיניים, קצה גל הארכובה ---------- */
    const casing = new THREE.Group();
    const front = ghost(new THREE.LatheGeometry([new THREE.Vector2(R + r + 0.04, -0.02), new THREE.Vector2(R + r + 0.05, 0.3), new THREE.Vector2(0.8, 0.4), new THREE.Vector2(0.12, 0.42)], 48).rotateZ(-Math.PI / 2), 40);
    casing.add(front);
    const rearC = ghost(new THREE.LatheGeometry([new THREE.Vector2(0.19, -0.25), new THREE.Vector2(R - r, -0.25), new THREE.Vector2(R + r + 0.04, -0.03)], 48).rotateZ(-Math.PI / 2), 40);
    casing.add(rearC);
    root.add(casing);
    const engineG = new THREE.Group();
    const flex = ghost(gearGeometry(0.95, 60, 0.03, 0.12, 0.03), 20);
    flex.position.x = 0.5;
    casing.add(flex);
    const crank = part(xCyl(0.13, 0.3, 24), M.steel);
    crank.position.x = 0.66;
    engineG.add(crank);
    const cmk = axialMark(0.13, 0.24, { width: 0.1 }); cmk.position.x = 0.68; engineG.add(cmk);
    root.add(engineG);

    /* ---------- שמן: מעגל סגור משאבה ← טורבינה ← סטטור ← משאבה ---------- */
    const flow = new THREE.Group();
    root.add(flow);
    const rp = (r + rc) / 2;
    const loops = [15, 105, 195, 285].map((a0) => {
      const pts = [];
      for (let k = 0; k <= 28; k++) {
        const psi = (k / 28) * Math.PI * 2;
        const x = -rp * Math.sin(psi), rho = R - rp * Math.cos(psi);
        const phi = (a0 + 14 * Math.sin(psi)) * D2R;
        pts.push(new THREE.Vector3(x, rho * Math.cos(phi), rho * Math.sin(phi)));
      }
      const s = stream(pts, new THREE.Color(C.oil), { count: 22, size: 5, parent: flow });
      s.mat.opacity = 0.95;
      return s;
    });

    /* ---------- pose ---------- */
    let last = null, aP = 0, aT = 0, aS = 0;
    const SG = new THREE.Color('#b9d9a8'), SLOCK = new THREE.Color('#e5482f');
    const LIN0 = new THREE.Color('#c08a5a'), LIN1 = new THREE.Color('#f5c542');
    function pose(theta, dt, state) {
      if (state) thr = state.rate;
      const st = stateAt(theta);
      const step = last == null || Math.abs(theta - last) > 180 ? 0 : theta - last;
      last = theta;
      const K = 0.012 * D2R;      // סיבוב איטי ונראה לעין: לא בקנה מידה אמיתי
      aP += step * st.ne * K;
      aT += step * st.nt * K;
      aS += step * st.ns * K;
      pump.rotation.x = aP;
      engineG.rotation.x = aP;
      casing.rotation.x = aP;
      turb.rotation.x = aT;
      lockG.rotation.x = aT;
      statorG.rotation.x = aS;
      rollers.rotation.x = aS * 0.5;
      // מצמד הגישור נדחף אל המכסה הקדמי
      const gap = fault === 'tcc' ? 0.035 - 0.02 * st.tcc : 0.035 * (1 - st.tcc);
      lockG.position.x = 0.335 - gap + 0.035;
      LINING.color.copy(LIN0).lerp(LIN1, st.lockedTcc ? 1 : fault === 'tcc' ? 0.4 * st.tcc : st.tcc * 0.6);
      ST.color.copy(st.freeSt ? SG : SLOCK).lerp(SG, st.freeSt ? 0 : 0.1);   // נעול: אדום ברור, כמו בהסבר הקולי ובתרשים
      ROLL.color.set(st.freeSt ? '#c3ccd8' : '#f5c542');
      // הזרימה במעגל תלויה בהחלקה. כל השמן גם מסתובב עם היחידה
      const vortex = 0.0012 * (st.ne - st.nt) / 300 + 0.0003 * (1 - st.sr);
      loops.forEach((s) => s.advance(Math.abs(step) * vortex));
      flow.rotation.x = (aP + aT) / 2;
    }

    const free = (st) => (st.freeSt ? { text: st.ns < 0 ? 'מסתובב הפוך: המצבט מחליק!' : 'מסתובב חופשי', cls: st.ns < 0 ? 'hot' : '' } : { text: 'נעול על המצבט', cls: 'on' });
    return {
      root,
      pose,
      setLayer(key, on) {
        if (key === 'casing') { casing.visible = on; pumpShell.visible = on; }
        if (key === 'flow') flow.visible = on;
      },
      callouts: [
        { n: 1, name: 'משאבה (Impeller): מסתובבת עם המנוע', short: 'משאבה', at: (v) => v.set(-0.12, R + 0.16, 0.06) },
        { n: 2, name: 'טורבינה (Turbine): מסובבת את התיבה', short: 'טורבינה', at: (v) => v.set(0.12, R + 0.16, -0.06) },
        { n: 3, name: 'סטטור (Stator)', short: 'סטטור', at: (v) => v.set(0, 0, R - (r + rc) / 2 + 0.02) },
        { n: 4, name: 'מצמד חד־כיווני (מצבט חופשי)', short: 'מצמד חד־כיווני', at: (v) => v.set(0.05, -0.19, 0) },
        { n: 5, name: 'מצמד גישור (TCC, Torque Converter Clutch)', short: 'מצמד גישור', at: (v) => v.set(0.36, 0.7, 0) },
        { n: 6, name: 'מכסה קדמי: מחובר למשאבה', short: 'מכסה קדמי', at: (v) => v.set(0.4, 0.45, 0.25) },
        { n: 7, name: 'מהמנוע: לוח גמיש וגלגל שיניים', short: 'מהמנוע', at: (v) => v.set(0.5, -0.9, 0.2) },
        { n: 8, name: 'גל הכניסה לתיבה', short: 'גל הכניסה', at: (v) => v.set(-1.15, 0.07, 0) },
        { n: 9, name: 'צינור תמיכה קבוע של הסטטור', short: 'תמיכת הסטטור', at: (v) => v.set(-0.75, -0.1, 0.03) },
        { n: 10, name: 'צוואר המשאבה: מניע את משאבת השמן', short: 'צוואר המשאבה', at: (v) => v.set(-0.5, 0.17, 0) },
        { n: 11, name: 'שמן ATF במעגל', short: 'שמן ATF', at: (v) => v.set(-0.08, -(R + 0.09), 0.05) },
      ],
      readouts: [
        { label: 'זמן', value: ({ phi }) => `${(phi / DEG_PER_S).toFixed(1)} מתוך 10 שניות` },
        { label: 'סל"ד המנוע (משאבה)', value: ({ phi }) => `${Math.round(stateAt(phi).ne / 10) * 10}` },
        { label: 'סל"ד הטורבינה (גל הכניסה)', value: ({ phi }) => `${Math.round(stateAt(phi).nt / 10) * 10}` },
        { label: 'יחס מהירויות (טורבינה חלקי משאבה)', value: ({ phi }) => stateAt(phi).sr.toFixed(2) },
        { label: 'החלקה', value: ({ phi }) => { const st = stateAt(phi); return { text: `${st.slipPct.toFixed(0)}% (${Math.round((st.ne - st.nt) / 10) * 10} סל"ד)`, cls: st.slipPct < 0.5 ? 'on' : st.p0741 ? 'hot' : '' }; } },
        { label: 'הגברת מומנט', value: ({ phi }) => { const st = stateAt(phi); return `×${st.tr.toFixed(2)}: ${Math.round(st.out)} N·m מתוך ${st.Te}`; } },
        { label: 'סטטור', value: ({ phi }) => free(stateAt(phi)) },
        { label: 'מצמד הגישור (TCC)', value: ({ phi }) => { const st = stateAt(phi); if (st.t < B3) return 'פתוח'; if (st.p0741) return { text: 'פיקוד נעילה, אבל מחליק', cls: 'hot' }; return st.lockedTcc ? { text: 'נעול', cls: 'on' } : 'נסגר…'; } },
        { label: 'נצילות הממיר', value: ({ phi }) => { const st = stateAt(phi); return `${Math.round(st.eff * 100)}%`; } },
        { label: 'מהירות הרכב', value: ({ phi }) => `${Math.round(stateAt(phi).kmh)} קמ"ש` },
        { label: 'קוד תקלה', value: ({ phi }) => (stateAt(phi).p0741 ? { text: 'P0741: TCC Performance / Stuck Off', cls: 'hot' } : 'אין') },
      ],
    };
  },
};

export { stateAt, setFault, B1, B2, B3, SRC, TR0 };
