/* =========================================================================
   מנגנון: רכב חשמלי (BEV, Battery Electric Vehicle) מבט על השלדה, וזרימת האנרגיה בתרחיש נסיעה.
   כתוב במבנה של מנגנוני Inkworks (רישיון MIT), לאתר מוטיטק.
   המשתנה היחיד: theta = זמן בתרחיש, במעלות. מחזור אחד = 360° = 40 שניות:
     0°–90°    האצה                (הסוללה נותנת הספק גבוה)
     90°–180°  שיוט                (הספק קטן)
     180°–270° בלימה רגנרטיבית     (המנוע עובד כגנרטור, האנרגיה חוזרת לסוללה)
     270°–360° חנייה וטעינת AC    (המטען המובנה טוען את הסוללה)
   ========================================================================= */
import { mod, clamp01, smooth, D2R } from 'inkworks/kit.js';

const DEG_PER_S = 9;                      // 360° = 40 שניות
const U_BAT = 400;                        // מתח הסוללה, וולט
const GEAR = 9;                           // יחס תיבת ההפחתה: המנוע מסתובב פי 9 מהגלגל
const P_ACC = 80, P_CRUISE = 15, P_REGEN = 40, P_AC = 11;   // kW (מקסימום)

/** מהירות יחסית 0..1 לאורך התרחיש. */
function speedFrac(phi) {
  if (phi < 90) return smooth(4, 86, phi);
  if (phi < 180) return 1;
  if (phi < 270) return 1 - smooth(184, 262, phi);
  return 0;
}
/** הספק הסוללה ב־kW: חיובי = פריקה (הסוללה נותנת), שלילי = טעינה. */
function batteryKW(phi, vmaxFrac = 1) {
  if (phi < 90) { const k = smooth(0, 10, phi) * (1 - 0.45 * smooth(60, 90, phi)); return P_ACC * (0.55 + 0.45 * vmaxFrac) * k; }
  if (phi < 180) { const k = smooth(88, 100, phi) * (1 - smooth(174, 184, phi)); return P_CRUISE * (0.4 + 0.6 * vmaxFrac * vmaxFrac) * (0.5 + 0.5 * k) * (phi < 100 ? 1 : 1); }
  if (phi < 270) return -P_REGEN * (0.5 + 0.5 * vmaxFrac) * smooth(182, 192, phi) * (1 - smooth(250, 268, phi));
  return -P_AC * smooth(282, 296, phi) * (1 - smooth(350, 359, phi));
}
const mode = (phi) => (phi < 90 ? 0 : phi < 180 ? 1 : phi < 270 ? 2 : 3);
const vmaxOf = (x) => 30 + 90 * x;        // קמ"ש
let curV = vmaxOf(0.33);                  // המהירות המרבית הנוכחית, לגרף
// מצב הטעינה (SOC, State of Charge): אינטגרל של ההספק, מנורמל כך שבסוף התרחיש חוזרים לנקודת ההתחלה
const SOC_TABLE = (() => {
  const t = [0]; let e = 0;
  for (let d = 1; d <= 360; d++) { e += batteryKW(d - 0.5); t.push(e); }
  // הטעינה בחנייה מאזנת בדיוק את מה שנצרך (כדי שהמחזור ייסגר)
  return t;
})();
const NET = SOC_TABLE[360];
const CHARGE_TOTAL = SOC_TABLE[360] - SOC_TABLE[270];
const chargeScale = CHARGE_TOTAL < 0 ? (CHARGE_TOTAL - NET) / CHARGE_TOTAL : 1;
function socAt(phi) {
  const d = Math.floor(clamp01(phi / 360) * 360);
  let e = SOC_TABLE[d];
  if (phi > 270) e = SOC_TABLE[270] + (SOC_TABLE[d] - SOC_TABLE[270]) * chargeScale;
  return 72 - e * 0.012;
}

const C = { acc: '#ea580c', cruise: '#2563eb', regen: '#16a34a', ac: '#0d9488', dis: '#ea580c', chg: '#16a34a', hv: '#f97316', lv: '#64748b' };

const LABELS = [[1, 10, 2, 3, 9], [1, 8, 4, 5], [1, 2, 3, 5], [1, 6, 7]];

