/* =========================================================================
   מנגנון: מנוע בנזין ארבע־פעימתי, צילינדר אחד, שני גלי זיזים עיליים (DOHC), חתך.
   מבוסס על engine.js של Inkworks (רישיון MIT), מותאם לאתר מוטיטק.
   המשתנה היחיד: theta = מעלות גל הארכובה. מחזור אחד = 720 (שני סיבובי ארכובה).
   0° = נמ"ע (נקודה מתה עליונה) בתחילת היניקה.
   תזמון השסתומים זהה למעבדת הדיאגרמה בדף (ValveTimingLab):
     יניקה נפתחת 12° לפני נמ"ע ונסגרת 48° אחרי נמ"ת -> 708°..228°, משך 240°
     פליטה נפתחת 50° לפני נמ"ת ונסגרת 10° אחרי נמ"ע  -> 490°..730°, משך 240°
     חפיפה 22° (708°..10°). הצתה 10° לפני נמ"ע = 350°.
   ========================================================================= */
import { mod, clamp01, smooth, D2R } from 'inkworks/kit.js';

// ---------- תזמון ----------
const IO = 12, IC = 48, EO = 50, EC = 10;
const VALVES = {
  in: { open: 720 - IO, dur: IO + 180 + IC },        // 708, 240
  ex: { open: 540 - EO, dur: EO + 180 + EC },        // 490, 240
};
VALVES.in.mid = mod(VALVES.in.open + VALVES.in.dur / 2, 720);   // 108
VALVES.ex.mid = mod(VALVES.ex.open + VALVES.ex.dur / 2, 720);   // 610
const OVERLAP = { from: 720 - IO, to: 720 + EC };   // 708..730 (חוצה את 0°)
const SPARK_AT = 350;

// ---------- גאומטריה (יחידות סצנה) ----------
const R = 0.45;                 // רדיוס הארכובה (חצי מהלך)
const L = 1.4;                  // אורך הטלטל
const PIN_TO_CROWN = 0.3;
const HEAD_Y = R + L + PIN_TO_CROWN + 0.1;   // יחס דחיסה כ־10:1
const BORE = 0.42;
const VALVE_TILT = 18 * D2R;
const VALVE_Z = 0.2;
const CAM_DIST = 1.0;
const CAM_RB = 0.15;
const LIFT = 0.1;
const BELT_X = 0.86;
const CRANK_TEETH = 20, CAM_TEETH = 40;      // יחס 2:1: גל הזיזים בחצי מהירות
const CRANK_PULLEY = 0.22, CAM_PULLEY = CRANK_PULLEY * CAM_TEETH / CRANK_TEETH;

const camYZ = (side) => [HEAD_Y + CAM_DIST * Math.cos(VALVE_TILT), side * (VALVE_Z + CAM_DIST * Math.sin(VALVE_TILT))];

// ---------- קינמטיקה ----------
const pinHeight = (aDeg) => { const a = aDeg * D2R; return R * Math.cos(a) + Math.sqrt(L * L - R * R * Math.sin(a) ** 2); };
const chamber = (phi) => HEAD_Y - (pinHeight(phi) + PIN_TO_CROWN);
const V_MAX = chamber(180);
/** הרמה יחסית 0..1 של שסתום, לפי המרכז והמשך שלו (פרופיל cos² חלק). */
function liftFrac(phi, v) {
  const d = mod(phi - v.mid + 360, 720) - 360, half = v.dur / 2;
  if (Math.abs(d) >= half) return 0;
  const c = Math.cos((Math.PI / 2) * d / half);
  return c * c;
}
const inOverlap = (phi) => phi >= OVERLAP.from || phi < OVERLAP.to - 720;
function pressure(phi, thr) {
  const pin = 0.35 + 0.65 * thr;
  const n = 1.3, rise = 1.2 + 1.1 * thr;
  if (phi < 180) return 1.05 + (pin - 1.05) * smooth(0, 30, phi);
  if (phi < 540) return pin * Math.pow(V_MAX / chamber(phi), n) * (1 + rise * smooth(355, 392, phi));
  return 1.05 + (pin * (1 + rise) - 1.05) * Math.exp(-(phi - 540) / 14);
}

