/* =========================================================================
   מנגנון: מתלה אחורי עם קפיצי עלים בטנדר 4x4 (סרן קשיח, שאקל, ברגי U, בולמי זעזועים).
   כתוב במבנה של מנגנוני Inkworks (רישיון MIT), לאתר מוטיטק.

   המשתנה היחיד: theta = זמן במחזור (10° לשנייה, מחזור של 36 שניות):
     0–100   הרכבה: הסרן, קפיצי העלים, השאקלים, ברגי ה־U, הפלטה והאומים, הבולמים והגלגלים
     100–180 מהמורה: שני הגלגלים עולים ויורדים, התנודה דועכת
     180–260 פיתול הסרן: גלגל אחד עולה והשני יורד
     260–360 עומס במטען (F = k · x), ובסוף פירוק כדי להתחיל מחדש
   יחידות: מטרים. ציר X לאורך הרכב (החזית ב־X שלילי), Y למעלה, Z לרוחב (Z חיובי = צד שמאל).
   הקפיץ הוא קשת מעגלית שאורכה קבוע. כשהקשת מתיישרת המרחק בין העיניים גדל, והשאקל מתנדנד.
   ========================================================================= */
import { mod, clamp01, smooth, D2R } from 'inkworks/kit.js';

const DEG_PER_S = 10;
const K = 80;                         // קשיחות כל קפיץ, N/mm
const F0 = 3.4;                       // הכוח בכל קפיץ ברכב ריק, kN
const G = 9.81;
const mOf = (x) => 1000 * x;          // המסה בארגז, ק"ג

/* ---------- גאומטריה ---------- */
const ZS = 0.5;                       // מרחק הקפיץ ממרכז הרכב
const RAIL_Y = 0.72, RAIL_H = 0.14;   // קורות השלדה
const XF = -0.65, YE = 0.52;          // ציר העין הקדמית
const SHT = [0.72, 0.57], SHL = 0.1;  // ציר השאקל העליון, אורך השאקל
const BETA0 = 20 * D2R;               // זווית השאקל במצב סטטי
const H0 = 0.085, H_MIN = 0.004;      // שקיעת הקשת במצב סטטי
const RE = 0.026;                     // העלה הראשי עובר מתחת למרכז העין
const T = 0.011, NL = 5, W = 0.065;   // עובי עלה, מספר עלים, רוחב
const LEN = [0, 1.12, 0.9, 0.68, 0.46];
const R_TUBE = 0.045, PAD = 0.065;    // רדיוס צינור הסרן, מהעלה העליון למרכז הצינור
const R_WHEEL = 0.36, Z_WHEEL = 0.82;

const arcLen = (c, h) => { const R = (c * c + h * h) / (2 * h); return 2 * R * Math.asin(Math.min(1, c / R)); };
const E2S = [SHT[0] - SHL * Math.sin(BETA0), SHT[1] - SHL * Math.cos(BETA0)];
const C0 = Math.hypot(E2S[0] - XF, E2S[1] - YE);
const S0 = arcLen(C0 / 2, H0);        // אורך העלה הראשי בין העיניים (קבוע)
LEN[0] = S0;
function chordFor(h) { let C = C0; for (let i = 0; i < 8; i++) C -= arcLen(C / 2, h) - S0; return C; }
/** העין האחורית: חיתוך של מעגל סביב העין הקדמית (רדיוס = המיתר) ומעגל סביב ציר השאקל. */
function rearEye(C) {
  const dx = SHT[0] - XF, dy = SHT[1] - YE, d = Math.hypot(dx, dy);
  const a = (C * C - SHL * SHL + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, C * C - a * a));
  const bx = XF + (a * dx) / d, by = YE + (a * dy) / d;
  const p1 = [bx + (hh * dy) / d, by - (hh * dx) / d], p2 = [bx - (hh * dy) / d, by + (hh * dx) / d];
  return p1[1] < p2[1] ? p1 : p2;
}
function springAt(h) {
  const C = chordFor(h), E2 = rearEye(C);
  const tx = (E2[0] - XF) / C, ty = (E2[1] - YE) / C, nx = ty, ny = -tx;
  const mx = (XF + E2[0]) / 2, my = (YE + E2[1]) / 2 - RE;
  const R = (C * C / 4 + h * h) / (2 * h);
  return { h, C, E2, tx, ty, nx, ny, R, ox: mx - nx * (R - h), oy: my - ny * (R - h), px: mx + nx * h, py: my + ny * h };
}
const SP0 = springAt(H0);
const YC0 = SP0.py;                                   // מרכז הקפיץ במצב סטטי
const AX_OFF = T / 2 + PAD;                           // ממרכז העלה הראשי למרכז צינור הסרן
const BS_GAP = 0.0625;                                // מרווח עד עוצר המהלך
const BS_Y = YC0 + AX_OFF + R_TUBE + BS_GAP;          // תחתית עוצר המהלך
function solveSpring(yT, h0) {
  let h = h0;
  for (let i = 0; i < 12; i++) { const sp = springAt(h); const err = sp.py - yT; if (Math.abs(err) < 1e-7) break; h = Math.max(H_MIN, h + err); }
  return springAt(h);
}