export default {
  id: 'ev3d',
  meta: {
    pageTitle: 'הרכב החשמלי בתלת־ממד: זרימת האנרגיה',
    fig: 'איור 03',
    caption: 'רכב חשמלי · מבט על השלדה · תרחיש נסיעה של 40 שניות',
    title: 'לאן <em>זורמת האנרגיה</em> ברכב חשמלי',
    lede: 'בהאצה האנרגיה זורמת מהסוללה לגלגלים. בבלימה רגנרטיבית היא חוזרת לסוללה. בחנייה המטען המובנה טוען מהרשת.',
    titleBlock: { title: 'רכב חשמלי BEV', dwg: 'EV-BEV-773701', scale: 'ללא קנה מידה' },
    alt: 'מודל תלת־ממדי של שלדת רכב חשמלי: סוללת מתח גבוה ברצפה, מהפך, מנוע הנעה אחורי עם תיבת הפחתה, מטען מובנה, שקע טעינה, ממיר DC/DC ומצבר 12 וולט',
    layout: 'sheet',
  },
  strings: {
    prevAria: 'חזרה למצב הקודם', nextAria: 'מעבר למצב הבא', stepping: 'עובר מצב',
    prev: 'מצב קודם', next: 'מצב הבא',
    time: 'זמן בתרחיש הנסיעה',
    valueText: (phase, deg) => `${phase}, ${Math.round(deg / DEG_PER_S)} שניות`,
    chartAria: 'גרף המהירות והספק הסוללה לאורך התרחיש. גררו כדי לזוז בזמן',
  },
  cycle: 360,
  start: 20,
  phases: [
    { name: 'האצה', nick: 'מהסוללה לגלגלים', list: 'האצה', short: 'האצה', key: 'פריקה', color: C.acc,
      text: 'לוחצים על דוושת ההאצה. הסוללה נותנת זרם ישר (DC, Direct Current) גבוה, המהפך (Inverter) הופך אותו לזרם חילופין (AC, Alternating Current) תלת־פאזי, והמנוע מסובב את הגלגלים דרך תיבת ההפחתה. ההספק מהסוללה הכי גבוה.' },
    { name: 'שיוט', nick: 'מעט הספק', list: 'שיוט', short: 'שיוט', key: 'פריקה קלה', color: C.cruise,
      text: 'במהירות קבועה צריך רק להתגבר על התנגדות האוויר ועל התנגדות הגלגול. ההספק יורד, והזרם מהסוללה קטן. במהירות גבוהה יותר התנגדות האוויר גדלה מהר, ולכן גם ההספק.' },
    { name: 'בלימה רגנרטיבית', nick: 'מהגלגלים לסוללה', list: 'בלימה רגנרטיבית', short: 'רגנרציה', key: 'טעינה', color: C.regen,
      text: 'מרימים את הרגל מהדוושה. הגלגלים מסובבים את המנוע, והוא עובד כגנרטור. המהפך מיישר את הזרם (מ־AC ל־DC) ומחזיר אותו לסוללה. האנרגיה זורמת הפוך, והרכב מאט בלי לבזבז את כל האנרגיה על חום ברפידות.' },
    { name: 'חנייה וטעינה', nick: 'מהרשת לסוללה', list: 'טעינה', short: 'טעינה', key: 'טעינת AC', color: C.ac,
      text: 'הרכב חונה ומחובר לעמדת טעינה ביתית (AC). המטען המובנה (OBC, On-Board Charger) הופך את זרם החילופין מהרשת לזרם ישר וטוען את הסוללה. בטעינה מהירה (DC) הזרם עוקף את המטען המובנה ונכנס ישר לסוללה.' },
  ],
  instances: { count: 1, label: 'רכב', short: 'רכב', offset: [0] },
  driver: {
    inputLabel: 'מהירות מרבית',
    inputHint: 'מהירות השיוט בתרחיש. מהר יותר: הספק גבוה יותר בהאצה ובשיוט, ויותר אנרגיה חוזרת בבלימה.',
    input: 0.33,
    start: vmaxOf(0.33),
    target: (x) => vmaxOf(x),
    inputFormat: (x) => `${Math.round(vmaxOf(x))} קמ"ש`,
    inertia: 3,
    degPerSec: () => DEG_PER_S,
  },
  speeds: [4, 2, 1],
  speed: 1,
  gauge: { max: 140, red: 120, minor: 5, major: 20, tick: (v) => v, label: 'קמ"ש', unit: 'קמ"ש',
    value: (s) => s.rate * speedFrac(mod(s.theta, 360)), readout: (v) => Math.round(v) },
  chart: {
    label: 'מהירות והספק הסוללה',
    aria: 'גרף המהירות והספק הסוללה לאורך התרחיש. גררו כדי לזוז בזמן',
    note: 'גררו על הגרף כדי לזוז בזמן. מעל הקו: הסוללה נותנת הספק (פריקה). מתחת לקו: הסוללה מקבלת הספק (טעינה). הסולם: עד 120 קמ"ש ועד 80 kW. הזזת המחוון משנה את שני הקווים.',
    lift: {
      range: [-1, 1],
      tick: 45,
      tickLabel: (d) => `${Math.round(d / DEG_PER_S)}`,
      zeroLabel: '0',
      labelAt: 300,
      first: { label: 'זמן (שניות)' },
      curves: [
        { label: 'מהירות', color: C.cruise, dash: [], f: (t) => (speedFrac(mod(t, 360)) * curV) / 120, labelAt: 135 },
        { label: 'הספק סוללה', color: C.acc, dash: [7, 4], f: (t) => batteryKW(mod(t, 360), (curV - 30) / 90) / P_ACC, labelAt: 40 },
      ],
    },
  },
  layers: [{ key: 'casing', label: 'מרכב', on: true }, { key: 'flow', label: 'זרימת אנרגיה', on: true }],
  view: { target: [-0.1, 0.35, 0.1], dir: [6.2, 5.6, 8.2], radius: 2.55, radiusCompact: 3.2, radiusFigure: 1.95, minDist: 4, maxDist: 24,
    box: [[-2.0, -0.05, -1.0], [2.0, 1.25, 1.75]] },
  // התוויות שמוצגות בטלפון: בכל שלב רק אלה שמדברים עליהן. לוח התוויות קורא את הרשימה בכל ציור
  get compactCallouts() { const s = globalThis.__sheet; return LABELS[s ? s.api.phaseOf(s.state.phi[s.state.focus]) : 0]; },
  keyStates: [
    { at: 30, label: 'האצה' },
    { at: 135, label: 'שיוט' },
    { at: 215, label: 'בלימה רגנרטיבית' },
    { at: 315, label: 'טעינה' },
  ],
  formula: ({ phi, s }) => {
    const kw = batteryKW(phi, (s.rate - 30) / 90);
    const amps = Math.round((Math.abs(kw) * 1000) / U_BAT);
    return { kw, amps, html: `<span dir="ltr" class="formula">P = U · I = ${U_BAT} V · ${amps} A = ${Math.abs(kw).toFixed(1)} kW <bdi>${kw > 0.5 ? '(פריקה)' : kw < -0.5 ? '(טעינה)' : ''}</bdi></span>` };
  },

  build(kit, { state }) {
    const { THREE, part, ghost, toon, M, markLine, stream, scene } = kit;
    const root = new THREE.Group();
    scene.add(root);
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const DIS = new THREE.Color(C.dis), CHG = new THREE.Color(C.chg);
    const WB = 1.35, TRACK = 0.8, WR = 0.33;

    /* ---------- גלגלים ---------- */
    const TIRE = new THREE.CylinderGeometry(WR, WR, 0.24, 36).rotateX(Math.PI / 2);
    const RIM = new THREE.CylinderGeometry(WR * 0.62, WR * 0.62, 0.25, 28).rotateX(Math.PI / 2);
    const wheels = [];
    [[WB, 1], [WB, -1], [-WB, 1], [-WB, -1]].forEach(([x, side]) => {
      const g = new THREE.Group();
      g.position.set(x, WR, side * TRACK);
      root.add(g);
      g.add(part(TIRE, M.rubber), part(RIM, M.steel));
      // סימן סיבוב: פס אדום אחד דרך כל רוחב הגלגל (נראה בשני הצדדים), מהטבור עד קרוב לקצה הצמיג
      const m = markLine(WR * 0.82, WR * 0.12, { normal: 'z', width: WR * 0.26, depth: 0.262 }); g.add(m);
      wheels.push(g);
    });
    // צירים: קדמי חופשי, אחורי מונע
    root.add(part(new THREE.CylinderGeometry(0.04, 0.04, TRACK * 2 - 0.2, 10).rotateX(Math.PI / 2).translate(WB, WR, 0), M.steel, { outline: false }));

    /* ---------- סוללת מתח גבוה ברצפה ---------- */
    const battery = new THREE.Group();
    battery.position.set(0, 0.2, 0);
    root.add(battery);
    const modMats = [];
    battery.add(part(new THREE.BoxGeometry(2.1, 0.06, 1.3).translate(0, -0.08, 0), M.dark));
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) {
      const mat = toon('#cbd5e1');
      modMats.push(mat);
      const b = part(new THREE.BoxGeometry(0.31, 0.14, 0.56), mat, { edges: 10 });
      b.position.set(-0.85 + i * 0.34, 0.02, j ? 0.3 : -0.3);
      battery.add(b);
    }
    battery.add(ghost(new THREE.BoxGeometry(2.16, 0.24, 1.36)));

    /* ---------- יחידת ההנעה האחורית: מנוע, תיבת הפחתה, מהפך ---------- */
    const motor = new THREE.Group();
    motor.position.set(-WB, WR, 0.18);
    root.add(motor);
    motor.add(part(new THREE.CylinderGeometry(0.2, 0.2, 0.42, 32).rotateX(Math.PI / 2), toon('#a4afbe'), { edges: 24 }));
    const rotorMark = markLine(0.15, 0.03, { normal: 'z', width: 0.065 }); rotorMark.position.z = 0.213; motor.add(rotorMark);
    const reducer = part(new THREE.BoxGeometry(0.34, 0.36, 0.2), M.steel);
    reducer.position.set(0, 0, -0.3);
    motor.add(reducer);
    root.add(part(new THREE.CylinderGeometry(0.035, 0.035, TRACK * 2 - 0.2, 10).rotateX(Math.PI / 2).translate(-WB, WR, 0), M.steel, { outline: false }));
    const inverter = part(new THREE.BoxGeometry(0.42, 0.14, 0.5), toon('#9aa6b6'));
    inverter.position.set(-WB, WR + 0.3, 0.12);
    root.add(inverter);

    /* ---------- טעינה ו־12 וולט ---------- */
    const obc = part(new THREE.BoxGeometry(0.3, 0.12, 0.3), toon('#9aa6b6'));
    obc.position.set(-0.75, 0.48, -0.45);
    root.add(obc);
    const port = part(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 20).rotateX(Math.PI / 2), M.dark);
    port.position.set(-0.95, 0.62, -0.86);
    root.add(port);
    const dcdc = part(new THREE.BoxGeometry(0.26, 0.1, 0.24), toon('#9aa6b6'));
    dcdc.position.set(0.95, 0.45, 0.3);
    root.add(dcdc);
    const lv = part(new THREE.BoxGeometry(0.28, 0.2, 0.18), toon('#475569'));
    lv.position.set(1.4, 0.55, 0.35);
    root.add(lv);
    // עמדת טעינה ביתית וכבל: מוצגים רק בזמן החנייה
    const station = new THREE.Group();
    root.add(station);
    station.add(part(new THREE.BoxGeometry(0.16, 1.1, 0.12).translate(-0.95, 0.55, -1.55), toon('#e2e8f0')));
    station.add(part(new THREE.BoxGeometry(0.22, 0.3, 0.1).translate(-0.95, 0.95, -1.5), toon('#94a3b8')));
    const plugCurve = new THREE.CatmullRomCurve3([V3(-0.95, 0.85, -1.45), V3(-0.95, 0.35, -1.25), V3(-0.95, 0.5, -1.0), V3(-0.95, 0.62, -0.9)]);
    station.add(part(new THREE.TubeGeometry(plugCurve, 24, 0.025, 8), M.dark, { edges: false }));

    /* ---------- כבלים ---------- */
    const cable = (pts, col, r = 0.028) => root.add(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, r, 8), toon(col), { edges: false }));
    const P_BAT_INV = [V3(-0.98, 0.26, 0.2), V3(-1.15, 0.36, 0.2), V3(-1.3, 0.6, 0.15), V3(-WB, WR + 0.24, 0.12)];
    const P_INV_MOT = [V3(-WB + 0.1, WR + 0.24, 0.3), V3(-WB + 0.12, WR + 0.18, 0.34), V3(-WB + 0.05, WR + 0.12, 0.36)];
    const P_PORT_OBC = [V3(-0.95, 0.62, -0.84), V3(-0.85, 0.6, -0.7), V3(-0.78, 0.52, -0.55)];
    const P_OBC_BAT = [V3(-0.7, 0.44, -0.33), V3(-0.62, 0.36, -0.2), V3(-0.6, 0.27, -0.1)];
    const P_BAT_DC = [V3(0.98, 0.26, 0.2), V3(1.0, 0.36, 0.25), V3(0.97, 0.42, 0.3)];
    const P_DC_LV = [V3(1.08, 0.45, 0.3), V3(1.2, 0.5, 0.33), V3(1.3, 0.55, 0.35)];
    cable(P_BAT_INV, C.hv); cable(P_INV_MOT, C.hv, 0.02); cable(P_PORT_OBC, C.hv); cable(P_OBC_BAT, C.hv); cable(P_BAT_DC, C.hv, 0.02); cable(P_DC_LV, C.lv, 0.02);

    /* ---------- זרימת אנרגיה ---------- */
    const flow = new THREE.Group();
    root.add(flow);
    const sDrive = stream([...P_BAT_INV, ...P_INV_MOT.slice(1)], DIS, { count: 26, size: 7, parent: flow });
    const sCharge = stream([...P_PORT_OBC, ...P_OBC_BAT], CHG, { count: 18, size: 7, parent: flow });
    const sLv = stream([...P_BAT_DC, ...P_DC_LV], new THREE.Color(C.lv), { count: 10, size: 5, parent: flow });
    sLv.mat.opacity = 0.8;

    /* ---------- כביש: פסים שזזים לאחור לפי המהירות ---------- */
    const dashes = new THREE.Group();
    root.add(dashes);
    const DASH = new THREE.BoxGeometry(0.34, 0.01, 0.06);
    const dashMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8 });
    for (let k = 0; k < 8; k++) { const d = new THREE.Mesh(DASH, dashMat); d.position.set(-2.1 + k * 0.6, 0.005, 1.45); dashes.add(d); }
    const roadEdge = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V3(-2.3, 0.004, 1.2), V3(2.3, 0.004, 1.2)]), new THREE.LineBasicMaterial({ color: 0x94a3b8 }));
    root.add(roadEdge);

    /* ---------- מרכב (קווים נסתרים) ---------- */
    const casing = new THREE.Group();
    root.add(casing);
    const body = ghost(new THREE.BoxGeometry(3.7, 0.55, 1.72)); body.position.set(0, 0.62, 0); casing.add(body);
    const cabin = ghost(new THREE.BoxGeometry(1.9, 0.45, 1.5)); cabin.position.set(-0.2, 1.12, 0); casing.add(cabin);

    /* ---------- pose ---------- */
    let lastTheta = state.theta, wheelAng = 0, road = 0, chargeVis = 0;
    function pose(theta, dt, s) {
      const step = Math.abs(theta - lastTheta) < 180 ? theta - lastTheta : 0;
      lastTheta = theta;
      const phi = mod(theta, 360);
      const vmax = curV = s.rate;
      const v = speedFrac(phi) * vmax;                       // קמ"ש
      const kw = batteryKW(phi, (vmax - 30) / 90);
      // מרחק שעבר בצעד הזה (במטרים) -> סיבוב הגלגל
      const meters = (v / 3.6) * (step / DEG_PER_S);
      wheelAng += meters / 0.33;
      road = mod(road + meters * 0.6, 0.6);
      for (const w of wheels) w.rotation.z = -wheelAng;
      motor.rotation.z = 0;
      rotorMark.rotation.z = -wheelAng * GEAR;
      dashes.position.x = -road;

      const k = clamp01(Math.abs(kw) / P_ACC);
      sDrive.mat.color.copy(kw >= 0 ? DIS : CHG);
      sDrive.mat.opacity = mode(phi) === 3 ? 0 : clamp01(k * 3);
      sDrive.advance(step * (kw / P_ACC) * 0.02);
      const charging = mode(phi) === 3 ? clamp01(-kw / P_AC) : 0;
      sCharge.mat.opacity = charging;
      sCharge.advance(step * charging * 0.012);
      sLv.advance(Math.abs(step) * 0.004);
      chargeVis += ((mode(phi) === 3 ? 1 : 0) - chargeVis) * Math.min(1, dt * 5 + (Math.abs(step) > 5 ? 1 : 0));
      station.visible = chargeVis > 0.05;
      station.scale.setScalar(Math.max(0.001, chargeVis));
      for (const m of modMats) m.color.set('#cbd5e1').lerp(kw >= 0 ? DIS : CHG, Math.min(0.85, k * 2.2));
    }

    const dir = (phi, kw) => (mode(phi) === 3 ? 'רשת ← מטען מובנה ← סוללה' : kw > 0.5 ? 'סוללה ← מהפך ← מנוע ← גלגלים' : kw < -0.5 ? 'גלגלים ← מנוע (גנרטור) ← מהפך ← סוללה' : '–');
    const kwOf = (phi, s) => batteryKW(phi, (s.rate - 30) / 90);
    return {
      root,
      pose,
      setLayer(key, on) {
        if (key === 'casing') casing.visible = on;
        if (key === 'flow') flow.visible = on;
      },
      callouts: [
        { n: 1, name: 'סוללת מתח גבוה, 400 וולט', short: 'סוללה \u2066400 V\u2069', at: (v) => v.set(0.3, 0.32, -0.62) },
        { n: 2, name: 'מהפך (Inverter)', short: 'מהפך', at: (v) => inverter.localToWorld(v.set(0, 0.07, 0)) },
        { n: 3, name: 'מנוע הנעה', at: (v) => motor.localToWorld(v.set(0, 0.2, 0.15)) },
        { n: 4, name: 'תיבת הפחתה (9:1)', short: 'הפחתה 9:1', at: (v) => motor.localToWorld(v.set(0, 0.18, -0.3)) },
        { n: 5, name: 'גלגל מונע', at: (v) => v.set(-WB, WR * 1.9, -TRACK) },
        { n: 6, name: 'מטען מובנה (OBC)', short: 'מטען מובנה', at: (v) => obc.localToWorld(v.set(0, 0.06, 0)) },
        { n: 7, name: 'שקע טעינה', at: (v) => port.localToWorld(v.set(0, 0, -0.03)) },
        { n: 8, name: 'ממיר DC/DC', at: (v) => dcdc.localToWorld(v.set(0, 0.05, 0)) },
        { n: 9, name: 'מצבר 12 וולט', short: 'מצבר \u206612 V\u2069', at: (v) => lv.localToWorld(v.set(0, 0.1, 0)) },
        { n: 10, name: 'כבלי מתח גבוה (כתומים)', short: 'כבלים כתומים', at: (v) => v.set(-1.2, 0.42, 0.2) },
      ],
      readouts: [
        { label: 'מצב', value: ({ phase }) => ['האצה', 'שיוט', 'בלימה רגנרטיבית', 'חנייה וטעינה'][phase] },
        { label: 'מהירות', value: ({ phi, s }) => `${Math.round(speedFrac(phi) * s.rate)} קמ"ש` },
        { label: 'הספק סוללה', value: ({ phi, s }) => { const kw = kwOf(phi, s); return kw > 0.5 ? { text: `${kw.toFixed(1)} kW פריקה`, cls: 'hot' } : kw < -0.5 ? { text: `${(-kw).toFixed(1)} kW טעינה`, cls: 'on' } : '0 kW'; } },
        { label: 'זרם סוללה', value: ({ phi, s }) => `${Math.round((Math.abs(kwOf(phi, s)) * 1000) / U_BAT)} A` },
        { label: 'כיוון האנרגיה', value: ({ phi, s }) => dir(phi, kwOf(phi, s)) },
        { label: 'מצב טעינה (SOC)', value: ({ phi }) => `${socAt(phi).toFixed(1)}%` },
        { label: 'מערכת 12 וולט', value: () => 'ממיר DC/DC: 14 וולט' },
      ],
    };
  },
};

export { speedFrac, batteryKW, socAt, mode };