// צבעים כמו ב־labs.css של האתר: יניקה כחול, פליטה כתום־אדום, חפיפה סגול
const C = { in: '#2563eb', co: '#0d9488', pw: '#b91c1c', ex: '#ea580c', ov: '#7c3aed' };

const LABELS = [[4, 6, 1, 3], [10, 11, 12, 1], [9, 1, 2, 3], [5, 7, 8, 1]];

export default {
  id: 'engine3d',
  meta: {
    pageTitle: 'המנוע בתלת־ממד: שסתומים ותזמון',
    fig: 'איור 01',
    caption: 'צילינדר אחד · ארבע פעימות · בנזין · חתך',
    title: 'איך <em>גל הזיזים</em> פותח את השסתומים בזמן',
    lede: 'גל הארכובה מסתובב פעמיים בכל מחזור, וגל הזיזים פעם אחת. האטו את המנוע ועקבו אחרי השסתומים.',
    titleBlock: { title: 'מנוע ארבע־פעימתי', dwg: 'ENG-1C-97006', scale: 'ללא קנה מידה' },
    alt: 'מודל תלת־ממדי של מנוע בעל צילינדר אחד בחתך: בוכנה, טלטל, גל ארכובה, שני גלי זיזים, שסתומים ורצועת תזמון',
    layout: 'sheet',
  },
  cycle: 720,
  start: 30,
  phases: [
    { name: 'יניקה', nick: 'שואב', list: 'יניקה', short: 'יניקה', key: 'אוויר ודלק', color: C.in,
      text: 'הבוכנה יורדת ושסתום היניקה פתוח. הירידה יוצרת תת־לחץ בצילינדר, ותערובת של אוויר ודלק נכנסת מסעפת היניקה. השסתום נסגר רק 48° אחרי נמ"ת, כי האוויר שזורם ממשיך להיכנס מכוח התנופה.' },
    { name: 'דחיסה', nick: 'לוחץ', list: 'דחיסה', short: 'דחיסה', key: 'נדחס', color: C.co,
      text: 'שני השסתומים סגורים והבוכנה עולה. התערובת נדחסת בערך לעשירית מהנפח ומתחממת. 10° לפני נמ"ע המצת יוצר ניצוץ.' },
    { name: 'עבודה', nick: 'דוחף', list: 'עבודה', short: 'עבודה', key: 'בעירה', color: C.pw,
      text: 'התערובת בוערת והלחץ בצילינדר עולה מאוד. הלחץ דוחף את הבוכנה למטה, והטלטל הופך את הדחיפה לסיבוב של גל הארכובה. זו הפעימה היחידה שמפיקה עבודה.' },
    { name: 'פליטה', nick: 'נושף', list: 'פליטה', short: 'פליטה', key: 'גזי פליטה', color: C.ex,
      text: 'שסתום הפליטה נפתח כבר 50° לפני נמ"ת, והבוכנה העולה דוחפת את הגזים השרופים לסעפת הפליטה. ליד נמ"ע שסתום היניקה כבר נפתח לפני שהפליטה נסגרה: זו החפיפה.' },
  ],
  instances: { count: 1, label: 'צילינדר', short: 'צילינדר', offset: [0] },
  driver: {
    inputLabel: 'דוושת דלק',
    inputHint: 'פותחת את מצערת האוויר: יותר אוויר, בעירה חזקה יותר וסל"ד גבוה יותר.',
    input: 0.15,
    start: 850,
    target: (x) => 800 + 5600 * Math.pow(x, 1.15),
    inputFormat: (x) => `${Math.round((800 + 5600 * Math.pow(x, 1.15)) / 10) * 10} סל"ד`,
    inertia: 1.4,
    degPerSec: (rpm) => (rpm / 60) * 360,
  },
  speeds: [200, 60, 12],
  speed: 60,
  gauge: { max: 8000, red: 6500, minor: 250, major: 1000, tick: (v) => v / 1000, label: '×1000 סל"ד', unit: 'סל"ד',
    value: (s) => s.rate, readout: (v) => Math.round(v / 10) * 10 },
  plot: { label: 'לחץ מול נפח', x: (phi) => chamber(phi) / V_MAX, y: (phi, s) => pressure(phi, s.input), yUnit: 'בר', xTicks: ['נמ"ע', 'נפח', 'נמ"ת'], yMin: 20 },
  chart: {
    label: 'הרמת שסתומים',
    note: 'גררו על הגרף כדי להזיז את המנוע. הקו העליון: מעלות גל ארכובה. הקו התחתון: מעלות גל הזיזים (חצי).',
    markers: [{ at: SPARK_AT, kind: 'spark' }],
    lift: {
      curves: [
        { label: 'יניקה', color: C.in, dash: [], f: (phi) => liftFrac(phi, VALVES.in) },
        { label: 'פליטה', color: C.ex, dash: [7, 4], f: (phi) => liftFrac(phi, VALVES.ex) },
      ],
      shade: { label: 'חפיפה', color: C.ov, spans: [[OVERLAP.from, 720], [0, OVERLAP.to - 720]] },
      marks: [
        { at: VALVES.in.open, label: 'IO' }, { at: mod(VALVES.in.open + VALVES.in.dur, 720), label: 'IC' },
        { at: VALVES.ex.open, label: 'EO' }, { at: mod(VALVES.ex.open + VALVES.ex.dur, 720), label: 'EC' },
      ],
      second: { label: 'גל זיזים', div: 2 },
      first: { label: 'גל ארכובה' },
    },
  },
  layers: [{ key: 'casing', label: 'גוף המנוע', on: true }, { key: 'flow', label: 'זרימת גזים', on: true }],
  view: { target: [0.12, 1.35, 0], dir: [6.4, 3.6, -9.0], radius: 2.75, radiusCompact: 3.45, radiusFigure: 2.45, minDist: 5, maxDist: 24,
    box: [[-0.95, -1.0, -2.3], [1.05, 3.75, 1.9]] },
  // התוויות שמוצגות בטלפון: בכל שלב רק אלה שמדברים עליהן. לוח התוויות קורא את הרשימה בכל ציור
  get compactCallouts() { const s = globalThis.__sheet; return LABELS[s ? s.api.phaseOf(s.state.phi[s.state.focus]) : 0]; },
  // מקשים חשובים לשיעור: פתיחת יניקה, סוף יניקה, הצתה, חפיפה
  keyStates: [
    { at: VALVES.in.open + 1, label: 'פתיחת יניקה' },
    { at: mod(VALVES.in.open + VALVES.in.dur, 720), label: 'סוף יניקה' },
    { at: SPARK_AT + 2, label: 'הצתה' },
    { at: 0, label: 'חפיפה' },
  ],
  formula: ({ phi }) => {
    const cam = Math.round(phi) / 2;
    return { a: `${Math.round(phi)}°`, b: `${Number.isInteger(cam) ? cam : cam.toFixed(1)}°` };
  },

  build(kit, { state }) {
    const { THREE, part, ghost, ghostRings, toon, M, lineMat, xCyl, aimX, markLine, inkRing, gearGeometry, springGeometry, hull, flash, stream, scene, INK } = kit;
    const engine = new THREE.Group();
    scene.add(engine);
    const tmpColor = new THREE.Color();
    const C_IN = new THREE.Color(C.in), C_CO = new THREE.Color(C.co), C_PW = new THREE.Color(C.pw), C_EX = new THREE.Color(C.ex), C_OV = new THREE.Color(C.ov);
    const C_HOT = new THREE.Color('#ffc93a'), C_EMBER = new THREE.Color('#7f1d1d'), EX_BASE = new THREE.Color('#aab4c2'), VALVE_BASE = new THREE.Color('#dde3ec');

    /* ---------- גל ארכובה ---------- */
    const crank = new THREE.Group();
    engine.add(crank);
    const WEB = (() => {
      const s = new THREE.Shape();
      s.absarc(0, 0, 0.6, Math.PI * 0.6, Math.PI * 1.4, false);
      s.lineTo(R, -0.21);
      s.absarc(R, 0, 0.21, -Math.PI / 2, Math.PI / 2, false);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false, curveSegments: 20 });
      g.rotateY(Math.PI / 2);
      g.translate(-0.06, 0, 0);
      return g;
    })();
    [-0.42, 0.42].forEach((x) => { const j = part(xCyl(0.16, 0.24), M.steel); j.position.x = x; crank.add(j); });
    const pin = part(xCyl(0.15, 0.3), M.steel); pin.position.set(0, R, 0); crank.add(pin);
    [-0.21, 0.21].forEach((dx) => { const w = part(WEB, M.steel); w.position.x = dx; w.rotation.x = aimX(1, 0); crank.add(w); });
    const nose = part(xCyl(0.11, 0.42), M.steel); nose.position.x = 0.68; crank.add(nose);
    const crankGear = part(gearGeometry(CRANK_PULLEY, CRANK_TEETH, 0.14, 0.07, 0.035), M.dark, { edges: 40 }); crankGear.position.x = BELT_X; crank.add(crankGear);
    // סימני סיבוב: פס אדום שעובר דרך כל עובי הגלגל, ונראה משני הצדדים
    const cpMark = markLine(0.11, 0.07, { width: 0.075, depth: 0.155 }); cpMark.position.x = BELT_X; crank.add(cpMark);
    const flywheel = part(gearGeometry(0.9, 48, 0.12), M.dark, { edges: 40 }); flywheel.position.x = -0.66; crank.add(flywheel);
    const flyHub = part(xCyl(0.26, 0.18), M.steel); flyHub.position.x = -0.56; crank.add(flyHub);
    const fwMark = markLine(0.47, 0.33, { width: 0.14, depth: 0.135 }); fwMark.position.x = -0.66; crank.add(fwMark);

    /* ---------- טלטל, בוכנה וגז ---------- */
    const rod = new THREE.Group();
    rod.add(part(new THREE.BoxGeometry(0.08, L - 0.3, 0.13).translate(0, L / 2, 0), M.steel), part(xCyl(0.2, 0.12, 28), M.steel));
    const se = part(xCyl(0.1, 0.1, 20), M.steel); se.position.y = L; rod.add(se);
    engine.add(rod);
    const piston = new THREE.Group();
    piston.add(part(new THREE.CylinderGeometry(BORE - 0.012, BORE - 0.012, 0.5, 40).translate(0, 0.05, 0), M.alloy), part(xCyl(0.06, 0.66, 12), M.steel, { outline: false }));
    [0.24, 0.19, 0.13].forEach((y) => piston.add(inkRing(BORE - 0.009, y)));
    engine.add(piston);
    const gasMat = new THREE.MeshBasicMaterial({ color: C_IN, transparent: true, opacity: 0.3, depthWrite: false });
    const gas = new THREE.Mesh(new THREE.CylinderGeometry(BORE - 0.014, BORE - 0.014, 1, 40).translate(0, 0.5, 0), gasMat);
    gas.renderOrder = 2;
    engine.add(gas);

    /* ---------- מנגנון השסתומים ---------- */
    // הזיז נבנה מאותו פרופיל הרמה שמזיז את השסתום, עם משך משלו לכל שסתום
    const lobeGeo = (v) => {
      const s = new THREE.Shape(), Nn = 120;
      for (let k = 0; k <= Nn; k++) {
        const psi = (k / Nn) * Math.PI * 2;
        const lift = LIFT * liftFrac(mod(v.mid + psi / D2R * 2, 720), v);
        const r = CAM_RB + lift;
        k === 0 ? s.moveTo(r * Math.cos(psi), r * Math.sin(psi)) : s.lineTo(r * Math.cos(psi), r * Math.sin(psi));
      }
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false });
      g.rotateY(Math.PI / 2);
      g.translate(-0.08, 0, 0);
      return g;
    };
    const cams = {};
    [-1, 1].forEach((side) => {
      const key = side < 0 ? 'in' : 'ex';
      const [y, z] = camYZ(side);
      const g = new THREE.Group();
      g.position.set(0, y, z);
      engine.add(g);
      const shaft = part(xCyl(0.07, 1.5, 16), M.steel); shaft.position.x = 0.2; g.add(shaft);
      const gear = part(gearGeometry(CAM_PULLEY, CAM_TEETH, 0.14, 0.09, 0.035), M.dark, { edges: 40 }); gear.position.x = BELT_X; g.add(gear);
      const mk = markLine(0.28, 0.1, { width: 0.1, depth: 0.155 }); mk.position.x = BELT_X; g.add(mk);
      // האף של הזיז מצביע אל השסתום בדיוק כשהשסתום פתוח לגמרי
      const lobe = part(lobeGeo(VALVES[key]), M.steel);
      lobe.rotation.x = aimX(-Math.cos(VALVE_TILT), -side * Math.sin(VALVE_TILT)) - (VALVES[key].mid * D2R) / 2;
      g.add(lobe);
      cams[key] = g;
    });
    // סימני ייחוס קבועים מעל גלגלי השיניים: הסימן האדום מתיישר מולם
    const refMat = new THREE.LineDashedMaterial({ color: INK, dashSize: 0.03, gapSize: 0.025 });
    const refLine = (y, z, r) => {
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(BELT_X + 0.09, y + r + 0.02, z), new THREE.Vector3(BELT_X + 0.09, y + r + 0.2, z)]), refMat);
      l.computeLineDistances();
      engine.add(l);
    };
    refLine(0, 0, CRANK_PULLEY);
    refLine(...camYZ(-1), CAM_PULLEY);
    refLine(...camYZ(1), CAM_PULLEY);

    const SPRING = springGeometry(0.07, 6, 0.009);
    const STEM = new THREE.CylinderGeometry(0.025, 0.025, 0.8, 10).translate(0, 0.42, 0);
    const VHEAD = new THREE.CylinderGeometry(0.135, 0.06, 0.06, 28).translate(0, 0.02, 0);
    const BUCKET = new THREE.CylinderGeometry(0.09, 0.09, 0.1, 22).translate(0, 0.8, 0);
    const valves = {};
    [-1, 1].forEach((side) => {
      const fixed = new THREE.Group();
      fixed.position.set(0, HEAD_Y, side * VALVE_Z);
      fixed.rotation.x = side * VALVE_TILT;
      engine.add(fixed);
      const mat = toon('#dde3ec');
      const moving = new THREE.Group();
      moving.add(part(STEM, mat, { outline: false }), part(VHEAD, mat), part(BUCKET, mat));
      fixed.add(moving);
      const springMat = new THREE.MeshBasicMaterial({ color: INK });
      const spring = new THREE.Mesh(SPRING, springMat);
      spring.position.y = 0.38;
      fixed.add(spring);
      valves[side < 0 ? 'in' : 'ex'] = { fixed, moving, spring, mat, springMat, lift: 0 };
    });
    const plug = new THREE.Group();
    plug.position.set(0, HEAD_Y, 0);
    plug.add(
      part(new THREE.CylinderGeometry(0.02, 0.02, 0.12, 8), M.copper, { outline: false }),
      part(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 16).translate(0, 0.17, 0), M.steel),
      part(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 6).translate(0, 0.38, 0), M.steel),
      part(new THREE.CylinderGeometry(0.045, 0.065, 0.55, 18).translate(0, 0.72, 0), M.ceramic),
      part(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 10).translate(0, 1.05, 0), M.steel, { outline: false }));
    engine.add(plug);
    const spark = flash();
    spark.position.set(0, HEAD_Y - 0.06, 0);
    engine.add(spark);

    /* ---------- רצועת תזמון ---------- */
    function beltLoop(extra) {
      const circles = [[0, 0, CRANK_PULLEY], [...camYZ(-1), CAM_PULLEY], [...camYZ(1), CAM_PULLEY]];
      const pts = [];
      circles.forEach(([y, z, r]) => { for (let k = 0; k < 90; k++) { const a = k / 90 * Math.PI * 2; pts.push([y + (r + extra) * Math.cos(a), z + (r + extra) * Math.sin(a)]); } });
      return hull(pts).map(([y, z]) => new THREE.Vector3(BELT_X, y, z));
    }
    const belt = new THREE.Group();
    engine.add(belt);
    [beltLoop(0.005), beltLoop(0.05)].forEach((loop) => belt.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(loop), lineMat)));
    const beltCurve = new THREE.CatmullRomCurve3(beltLoop(0.028), true, 'catmullrom', 0);
    const beltLen = beltCurve.getLength();
    const BELT_TEETH = Math.round(beltLen / (2 * Math.PI * CRANK_PULLEY / CRANK_TEETH));   // אותו צעד שיניים כמו בגלגלים
    const beltPts = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(BELT_TEETH * 3), 3)),
      new THREE.PointsMaterial({ color: 0x161b26, size: 3, sizeAttenuation: false }));
    belt.add(beltPts);
    const beltLabelPt = beltLoop(0.05).filter((p) => p.z < 0).reduce((a, p) => (Math.abs(p.y - 1.5) < Math.abs(a.y - 1.5) ? p : a));

    /* ---------- סעפות ---------- */
    const inRun = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 2.5, -0.32), new THREE.Vector3(0, 2.62, -0.85), new THREE.Vector3(0, 2.78, -1.4), new THREE.Vector3(0, 3.0, -1.9), new THREE.Vector3(0, 3.25, -2.25)]);
    engine.add(part(new THREE.TubeGeometry(inRun, 30, 0.13, 18), M.glass, { edges: false, outline: false }));
    engine.add(ghostRings(inRun, 0.13));
    const exMat = toon('#aab4c2');
    const exRun = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 2.5, 0.32), new THREE.Vector3(0, 2.6, 0.85), new THREE.Vector3(0, 2.32, 1.35), new THREE.Vector3(0, 1.55, 1.66), new THREE.Vector3(0, 0.6, 1.76), new THREE.Vector3(0, -0.2, 1.78)]);
    engine.add(part(new THREE.TubeGeometry(exRun, 40, 0.11, 16), exMat, { edges: false }));

    /* ---------- חלקיקי זרימה ---------- */
    const flow = new THREE.Group();
    engine.add(flow);
    const inStream = stream([
      new THREE.Vector3(0, 3.3, -2.3), new THREE.Vector3(0, 3.0, -1.9), new THREE.Vector3(0, 2.78, -1.4), new THREE.Vector3(0, 2.62, -0.85),
      new THREE.Vector3(0, 2.48, -0.3), new THREE.Vector3(0, 2.1, -0.1), new THREE.Vector3(0, 1.8, 0.05)], C_IN, { parent: flow });
    const exStream = stream([
      new THREE.Vector3(0, 1.95, 0.05), new THREE.Vector3(0, 2.3, 0.2), new THREE.Vector3(0, 2.5, 0.32), new THREE.Vector3(0, 2.6, 0.85),
      new THREE.Vector3(0, 2.32, 1.35), new THREE.Vector3(0, 1.55, 1.66), new THREE.Vector3(0, 0.6, 1.76), new THREE.Vector3(0, -0.25, 1.78)], C_EX, { parent: flow });

    /* ---------- גוף המנוע (קווים נסתרים) ---------- */
    const casing = new THREE.Group();
    engine.add(casing);
    const box = (w, hh, d, y) => { const g = ghost(new THREE.BoxGeometry(w, hh, d)); g.position.y = y; casing.add(g); };
    box(1.2, 2.6, 1.5, HEAD_Y - 1.3);
    box(1.2, 1.25, 1.75, HEAD_Y + 0.625);
    box(1.1, 0.75, 1.3, -0.725);
    const liner = ghost(new THREE.CylinderGeometry(BORE + 0.02, BORE + 0.02, 1.35, 40, 1, true));
    liner.position.set(0, HEAD_Y - 0.675, 0);
    casing.add(liner);

    /* ---------- pose: הכול מ־theta ---------- */
    let lastTheta = state.theta, inFlow = 0, exFlow = 0, heat = 0;
    const s0v = new THREE.Vector3();
    function pose(theta, dt, s) {
      const dTheta = theta - lastTheta;
      lastTheta = theta;
      const thr = s.input;
      crank.rotation.x = theta * D2R;
      // גלגל 20 שיניים מסובב גלגל 40 שיניים: חצי מהזווית
      for (const g of Object.values(cams)) g.rotation.x = (theta * CRANK_TEETH / CAM_TEETH) * D2R;
      const b0 = mod((theta * D2R * CRANK_PULLEY) / beltLen, 1);
      const bp = beltPts.geometry.attributes.position;
      for (let k = 0; k < BELT_TEETH; k++) { beltCurve.getPointAt(mod(b0 + k / BELT_TEETH, 1), s0v); bp.setXYZ(k, s0v.x, s0v.y, s0v.z); }
      bp.needsUpdate = true;

      const ar = theta * D2R;
      const py = R * Math.cos(ar), pz = R * Math.sin(ar), wy = pinHeight(theta);
      rod.position.set(0, py, pz);
      rod.rotation.x = Math.atan2(-pz, wy - py);
      piston.position.y = wy;
      const crown = wy + PIN_TO_CROWN;
      gas.position.y = crown;
      gas.scale.y = Math.max(0.001, HEAD_Y - crown);

      const phi = s.phi[0];
      const ov = inOverlap(phi);
      for (const k of ['in', 'ex']) {
        const v = valves[k], f = liftFrac(phi, VALVES[k]);
        v.lift = f;
        v.moving.position.y = -LIFT * f;
        v.spring.scale.y = 0.37 - LIFT * f;
        // החלק הפעיל מודגש: שסתום שזז נצבע בצבע שלו, ובחפיפה שניהם בסגול
        const hue = ov ? C_OV : k === 'in' ? C_IN : C_EX;
        const on = f > 0.001 ? 0.35 + 0.65 * Math.min(1, f * 4) : 0;
        v.mat.color.copy(VALVE_BASE).lerp(hue, on * 0.85);
        v.springMat.color.copy(INK).lerp(hue, on);
      }

      let col, op;
      if (phi < 180) { col = C_IN; op = 0.12 + 0.3 * (phi / 180) * (0.45 + 0.55 * thr); }
      else if (phi < SPARK_AT) { const k = (phi - 180) / (SPARK_AT - 180); col = tmpColor.copy(C_IN).lerp(C_CO, k); op = 0.42 + 0.33 * k; }
      else if (phi < 540) {
        const k = clamp01((phi - SPARK_AT) / (540 - SPARK_AT));
        col = k < 0.12 ? tmpColor.copy(C_CO).lerp(C_HOT, k / 0.12) : k < 0.45 ? tmpColor.copy(C_HOT).lerp(C_PW, (k - 0.12) / 0.33) : tmpColor.copy(C_PW).lerp(C_EMBER, (k - 0.45) / 0.55);
        op = 0.9 - 0.3 * k;
      } else { const k = (phi - 540) / 180; col = tmpColor.copy(C_EMBER).lerp(C_EX, Math.min(1, k * 2.5)); op = 0.6 - 0.45 * k; }
      if (ov) col = tmpColor.copy(col).lerp(C_OV, 0.6);
      gasMat.color.copy(col);
      gasMat.opacity = op;

      const sk = phi >= SPARK_AT - 2 && phi < SPARK_AT + 26 ? 1 - Math.abs(phi - (SPARK_AT + 6)) / 22 : 0;
      spark.scale.setScalar(Math.max(0.001, sk) * (0.55 + 0.35 * thr));
      spark.material.opacity = clamp01(sk * 1.4);

      // זרימה וחום לפי כמה שהארכובה זזה בפועל (בטוח לגרירה ולצעדים)
      const step = Math.abs(dTheta) < 200 ? dTheta : 0;
      const li = valves.in.lift, le = valves.ex.lift;
      inStream.advance(step * li * (0.35 + 0.65 * thr) * 0.0042);
      exStream.advance(step * le * 0.0036);
      inFlow += ((li > 0.04 ? 1 : 0) - inFlow) * Math.min(1, dt * 6);
      exFlow += ((le > 0.04 ? 1 : 0) - exFlow) * Math.min(1, dt * 6);
      inStream.mat.opacity = inFlow * (0.5 + 0.5 * thr);
      exStream.mat.opacity = exFlow * 0.9;
      heat = Math.min(1, heat * Math.exp(-dt * 0.5) + le * Math.abs(step) * 0.004 * (0.5 + thr));
      exMat.color.copy(EX_BASE).lerp(C_PW, heat * 0.7);
    }

    const valveText = (f) => (f > 0.001 ? { text: `פתוח ${Math.max(1, Math.round(f * 100))}%`, cls: 'on' } : 'סגור');
    const phaseNames = ['יניקה', 'דחיסה', 'עבודה', 'פליטה'];
    return {
      root: engine,
      pose,
      setLayer(key, on) {
        if (key === 'casing') casing.visible = on;
        if (key === 'flow') { flow.visible = on; gas.visible = on; }
      },
      callouts: [
        { n: 1, name: 'בוכנה', at: (v) => piston.localToWorld(v.set(0, 0.05, -BORE)) },
        { n: 2, name: 'טלטל', at: (v) => rod.localToWorld(v.set(0, L * 0.4, 0)) },
        { n: 3, name: 'גל ארכובה', at: (v) => v.set(-0.42, -0.1, -0.15) },
        { n: 4, name: 'גל זיזים יניקה', at: (v) => v.set(-0.45, ...camYZ(-1)) },
        { n: 5, name: 'גל זיזים פליטה', at: (v) => v.set(-0.45, ...camYZ(1)) },
        { n: 6, name: 'שסתום יניקה', at: (v) => valves.in.fixed.localToWorld(v.set(0, 0.2, 0)) },
        { n: 7, name: 'שסתום פליטה', at: (v) => valves.ex.fixed.localToWorld(v.set(0, 0.2, 0)) },
        { n: 8, name: 'קפיץ שסתום', at: (v) => valves.ex.fixed.localToWorld(v.set(0.07, 0.55, 0)) },
        { n: 9, name: 'מצת', at: (v) => plug.localToWorld(v.set(0, 1.08, 0)) },
        { n: 10, name: 'רצועת תזמון', at: (v) => v.copy(beltLabelPt) },
        { n: 11, name: 'גלגל שיניים 20', at: (v) => v.set(BELT_X, -CRANK_PULLEY, 0) },
        { n: 12, name: 'גלגל שיניים 40', at: (v) => v.set(BELT_X, camYZ(-1)[0] + CAM_PULLEY, camYZ(-1)[1]) },
      ],
      readouts: [
        { label: 'זווית גל ארכובה', value: ({ phi }) => `${Math.round(phi)}° / 720°` },
        { label: 'זווית גל זיזים', value: ({ phi }) => `${Math.round(phi / 2)}° / 360°` },
        { label: 'פעימה', value: ({ phase }) => phaseNames[phase] },
        { label: 'שסתום יניקה', value: () => valveText(valves.in.lift) },
        { label: 'שסתום פליטה', value: () => valveText(valves.ex.lift) },
        { label: 'חפיפה', value: ({ phi }) => (inOverlap(phi) ? { text: 'חפיפה: שני השסתומים פתוחים', cls: 'ov' } : 'אין') },
        { label: 'הצתה', value: ({ phi }) => (phi >= SPARK_AT - 2 && phi < SPARK_AT + 30 ? { text: 'ניצוץ', cls: 'hot' }
          : phi >= 180 && phi < SPARK_AT ? `בעוד ${Math.round(SPARK_AT - phi)}°` : '–') },
      ],
    };
  },
};

export { pressure, chamber, liftFrac, VALVES, OVERLAP, SPARK_AT, inOverlap };