/* ---------- התנועה לאורך המחזור ---------- */
function travel(phi) {
  if (phi >= 105 && phi < 175) { const t = (phi - 105) / 70, u = 0.095 * Math.exp(-2.6 * t) * Math.sin(3 * Math.PI * t); return [u, u]; }
  if (phi >= 185 && phi < 255) { const u = 0.04 * Math.sin((2 * Math.PI * (phi - 185)) / 70); return [u, -u]; }
  return [0, 0];
}
const loadF = (phi) => smooth(265, 285, phi) * (1 - smooth(322, 340, phi));
const xLoad = (phi, m) => (loadF(phi) * m * G) / 2 / K / 1000;   // שקיעה מהעומס, מטרים
const apart = (phi) => smooth(346, 359, phi);                     // פירוק בסוף המחזור
const stage = (a, b, phi) => Math.min(smooth(a, b, phi), 1 - apart(phi));
const wheelsOn = (phi) => stage(82, 96, phi);
function comp(phi, m) { const [uL, uR] = travel(phi), x = xLoad(phi, m); return [uL + x, uR + x]; }
const forceOf = (phi, c) => wheelsOn(phi) * F0 + 80 * c + (c > BS_GAP ? 400 * (c - BS_GAP) : 0);
let curM = mOf(0.5);

const C = { asm: '#0d9488', bump: '#2563eb', twist: '#7c3aed', load: '#d97706', L: '#2563eb', R: '#dc2626' };
const STEPS = [[12, 'הסרן נכנס'], [28, 'קפיצי העלים'], [48, 'השאקלים'], [56, 'ברגי U'], [65, 'פלטה ואומים'], [72, 'בולמי הזעזועים'], [82, 'הגלגלים'], [96, 'המתלה מורכב']];
const mm = (x) => `${x >= 0 ? '+' : '−'}${Math.abs(Math.round(x * 1000))} mm`;

const LABELS = [[1, 2, 3, 4], [5, 7, 6, 9, 10], [7, 8, 6, 10], [1, 5, 12, 11]];

export default {
  id: 'leaf3d',
  meta: {
    pageTitle: 'מתלה קפיצי עלים בתלת־ממד: סרן אחורי של טנדר',
    fig: 'איור 06',
    caption: 'מתלה אחורי של טנדר 4x4: קפיצי עלים, שאקל, ברגי U וסרן קשיח · מבט מאחור ומהצד',
    title: 'איך קפיץ עלים <em>נושא ומוביל</em> את הסרן',
    lede: 'קפיץ העלים נושא את המשקל וגם מחזיק את הסרן במקום. כשהוא מתיישר הוא מתארך, והשאקל מתנדנד כדי לאפשר את זה.',
    titleBlock: { title: 'מתלה קפיצי עלים', dwg: 'LS-97006', scale: 'ללא קנה מידה' },
    alt: 'מודל תלת־ממדי של מתלה אחורי בטנדר: שני קפיצי עלים תלויים בתושבת קדמית ובשאקל אחורי מתחת לקורות השלדה, סרן קשיח עם דיפרנציאל שמהודק לקפיצים בברגי U, בולמי זעזועים, עוצרי מהלך וגלגלים',
    layout: 'sheet',
  },
  strings: {
    prevAria: 'חזרה לשלב הקודם', nextAria: 'מעבר לשלב הבא', stepping: 'עובר שלב',
    prev: 'שלב קודם', next: 'שלב הבא',
    time: 'זמן במחזור',
    valueText: (phase, deg) => `${phase}, שנייה ${Math.round(deg / DEG_PER_S)}`,
    chartAria: 'גרף מהלך הגלגלים לאורך המחזור: כיווץ למעלה, התארכות למטה. גררו כדי לזוז בזמן',
  },
  cycle: 360,
  start: 108,
  bounds: () => [0, 100, 180, 260],
  phases: [
    { name: 'הרכבה', nick: 'מחלקים למתלה', list: 'הרכבה', short: 'הרכבה', key: 'סדר ההרכבה', color: C.asm,
      text: 'מרכיבים את המתלה האחורי של טנדר 4x4 (הנעה בארבעה גלגלים). קודם הסרן הקשיח (Solid Axle) עם הדיפרנציאל. אחר כך קפיצי העלים: העין הקדמית נתלית בתושבת הקדמית, והעין האחורית בשאקל (Shackle), תושבת קצרה שמתנדנדת. ברגי ה־U מהדקים את הקפיץ לסרן עם פלטת הידוק ואומים, והבורג המרכזי מחזיק את העלים יחד. בסוף מרכיבים את בולמי הזעזועים ואת הגלגלים.' },
    { name: 'מהמורה', nick: 'הקפיץ מתיישר ומתארך', list: 'מהמורה', short: 'מהמורה', key: 'השאקל מתנדנד', color: C.bump,
      text: 'הגלגלים עולים על מהמורה. הקפיץ מתיישר, ולכן המרחק בין העיניים גדל, והשאקל מתנדנד אחורה כדי לאפשר את זה. בשיא המהלך הסרן נוגע בעוצר המהלך (Bump Stop) מגומי. אחרי המכה בולם הזעזועים הופך את אנרגיית התנודה לחום, והתנודה דועכת אחרי פעם־פעמיים. גם החיכוך בין העלים מרסן מעט.' },
    { name: 'פיתול הסרן', nick: 'גלגל אחד עולה, השני יורד', list: 'פיתול', short: 'פיתול', key: 'הסרן נוטה', color: C.twist,
      text: 'בשטח גלגל אחד עולה על אבן, והשני יורד לבור. בסרן קשיח שני הגלגלים מחוברים, ולכן כל הסרן נוטה: קפיץ אחד מתכווץ והשני מתארך, ושני הגלגלים נשארים על הקרקע. זה היתרון של סרן קשיח עם קפיצי עלים: מהלך גדול וחוזק רב. החיסרון: מכה בגלגל אחד עוברת גם לגלגל השני.' },
    { name: 'עומס במטען', nick: 'F = k · x', list: 'עומס', short: 'עומס', key: 'הקפיץ מתכווץ', color: C.load,
      text: 'מעמיסים מטען בארגז. כל קפיץ נושא חצי מהמשקל ומתכווץ לפי F = k · x. הקשיחות k של כל קפיץ כאן היא 80 N/mm (ניוטון למילימטר). השלדה יורדת, והגלגלים נשארים על הקרקע. שנו במחוון את המסה ובדקו כמה הקפיץ מתכווץ. בסוף המחזור החלקים מתפרקים, וההרכבה מתחילה מחדש.' },
  ],
  instances: { count: 1, label: 'מתלה', short: 'מתלה', offset: [0] },
  driver: {
    inputLabel: 'מסה בארגז',
    inputHint: 'כמה מטען מעמיסים בארגז, מ־0 עד 1000 ק"ג. בשלב "עומס במטען" כל קפיץ נושא חצי מהמשקל, ומתכווץ לפי x = F / k.',
    input: 0.5,
    start: mOf(0.5),
    target: (x) => mOf(x),
    inputFormat: (x) => `${Math.round(mOf(x) / 10) * 10} ק"ג`,
    inertia: 3,
    degPerSec: () => DEG_PER_S,
  },
  speeds: [4, 2, 1],
  speed: 1,
  gauge: { max: 10, minor: 0.5, major: 2, tick: (v) => v, label: 'כוח בקפיץ השמאלי', unit: 'kN',
    value: (s) => { const phi = mod(s.theta, 360); return forceOf(phi, comp(phi, s.rate)[0]); }, readout: (v) => v.toFixed(1) },
  chart: {
    label: 'מהלך הגלגלים',
    aria: 'גרף מהלך הגלגלים לאורך המחזור: כיווץ למעלה, התארכות למטה. גררו כדי לזוז בזמן',
    note: 'גררו על הגרף כדי לזוז בזמן. מעל קו האפס הקפיץ מתכווץ (הגלגל עולה או המטען מכביד), ומתחתיו הקפיץ מתארך.',
    lift: {
      range: [-1, 1],
      tick: 60,
      tickLabel: (d) => `${Math.round(d / DEG_PER_S)}`,
      zeroLabel: 'מצב סטטי',
      labelAt: 30,
      first: { label: 'כיווץ (מתחת לקו: התארכות)' },
      curves: [
        { label: 'גלגל שמאל', color: C.L, dash: [], f: (t) => comp(t, curM)[0] / 0.08, labelAt: 118 },
        { label: 'גלגל ימין', color: C.R, dash: [6, 4], f: (t) => comp(t, curM)[1] / 0.08, labelAt: 232 },
      ],
    },
  },
  layers: [{ key: 'bed', label: 'ארגז', on: true }, { key: 'wheels', label: 'גלגלים', on: true }],
  view: { target: [0.05, 0.45, 0.1], dir: [2.4, 0.75, 3.7], radius: 0.8, radiusCompact: 1.45, radiusFigure: 0.55, minDist: 3, maxDist: 20,
    box: [[-1.05, 0.08, -1.0], [1.18, 0.98, 1.05]] },
  // התוויות שמוצגות בטלפון: בכל שלב רק אלה שמדברים עליהן. לוח התוויות קורא את הרשימה בכל ציור
  get compactCallouts() { const s = globalThis.__sheet; return LABELS[s ? s.api.phaseOf(s.state.phi[s.state.focus]) : 0]; },
  keyStates: [
    { at: 40, label: 'קפיצי העלים נכנסים' },
    { at: 115, label: 'הגלגלים על המהמורה' },
    { at: 203, label: 'פיתול הסרן' },
    { at: 300, label: 'עומס במטען' },
  ],
  formula: ({ s }) => {
    const m = Math.round(s.rate / 10) * 10, x = (m * G) / 2 / K;
    return { m, html: `<span dir="ltr" class="formula">x = F / k = (m · g / 2) / k = (${m} · 9.81 / 2) / 80 = ${x.toFixed(1)} mm <bdi>(לכל קפיץ)</bdi></span>` };
  },

  build(kit) {
    const { THREE, part, ghost, toon, M, scene } = kit;
    const root = new THREE.Group();
    scene.add(root);
    const rig = new THREE.Group();          // כל המתלה והשלדה: יורדים יחד כשמעמיסים
    root.add(rig);
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const zCyl = (r, len, seg = 24) => new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2);
    const xCylG = (r, len, seg = 24) => new THREE.CylinderGeometry(r, r, len, seg).rotateZ(Math.PI / 2);
    const noCull = (o) => o.traverse((c) => { c.frustumCulled = false; });
    const SIDES = [1, -1];

    /* ---------- שלדה, תושבות, עוצרי מהלך, ארגז ---------- */
    const railMat = toon('#a3acba');
    for (const s of SIDES) {
      const rail = part(new THREE.BoxGeometry(2.1, RAIL_H, 0.05), railMat);
      rail.position.set(0.05, RAIL_Y, s * ZS);
      rig.add(rail);
      for (const dz of [-1, 1]) {
        const hf = part(new THREE.BoxGeometry(0.075, 0.17, 0.008), M.dark);
        hf.position.set(XF, YE + 0.06, s * ZS + dz * (W / 2 + 0.006));
        rig.add(hf);
        const hr = part(new THREE.BoxGeometry(0.06, 0.12, 0.008), M.dark);
        hr.position.set(SHT[0], SHT[1] + 0.045, s * ZS + dz * (W / 2 + 0.006));
        rig.add(hr);
      }
      const pinF = part(zCyl(0.009, W + 0.04), M.steel, { edges: false });
      pinF.position.set(XF, YE, s * ZS);
      rig.add(pinF);
      // עוצר המהלך: תושבת וגומי מעל צינור הסרן
      const bsb = part(new THREE.BoxGeometry(0.07, RAIL_Y - RAIL_H / 2 - BS_Y - 0.055, 0.06), M.dark);
      bsb.position.set(0.02, (RAIL_Y - RAIL_H / 2 + BS_Y + 0.055) / 2, s * ZS);
      rig.add(bsb);
    }
    const bumps = SIDES.map((s) => {
      const g = new THREE.Group();
      g.position.set(0.02, BS_Y + 0.055, s * ZS);
      const rub = part(new THREE.CylinderGeometry(0.022, 0.03, 0.055, 18).translate(0, -0.0275, 0), toon('#374151'));
      g.add(rub);
      rig.add(g);
      return g;
    });
    const cross = part(new THREE.BoxGeometry(0.06, 0.1, 2 * ZS - 0.05), railMat);
    cross.position.set(0.3, RAIL_Y, 0);
    rig.add(cross);
    const bed = new THREE.Group();
    bed.add(ghost(new THREE.BoxGeometry(2.1, 0.16, 1.52).translate(0.08, RAIL_Y + 0.08 + 0.08, 0)));
    rig.add(bed);
    const crate = part(new THREE.BoxGeometry(0.36, 0.36, 0.36), toon('#c8a26b'));
    rig.add(crate);
    const BED_Y = RAIL_Y + 0.08;

    /* ---------- קפיצי העלים (מתעקמים בכל פריים) ---------- */
    const leafMats = [toon('#4b5563'), toon('#5b6474'), toon('#4b5563'), toon('#5b6474'), toon('#4b5563')];
    const springs = SIDES.map((s) => {
      const g = new THREE.Group();
      const leaves = LEN.map((len, k) => {
        const geo = new THREE.BoxGeometry(len, T * 0.92, W - k * 0.002, 48, 1, 1);
        const p = part(geo, leafMats[k], { edges: false });
        noCull(p);
        g.add(p);
        return { geo, base: Float32Array.from(geo.attributes.position.array), k };
      });
      const eyes = [0, 1].map(() => {
        const e = new THREE.Group();
        e.add(part(zCyl(0.03, W, 28), M.steel, { edges: false }));
        e.add(part(zCyl(0.019, W + 0.006, 20), M.rubber, { edges: false }));
        g.add(e);
        return e;
      });
      const clips = [-0.4, 0.4].map(() => {
        const c = part(new THREE.BoxGeometry(0.03, 3 * T + 0.01, W + 0.012), M.steel);
        g.add(c);
        return c;
      });
      g.position.z = s * ZS;
      rig.add(g);
      return { g, leaves, eyes, clips, h: H0, sp: SP0 };
    });
    function bend(L, sp) {
      const pos = L.geo.attributes.position.array, b = L.base, Rk = sp.R + L.k * T;
      for (let i = 0; i < pos.length; i += 3) {
        const a = b[i] / Rk, rr = Rk - b[i + 1], sa = Math.sin(a), ca = Math.cos(a);
        pos[i] = sp.ox + rr * (sa * sp.tx + ca * sp.nx);
        pos[i + 1] = sp.oy + rr * (sa * sp.ty + ca * sp.ny);
      }
      L.geo.attributes.position.needsUpdate = true;
      L.geo.computeVertexNormals();
    }
    const onArc = (sp, x, k, out) => {
      const Rk = sp.R + k * T, a = x / Rk, sa = Math.sin(a), ca = Math.cos(a);
      out.x = sp.ox + Rk * (sa * sp.tx + ca * sp.nx);
      out.y = sp.oy + Rk * (sa * sp.ty + ca * sp.ny);
      return Math.atan2(ca * sp.ty - sa * sp.ny, ca * sp.tx - sa * sp.nx);
    };

    /* ---------- שאקלים ---------- */
    const shackles = SIDES.map((s) => {
      const g = new THREE.Group();
      const plates = [-1, 1].map((dz) => {
        const p = part(new THREE.BoxGeometry(0.036, SHL + 0.04, 0.008), M.alloy);
        p.position.z = s * ZS + dz * (W / 2 + 0.016);
        g.add(p);
        return p;
      });
      const pinT = part(zCyl(0.009, W + 0.05), M.steel, { edges: false });
      pinT.position.set(SHT[0], SHT[1], s * ZS);
      const pinB = part(zCyl(0.009, W + 0.05), M.steel, { edges: false });
      pinB.position.z = s * ZS;
      g.add(pinT, pinB);
      rig.add(g);
      return { g, plates, pinB };
    });

    /* ---------- הסרן הקשיח: דיפרנציאל, צינורות, תופים, ברגי U, פלטות, גלגלים ---------- */
    const axle = new THREE.Group();
    rig.add(axle);
    const housing = toon('#8e98a8');
    const diff = part(new THREE.SphereGeometry(0.15, 32, 20).scale(1, 0.92, 0.78), housing, { edges: false });
    axle.add(diff);
    const cover = part(xCylG(0.12, 0.03, 32), housing);
    cover.position.x = 0.12;
    axle.add(cover);
    const nose = part(new THREE.CylinderGeometry(0.05, 0.075, 0.16, 24).rotateZ(Math.PI / 2), housing);
    nose.position.x = -0.2;
    axle.add(nose);
    const yoke = part(xCylG(0.055, 0.025, 24), M.dark);
    yoke.position.x = -0.29;
    axle.add(yoke);
    const prop = ghost(xCylG(0.035, 0.6, 16).translate(-0.6, 0, 0));
    axle.add(prop);
    const drums = [];
    for (const s of SIDES) {
      const tube = part(zCyl(R_TUBE, 0.56, 24).translate(0, 0, s * 0.42), housing);
      axle.add(tube);
      const drum = part(zCyl(0.1, 0.07, 32), M.dark);
      drum.position.z = s * 0.73;
      const hub = part(zCyl(0.05, 0.05, 20), M.steel);
      hub.position.z = s * 0.79;
      axle.add(drum, hub);
      drums.push(drum, hub);
      const pad = part(new THREE.BoxGeometry(0.13, 0.02, 0.08), M.dark);
      pad.position.set(0, -PAD + 0.01, s * ZS);
      axle.add(pad);
      const cb = part(new THREE.CylinderGeometry(0.007, 0.007, 0.1, 10), M.steel, { edges: false });
      cb.position.set(0, -PAD - 0.05, s * ZS);
      axle.add(cb);
    }
    // ברגי U ופלטות הידוק (קבוצות נפרדות, כדי שייכנסו בשלבים)
    const UX = R_TUBE + 0.013, U_BOT = -(PAD + NL * T + 0.03);
    const uPath = () => {
      const path = new THREE.CurvePath(), pts = [V3(-UX, U_BOT, 0), V3(-UX, 0, 0)];
      for (let k = 1; k <= 16; k++) { const a = Math.PI - (k / 16) * Math.PI; pts.push(V3(UX * Math.cos(a), UX * Math.sin(a), 0)); }
      pts.push(V3(UX, U_BOT, 0));
      for (let k = 0; k < pts.length - 1; k++) path.add(new THREE.LineCurve3(pts[k], pts[k + 1]));
      return path;
    };
    const uMat = toon('#c2a63f');
    const uGroups = SIDES.map((s) => {
      const g = new THREE.Group();
      for (const dz of [-1, 1]) {
        const u = part(new THREE.TubeGeometry(uPath(), 80, 0.0075, 8), uMat, { edges: false });
        u.position.z = s * ZS + dz * (W / 2 + 0.01);
        g.add(u);
      }
      axle.add(g);
      return g;
    });
    const PLATE_Y = -(PAD + NL * T + 0.008);
    const plates = SIDES.map((s) => {
      const g = new THREE.Group();
      const p = part(new THREE.BoxGeometry(0.17, 0.016, 0.13), M.dark);
      p.position.set(0.01, PLATE_Y, s * ZS);
      g.add(p);
      const tab = part(new THREE.BoxGeometry(0.06, 0.012, 0.03), M.dark);
      tab.position.set(0.11, PLATE_Y, s * (ZS - 0.085));
      g.add(tab);
      for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
        const nut = part(new THREE.CylinderGeometry(0.013, 0.013, 0.014, 6), M.steel);
        nut.position.set(dx * UX, PLATE_Y - 0.015, s * ZS + dz * (W / 2 + 0.01));
        g.add(nut);
      }
      axle.add(g);
      return g;
    });
    const wheels = SIDES.map((s) => {
      const g = new THREE.Group();
      g.add(ghost(zCyl(R_WHEEL, 0.24, 40)));
      g.add(ghost(zCyl(0.22, 0.245, 32)));
      g.position.z = s * Z_WHEEL;
      axle.add(g);
      return g;
    });

    /* ---------- בולמי זעזועים ---------- */
    const SHOCK_UP = (s) => V3(0.3, RAIL_Y - 0.05 - 0.012, s * (ZS - 0.1));
    const SHOCK_LO = (s) => V3(0.115, PLATE_Y, s * (ZS - 0.085));
    const shocks = SIDES.map((s) => {
      const g = new THREE.Group();
      const body = part(new THREE.CylinderGeometry(0.026, 0.026, 0.2, 24).translate(0, 0.12, 0), toon('#2f7de1'));
      const rod = part(new THREE.CylinderGeometry(0.009, 0.009, 1, 12).translate(0, 0.5, 0), M.steel, { edges: false });
      rod.position.y = 0.02;
      const shroud = part(new THREE.CylinderGeometry(0.031, 0.031, 0.13, 24), toon('#1e40af'));
      const eyeLo = part(new THREE.TorusGeometry(0.016, 0.006, 8, 20), M.rubber, { edges: false });
      const eyeUp = part(new THREE.TorusGeometry(0.016, 0.006, 8, 20), M.rubber, { edges: false });
      g.add(body, rod, shroud, eyeLo, eyeUp);
      const mount = part(new THREE.BoxGeometry(0.05, 0.03, 0.05), M.dark);
      mount.position.copy(SHOCK_UP(s)).add(V3(0, 0.02, 0));
      rig.add(mount);
      rig.add(g);
      return { g, rod, shroud, eyeUp, s, lo: V3(0, 0, 0), up: SHOCK_UP(s) };
    });

    /* ---------- pose ---------- */
    const cur = { phi: 0, c: [0, 0], sp: [SP0, SP0], dy: 0, step: '', touch: [false, false] };
    const Y = V3(0, 1, 0), tv = V3(0, 0, 0), q = new THREE.Quaternion(), tmp = { x: 0, y: 0 };
    function pose(theta, dt, s) {
      curM = s.rate;
      const phi = mod(theta, 360);
      cur.phi = phi;
      const c = comp(phi, s.rate), dy = -xLoad(phi, s.rate);
      cur.c = c; cur.dy = dy;
      rig.position.y = dy;
      // הקפיצים: כל צד לפי הכיווץ שלו (בגוף השלדה)
      const sp = springs.map((S, i) => {
        const r = solveSpring(YC0 + c[i], S.h);
        S.h = r.h; S.sp = r;
        S.leaves.forEach((L) => bend(L, r));
        S.eyes[0].position.set(XF, YE, 0);
        S.eyes[1].position.set(r.E2[0], r.E2[1], 0);
        S.clips.forEach((cl, j) => { const ang = onArc(r, j ? 0.4 : -0.4, 1, tmp); cl.position.set(tmp.x, tmp.y, 0); cl.rotation.z = ang; });
        return r;
      });
      cur.sp = sp;
      shackles.forEach((Sh, i) => {
        const E2 = sp[i].E2, mx = (SHT[0] + E2[0]) / 2, my = (SHT[1] + E2[1]) / 2;
        const ang = Math.atan2(SHT[0] - E2[0], SHT[1] - E2[1]);
        Sh.plates.forEach((p) => { p.position.x = mx; p.position.y = my; p.rotation.z = -ang; });
        Sh.pinB.position.x = E2[0]; Sh.pinB.position.y = E2[1];
      });
      // הסרן: גובה ממוצע, ונטייה לפי ההפרש בין הצדדים
      const yL = sp[0].py + AX_OFF, yR = sp[1].py + AX_OFF;
      axle.position.set((sp[0].px + sp[1].px) / 2, (yL + yR) / 2, 0);
      axle.rotation.x = -Math.asin((yL - yR) / (2 * ZS));
      // עוצרי המהלך: הגומי נמעך כשהסרן נוגע
      bumps.forEach((b, i) => { const sq = clamp01((c[i] - BS_GAP) / 0.03); b.scale.y = 1 - 0.45 * sq; cur.touch[i] = c[i] > BS_GAP - 0.0005; });
      // הרכבה ופירוק: כל חלק מגיע ממקום משלו
      const pA = stage(12, 30, phi), pSz = stage(28, 42, phi), pSy = stage(38, 50, phi), pSh = stage(48, 58, phi);
      const pU = stage(56, 67, phi), pP = stage(65, 74, phi), pK = stage(72, 84, phi), pW = wheelsOn(phi);
      axle.position.y -= 0.45 * (1 - pA);
      springs.forEach((S, i) => { const sd = SIDES[i]; S.g.position.set(0, -0.2 * (1 - pSy), sd * ZS + sd * 0.45 * (1 - pSz)); });
      shackles.forEach((Sh, i) => { Sh.g.position.z = SIDES[i] * 0.25 * (1 - pSh); });
      uGroups.forEach((g, i) => { g.position.y = 0.25 * (1 - pU); g.position.z = SIDES[i] * 0.18 * (1 - pU); });
      plates.forEach((g) => { g.position.y = -0.15 * (1 - pP); });
      wheels.forEach((g, i) => { g.position.z = SIDES[i] * (Z_WHEEL + 0.35 * (1 - pW)); });
      // בולמי הזעזועים: מהתושבת בפלטה עד התושבת בשלדה
      axle.updateMatrix();
      shocks.forEach((Sk, i) => {
        Sk.lo.copy(SHOCK_LO(Sk.s)).applyMatrix4(axle.matrix);
        tv.subVectors(Sk.up, Sk.lo);
        const L = tv.length();
        q.setFromUnitVectors(Y, tv.normalize());
        Sk.g.quaternion.copy(q);
        Sk.g.position.copy(Sk.lo).add(V3(0, -0.15 * (1 - pK), Sk.s * 0.3 * (1 - pK)));
        Sk.rod.scale.y = Math.max(0.01, L - 0.04);
        Sk.shroud.position.y = L - 0.085;
        Sk.eyeUp.position.y = L;
        Sk.g.visible = pK > 0.001;
      });
      // מטען בארגז
      const pc = smooth(262, 278, phi) * (1 - smooth(326, 338, phi));
      crate.visible = pc > 0.002;
      const sc = 0.75 + 0.35 * Math.cbrt(s.rate / 1000);
      crate.scale.setScalar(sc);
      crate.position.set(0.18, BED_Y + 0.18 * sc + 0.55 * (1 - pc), 0);
      // שם השלב
      let st = '';
      if (phi < 100 || phi >= 346) { st = phi >= 346 ? 'פירוק' : 'מפורק'; for (const [a, n] of STEPS) if (phi >= a && phi < 346) st = n; }
      else st = phi < 180 ? (Math.abs(c[0]) < 0.002 ? 'נסיעה' : c[0] > 0 ? 'הקפיץ מתכווץ' : 'הקפיץ מתארך') : phi < 260 ? (Math.abs(c[0]) < 0.002 ? 'נסיעה' : 'פיתול הסרן') : loadF(phi) > 0.01 ? 'עומס במטען' : 'בלי מטען';
      cur.step = st;
      root.updateMatrixWorld(true);
    }

    const W3 = (obj, x, y, z, v) => obj.localToWorld(v.set(x, y, z));
    return {
      root,
      pose,
      setLayer(key, on) {
        if (key === 'bed') bed.visible = on;
        if (key === 'wheels') [...wheels, ...drums].forEach((w) => { w.visible = on; });
      },
      callouts: [
        { n: 1, name: 'קפיץ עלים', at: (v) => { onArc(cur.sp[0], -0.33, 2, tmp); return W3(springs[0].g, tmp.x, tmp.y, W / 2, v); } },
        { n: 2, name: 'עין הקפיץ ותותב גומי', short: 'עין ותותב גומי', at: (v) => W3(springs[0].g, XF, YE + 0.03, W / 2, v) },
        { n: 3, name: 'בורג מרכזי', at: (v) => W3(axle, 0, -PAD - 0.1, ZS, v) },
        { n: 4, name: 'תושבת קדמית', at: (v) => W3(rig, XF, YE + 0.1, ZS + W / 2 + 0.01, v) },
        { n: 5, name: 'שאקל (תושבת מתנדנדת)', short: 'שאקל', at: (v) => { const E2 = cur.sp[0].E2; return W3(shackles[0].g, (SHT[0] + E2[0]) / 2, (SHT[1] + E2[1]) / 2, ZS + W / 2 + 0.02, v); } },
        { n: 6, name: 'ברגי U', at: (v) => W3(uGroups[0], UX, -0.02, ZS + W / 2 + 0.01, v) },
        { n: 7, name: 'סרן קשיח (בית הסרן)', short: 'סרן קשיח', at: (v) => W3(axle, 0, R_TUBE, 0.3, v) },
        { n: 8, name: 'דיפרנציאל', at: (v) => W3(axle, 0.135, -0.03, 0.06, v) },
        { n: 9, name: 'בולם זעזועים', at: (v) => { const Sk = shocks[0]; return W3(Sk.g, 0, 0.12, 0.026, v); } },
        { n: 10, name: 'עוצר מהלך (גומי)', short: 'עוצר מהלך', at: (v) => W3(bumps[0], 0, -0.02, 0.03, v) },
        { n: 11, name: 'קורת השלדה', at: (v) => W3(rig, -0.85, RAIL_Y, ZS + 0.025, v) },
        { n: 12, name: 'חבק עלים', at: (v) => W3(springs[0].clips[1], 0, 0.02, W / 2 + 0.006, v) },
      ],
      readouts: [
        { label: 'מצב', value: () => cur.step },
        { label: 'מהלך גלגל שמאל', value: () => mm(cur.c[0]) },
        { label: 'מהלך גלגל ימין', value: () => mm(cur.c[1]) },
        { label: 'מרחק בין העיניים', value: () => `${Math.round(cur.sp[0].C * 1000)} mm` },
        { label: 'זווית השאקל', value: () => { const E2 = cur.sp[0].E2; return `${Math.round(Math.atan2(SHT[0] - E2[0], SHT[1] - E2[1]) / D2R)}°`; } },
        { label: 'עוצר המהלך', value: () => (cur.touch[0] || cur.touch[1] ? { text: 'הסרן נוגע בגומי', cls: 'hot' } : 'חופשי') },
      ],
    };
  },
};

export { springAt, solveSpring, travel, comp, xLoad, forceOf, S0, C0, YC0, BS_GAP, H0 };
