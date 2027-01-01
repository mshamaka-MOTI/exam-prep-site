/* =========================================================================
   מנגנון: ממסרת הינע סופי ודיפרנציאל, בתלת־ממד. מודל מקורי לאתר מוטיטק,
   כתוב במבנה של מנגנוני Inkworks (רישיון MIT).

   סבבת 11 שיניים, עטרה 41 שיניים: i0 = 41 / 11 ≈ 3.73. רוחב מסלול 1.5 מ', רדיוס גלגל 0.3 מ'.
   התרחיש (theta, 360° = 30 שניות):
     0–80     נסיעה ישרה: שני הגלגלים כמו העטרה, הלוויינים לא מסתובבים על הציר שלהם.
     80–170   פנייה שמאלה (רדיוס 10 מ'): החיצוני (ימין) מהר יותר, הפנימי לאט יותר.
     170–260  פנייה חדה (רדיוס 4.5 מ'): ההפרש גדל.
     260–360  הגלגל השמאלי על קרח, הימני עומד: השמאלי מסתובב פי 2 מהעטרה.
   צירים: קדימה = ‎+Z (גל ההינע בא מהמנוע שבחזית), ולכן שמאל של הרכב = ‎+X וימין = ‎−X. המבט ההתחלתי הוא מלפנים.
   תמיד: n_L + n_R = 2 · n_crown. הערכים לדוגמה בלבד.
   ========================================================================= */
import { mod } from 'inkworks/kit.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ZP = 11, ZC = 41, I0 = ZC / ZP, TRACK = 1.5, R_DYN = 0.3, T_SHAFT = 300;
const B = [0, 80, 170, 260];
const RADII = [Infinity, 10, 4.5];
const fmt = (x, d = 1) => x.toFixed(d).replace(/\.0+$/, '');
let curN = 1500;   // סל"ד גל ההינע

const phaseIdx = (phi) => (phi < 80 ? 0 : phi < 170 ? 1 : phi < 260 ? 2 : 3);
/** יחס מהירות כל גלגל למהירות העטרה בשלב p. */
function kOf(p) {
  if (p === 3) return [2, 0];
  const R = RADII[p];
  if (!Number.isFinite(R)) return [1, 1];
  return [(R - TRACK / 2) / R, (R + TRACK / 2) / R];
}
/** מעבר רך בין שלבים (12°), כדי שהגלגלים לא יקפצו. */
function kAt(phi) {
  const p = phaseIdx(phi), k = kOf(p);
  const b = B[p], u = clamp((phi - b) / 12);
  if (p === 0 || u >= 1) return k;
  const k0 = kOf(p - 1), e = u * u * (3 - 2 * u);
  return [k0[0] + (k[0] - k0[0]) * e, k0[1] + (k[1] - k0[1]) * e];
}
const nCrown = (n = curN) => n / I0;
const wheels = (phi, n = curN) => { const [a, b] = kAt(phi); const c = nCrown(n); return [a * c, b * c]; };
/** מספרים שלמים לתצוגה, כך שתמיד n_L + n_R = 2 · n_crown גם אחרי העיגול. */
const shown = (phi) => { const c = Math.round(nCrown()), l = Math.round(kAt(phi)[0] * c); return [l, 2 * c - l, c]; };
const kmh = (rpm) => (rpm * 2 * Math.PI * R_DYN / 60) * 3.6;

const C = { straight: '#2f7de1', turn: '#d98e04', sharp: '#e5482f', ice: '#7c3aed', L: '#2f7de1', R: '#e5482f', crown: '#7b8494' };

export default {
  id: 'diff3d',
  meta: {
    pageTitle: 'הדיפרנציאל בתלת־ממד',
    fig: 'איור 10',
    caption: 'סבבת 11 שיניים · עטרה 41 שיניים · i₀ ≈ 3.73 · רוחב מסלול 1.5 מ\' · רדיוס גלגל 0.3 מ\'',
    title: 'איך <em>הדיפרנציאל</em> נותן לגלגלים להסתובב במהירויות שונות',
    lede: 'הסבבת מסובבת את העטרה, והעטרה מסובבת את בית הדיפרנציאל. בתוך הבית גלגלי הלוויין מחלקים את התנועה בין שני גלגלי הצד. בנסיעה ישרה הם לא מסתובבים על הציר שלהם, ובפנייה הם מסתובבים ומאפשרים לגלגל החיצוני לרוץ מהר יותר.',
    titleBlock: { title: 'הינע סופי ודיפרנציאל', dwg: 'DIFF-11-41', scale: 'ללא קנה מידה' },
    alt: 'מודל תלת־ממדי של ממסרת הינע סופי: גל הינע עם סבבת קטנה, עטרה גדולה, בית דיפרנציאל שקוף, שני גלגלי לוויין על ציר, שני גלגלי צד, צירי גלגלים ושני גלגלים. חץ ירוק על הכביש מראה את כיוון הנסיעה, והמבט הוא מלפנים: הגלגל הימני של הרכב בצד שמאל של התמונה',
    layout: 'sheet',
  },
  strings: {
    prevAria: 'חזרה לשלב הקודם', nextAria: 'מעבר לשלב הבא', stepping: 'עובר שלב',
    prev: 'שלב קודם', next: 'שלב הבא',
    time: 'זמן',
    valueText: (phase, deg) => { const [l, r] = shown(deg); return `${phase}, שמאל ${l}, ימין ${r} סל"ד`; },
    chartAria: 'גרף מהירות שני הגלגלים ביחס לעטרה לאורך התרחיש. גררו כדי לזוז בזמן',
  },
  cycle: 360,
  start: 40,
  bounds: () => B,
  phases: [
    { name: 'נסיעה ישרה', nick: 'שני הגלגלים שווים', list: 'ישר', short: 'ישר', key: 'הלוויינים עומדים', color: C.straight,
      text: 'הסבבת מסתובבת מהר, והעטרה, שיש לה פי 3.73 שיניים, לאט יותר ובזווית של 90°. בנסיעה ישרה שני הגלגלים עוברים אותה דרך. גלגלי הלוויין מסתובבים יחד עם הבית, אבל לא על הציר שלהם, ולכן כל המכלול מסתובב כגוף אחד: שני הגלגלים במהירות העטרה.' },
    { name: 'פנייה', nick: 'רדיוס 10 מ\'', list: 'פנייה', short: 'פנייה', key: 'הלוויינים מסתובבים', color: C.turn,
      text: 'פנייה שמאלה: הגלגל הימני (החיצוני) עובר דרך ארוכה יותר. גלגלי הלוויין מתחילים להסתובב על הציר שלהם: גלגל הצד הימני מקבל תוספת מהירות, והשמאלי מאבד בדיוק אותה כמות. הסכום נשאר קבוע: n_L + n_R = 2 · n_crown.' },
    { name: 'פנייה חדה', nick: 'רדיוס 4.5 מ\'', list: 'חדה', short: 'חדה', key: 'ההפרש גדל', color: C.sharp,
      text: 'בפנייה חדה ההפרש בין הגלגלים גדל, והלוויינים מסתובבים מהר יותר. המומנט עדיין מתחלק שווה בין שני הגלגלים. בלי דיפרנציאל אחד הגלגלים היה חייב להחליק על הכביש בכל פנייה.' },
    { name: 'גלגל על קרח', nick: 'פי 2 מהעטרה', list: 'קרח', short: 'קרח', key: 'גלגל אחד עומד', color: C.ice,
      text: 'הגלגל השמאלי על קרח, הימני עומד. המומנט בדיפרנציאל רגיל שווה בשני הצדדים, ולכן הוא מוגבל לאחיזה הקטנה של הגלגל המחליק. הגלגל על הקרח מסתובב פי 2 ממהירות העטרה, והרכב לא זז. הפתרונות: נעילת דיפרנציאל, דיפרנציאל מוגבל החלקה (LSD) או בקרת משיכה.' },
  ],
  instances: { count: 1, label: 'דיפרנציאל', short: 'דיפרנציאל', offset: [0] },
  driver: {
    inputLabel: 'סל"ד גל ההינע',
    inputHint: 'המהירות של גל ההינע (והסבבת). העטרה מסתובבת לאט פי 3.73.',
    input: 0.5,
    start: 1500,
    target: (x) => 3000 * x,
    inputFormat: (x) => `${Math.round(3000 * x)} סל"ד`,
    inertia: 3,
    degPerSec: () => 12,
  },
  speeds: [4, 2, 1],
  speed: 1,
  gauge: { max: 1600, red: 1400, minor: 50, major: 400, tick: (v) => v, label: 'סל"ד גלגל ימין', unit: 'rpm',
    value: (s) => wheels(mod(s.phi[0], 360))[1], readout: (v) => Math.round(v) },
  chart: {
    label: 'מהירות הגלגלים',
    aria: 'גרף מהירות שני הגלגלים ביחס לעטרה לאורך התרחיש. גררו כדי לזוז בזמן',
    note: 'גררו על הגרף כדי לזוז בזמן. אפור: העטרה. כחול: גלגל שמאל. אדום: גלגל ימין. בכל רגע הממוצע של שני הגלגלים שווה למהירות העטרה. על הקרח: שמאל פי 2, ימין 0.',
    lift: {
      range: [0, 1],
      tick: 60,
      tickLabel: (d) => `${Math.round(d / 12)}`,
      labelAt: 330,
      first: { label: 'זמן (שניות)' },
      marks: [{ at: 80, label: 'פנייה' }, { at: 260, label: 'קרח' }],
      curves: [
        { label: 'עטרה', color: C.crown, dash: [2, 3], f: () => 0.05 + 0.85 * 0.5, labelAt: 30 },
        { label: 'שמאל', color: C.L, dash: [], f: (t) => 0.05 + 0.85 * kAt(Math.min(t, 359.9))[0] / 2, labelAt: 300 },
        { label: 'ימין', color: C.R, dash: [6, 4], f: (t) => 0.05 + 0.85 * kAt(Math.min(t, 359.9))[1] / 2, labelAt: 200 },
      ],
    },
  },
  layers: [{ key: 'housing', label: 'בית הסרן', on: true }, { key: 'case', label: 'בית הדיפרנציאל', on: true }, { key: 'wheels', label: 'גלגלים', on: true }],
  view: { target: [0, 0, 0.15], dir: [0.9, 0.75, 1.5], radius: 1.2, radiusCompact: 1.5, radiusFigure: 0.8, minDist: 0.6, maxDist: 12,
    box: [[-1.05, -0.35, -0.4], [1.05, 0.35, 1.0]] },
  compactCallouts: [1, 2, 4, 5, 10],
  keyStates: [
    { at: 40, label: 'נסיעה ישרה' },
    { at: 125, label: 'פנייה' },
    { at: 215, label: 'פנייה חדה' },
    { at: 310, label: 'גלגל על קרח' },
  ],
  formula: ({ s }) => {
    const phi = mod(s.phi[0], 360), [l, r, c] = shown(phi);
    return { html: `<span dir="ltr" class="formula">n<sub>L</sub> + n<sub>R</sub> = 2 · n<sub>crown</sub> → ${l} + ${r} = 2 × ${c} = ${l + r}</span>` };
  },

  build(kit) {
    const { THREE, part, ghost, toon, M, xCyl, markLine, axialMark, scene } = kit;
    const root = new THREE.Group();
    scene.add(root);

    /** גלגל שיניים קוני (משונן) לאורך Y: בסיס רחב ב־y=-h/2, צר ב־y=+h/2. */
    function bevel(rBase, rTip, h, teeth, depth = 0.16, hole = 0) {
      const N = teeth * 4, pos = [];
      const prof = (k) => ((k % 4) < 2 ? 1 : 1 - depth);
      const P = (k, top) => { const a = (k / N) * Math.PI * 2, r = (top ? rTip : rBase) * prof(k); return [Math.cos(a) * r, top ? h / 2 : -h / 2, Math.sin(a) * r]; };
      for (let k = 0; k < N; k++) {
        const a0 = P(k, false), a1 = P(k + 1, false), b0 = P(k, true), b1 = P(k + 1, true);
        pos.push(...a0, ...b0, ...a1, ...a1, ...b0, ...b1);
        if (hole) {
          // פנים טבעתיות עם חור במרכז (העטרה)
          const H = (k, y) => { const a = (k / N) * Math.PI * 2; return [Math.cos(a) * hole, y, Math.sin(a) * hole]; };
          const h0 = H(k, -h / 2), h1 = H(k + 1, -h / 2), t0 = H(k, h / 2), t1 = H(k + 1, h / 2);
          pos.push(...h0, ...a0, ...a1, ...h0, ...a1, ...h1);
          pos.push(...t0, ...b1, ...b0, ...t0, ...t1, ...b1);
          pos.push(...h0, ...h1, ...t0, ...t0, ...h1, ...t1);
        } else {
          pos.push(0, -h / 2, 0, ...a0, ...a1);
          pos.push(0, h / 2, 0, ...b1, ...b0);
        }
      }
      const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      return g;
    }

    // מידות
    const R_SIDE = 0.085, R_SPID = 0.06, X_SIDE = 0.11, Y_SPID = 0.11;
    const X_CROWN = 0.17, R_CROWN = 0.4, X_PIN = 0.06, R_PIN = 0.072, Z_PIN = 0.37;

    /* ---------- סבבת וגל הינע (ציר Z) ---------- */
    const pinG = new THREE.Group();
    pinG.position.set(X_PIN, 0, 0);
    root.add(pinG);
    const pinGeo = bevel(R_PIN, R_PIN * 0.62, 0.11, ZP, 0.22).rotateX(-Math.PI / 2);   // הצד הצר כלפי -Z: הקודקוד פונה למרכז העטרה (ציר הגלגלים)
    const pinion = part(pinGeo, toon('#f6b73c'), { edges: 50 });
    pinion.position.z = Z_PIN;
    pinG.add(pinion);
    const shaftGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.75, 20).rotateX(Math.PI / 2).translate(0, 0, Z_PIN + 0.43);
    pinG.add(part(shaftGeo, M.steel));
    const yoke = part(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 24).rotateX(Math.PI / 2).translate(0, 0, Z_PIN + 0.8), M.dark);
    pinG.add(yoke);
    const pinMark = markLine(0.05, 0.03, { normal: 'z', color: '#161b26' });
    pinMark.position.z = Z_PIN + 0.6;
    pinG.add(pinMark);

    /* ---------- עטרה + בית הדיפרנציאל (מסתובבים יחד סביב X) ---------- */
    const caseG = new THREE.Group();
    root.add(caseG);
    // עטרה קונית: השיניים על הפנים המשופעות שפונות לסבבת (כלפי -X)
    const crown = part(bevel(R_CROWN, R_CROWN - 0.09, 0.08, ZC, 0.1, 0.17).rotateZ(Math.PI / 2), toon('#a9c7dc'), { edges: 50 });
    crown.position.x = X_CROWN;
    caseG.add(crown);
    const crownMark = markLine(0.08, 0.22, { normal: 'x' });
    crownMark.position.x = X_CROWN + 0.045;
    caseG.add(crownMark);
    const caseVis = new THREE.Group();
    caseG.add(caseVis);
    const shell = part(xCyl(0.165, 0.3, 40, true), M.glass, { edges: false, outline: false });
    caseVis.add(shell);
    const ringL = part(xCyl(0.17, 0.03, 40), M.dark); ringL.position.x = -0.15; caseVis.add(ringL);
    const caseMark = axialMark(0.17, 0.06, { width: 0.05 }); caseMark.position.x = -0.15; caseVis.add(caseMark);
    // ציר הלוויינים (לאורך Y בתוך הבית)
    const crossPin = part(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 16), M.steel);
    caseG.add(crossPin);
    // גלגלי לוויין: שניים, על הציר, הצד הצר כלפי המרכז
    const spiders = [1, -1].map((sg) => {
      const g = new THREE.Group();
      g.position.y = sg * Y_SPID;
      const geo = bevel(R_SPID, R_SPID * 0.6, 0.07, 10, 0.22);
      if (sg > 0) geo.rotateX(Math.PI);           // הצד הצר למטה (למרכז)
      const m = part(geo, toon('#e5482f'), { edges: 50 });
      g.add(m);
      const mk = markLine(0.03, 0.025, { normal: 'z', color: '#161b26' });
      mk.rotation.x = Math.PI / 2;                // הסימון על הפנים שמאונכות ל־Y
      mk.position.y = sg * 0.04;
      g.add(mk);
      caseG.add(g);
      return g;
    });

    /* ---------- גלגלי צד, צירים וגלגלים (כל צד מסתובב לבד סביב X) ---------- */
    // sides[0] הוא הגלגל הימני (x<0), sides[1] הוא השמאלי (x>0)
    const sides = [-1, 1].map((sg) => {
      const g = new THREE.Group();
      root.add(g);
      const geo = bevel(R_SIDE, R_SIDE * 0.62, 0.07, 14, 0.2).rotateZ(sg > 0 ? Math.PI / 2 : -Math.PI / 2);  // הצד הצר כלפי המרכז
      const gear = part(geo, toon('#7fd1a8'), { edges: 50 });
      gear.position.x = sg * X_SIDE;
      g.add(gear);
      const axle = part(xCyl(0.03, 0.72, 20), M.steel);
      axle.position.x = sg * (X_SIDE + 0.36);
      g.add(axle);
      const axMark = axialMark(0.03, 0.12); axMark.position.x = sg * 0.4; g.add(axMark);
      const wheel = new THREE.Group();
      wheel.position.x = sg * 0.88;
      g.add(wheel);
      wheel.add(part(xCyl(0.3, 0.17, 40), M.rubber, { edges: 40 }));
      wheel.add(part(xCyl(0.19, 0.18, 32), M.alloy, { edges: 40 }));
      const wMark = markLine(0.1, 0.19, { normal: 'x' }); wMark.position.x = sg * 0.095; wheel.add(wMark);
      return { g, wheel };
    });

    /* ---------- בית הסרן (קווים נסתרים) ---------- */
    const housing = new THREE.Group();
    root.add(housing);
    const bowl = ghost(new THREE.SphereGeometry(0.48, 24, 16).scale(0.75, 1, 1), 25);
    bowl.position.set(0.03, 0, 0.02);
    housing.add(bowl);
    for (const sg of [-1, 1]) {
      const tube = ghost(xCyl(0.06, 0.4, 16, true), 25);
      tube.position.x = sg * 0.55;
      housing.add(tube);
    }
    const neck = ghost(new THREE.CylinderGeometry(0.09, 0.11, 0.3, 16, 1, true).rotateX(Math.PI / 2), 25);
    neck.position.set(X_PIN, 0, Z_PIN + 0.12);
    housing.add(neck);

    /* ---------- חץ "קדימה" על הכביש, בין העטרה לגלגל השמאלי ---------- */
    const fwd = new THREE.Group();
    fwd.position.set(0.5, -0.3, 0.15);
    root.add(fwd);
    const fwdMat = toon('#16a34a');
    fwd.add(part(new THREE.BoxGeometry(0.07, 0.02, 0.36).translate(0, 0, 0.13), fwdMat));
    const head = new THREE.Shape([new THREE.Vector2(-0.085, 0), new THREE.Vector2(0.085, 0), new THREE.Vector2(0, 0.17)]);
    fwd.add(part(new THREE.ExtrudeGeometry(head, { depth: 0.02, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, 0.01, 0.31), fwdMat));

    // זוויות מצטברות (מעלות סיבוב אמיתיות, בהאטה כדי שהעין תעקוב)
    const SLOW = 0.075;
    let aC = 0, aL = 0, aR = 0;
    function pose(theta, dt, state) {
      if (state && Number.isFinite(state.rate)) curN = state.rate;
      const phi = mod(theta, 360);
      if (state && state.playing && dt > 0) {
        const c = (nCrown() / 60) * 360 * SLOW * dt / (state.slow || 1);
        const [kl, kr] = kAt(phi);
        aC += c; aL += c * kl; aR += c * kr;
      } else if (state && (state.scrubbing || state.tween)) {
        // בגרירה או במעבר שלב: מעמידים את הגלגלים לפי הזמן, כדי שגם אז יראו תנועה
        const c = theta * 3;
        const [kl, kr] = kAt(phi);
        aC = c; aL = c * kl; aR = c * kr;
      }
      const d = Math.PI / 180;
      caseG.rotation.x = aC * d;
      sides[0].g.rotation.x = aR * d;
      sides[1].g.rotation.x = aL * d;
      pinG.rotation.z = 0;
      pinion.rotation.z = -aC * I0 * d;
      pinG.children.forEach((ch) => { if (ch !== pinion) ch.rotation.z = -aC * I0 * d; });
      // הלוויינים: מסתובבים על הציר שלהם לפי ההפרש בין גלגלי הצד. בנקודת המגע השן של הלוויין והשן של גלגל הצד נעות יחד:
      // בלוויין העליון, מול הגלגל השמאלי (x>0): ‎−s · R_SPID = (aL − aR)/2 · R_SIDE
      const s = ((aR - aL) / 2) * (R_SIDE / R_SPID) * d;
      spiders[0].rotation.y = s;
      spiders[1].rotation.y = -s;
    }

    return {
      root,
      pose,
      setLayer(key, on) {
        if (key === 'housing') housing.visible = on;
        if (key === 'case') caseVis.visible = on;
        if (key === 'wheels') sides.forEach((x) => { x.wheel.visible = on; });
      },
      callouts: [
        { n: 1, name: 'סבבת (פיניון), 11 שיניים', at: (v) => v.set(X_PIN, R_PIN, Z_PIN) },
        { n: 2, name: 'עטרה (גלגל כתר), 41 שיניים', at: (v) => v.set(X_CROWN, R_CROWN * 0.75, -R_CROWN * 0.5) },
        { n: 3, name: 'בית הדיפרנציאל', at: (v) => v.set(-0.15, 0.17, 0) },
        { n: 4, name: 'גלגלי לוויין', at: (v) => v.set(0, Y_SPID + 0.04, 0) },
        { n: 5, name: 'גלגלי צד (שמש)', at: (v) => v.set(-X_SIDE, -R_SIDE, 0) },
        { n: 6, name: 'ציר גלגל', at: (v) => v.set(-0.5, 0.03, 0) },
        { n: 7, name: 'גלגל שמאל (פנימי בפנייה)', at: (v) => v.set(0.88, 0.3, 0) },
        { n: 8, name: 'גלגל ימין (חיצוני בפנייה)', at: (v) => v.set(-0.88, 0.3, 0) },
        { n: 9, name: 'גל הינע', at: (v) => v.set(X_PIN, 0.04, Z_PIN + 0.45) },
        { n: 10, name: 'קדימה: כיוון הנסיעה', at: (v) => v.set(0.5, -0.29, 0.47) },
      ],
      readouts: [
        { label: 'מצב', value: ({ phi }) => ['נסיעה ישרה', 'פנייה שמאלה, R = 10 מ\'', 'פנייה חדה, R = 4.5 מ\'', 'שמאל על קרח'][phaseIdx(phi)] },
        { label: 'גל ההינע', value: () => `${Math.round(curN)} סל"ד` },
        { label: 'עטרה', value: () => `${Math.round(nCrown())} סל"ד` },
        { label: 'גלגל שמאל', value: ({ phi }) => `${shown(phi)[0]} סל"ד` },
        { label: 'גלגל ימין', value: ({ phi }) => `${shown(phi)[1]} סל"ד` },
        { label: 'לוויינים על הציר', value: ({ phi }) => { const [l, r] = wheels(phi); const s = Math.abs(r - l) / 2 * (R_SIDE / R_SPID); return s < 1 ? 'עומדים' : `${Math.round(s)} סל"ד`; } },
        { label: 'מהירות הרכב', value: ({ phi }) => (phaseIdx(phi) === 3 ? '0 קמ"ש' : `${Math.round(kmh(nCrown()))} קמ"ש`) },
        { label: 'מומנט לכל גלגל', value: ({ phi }) => (phaseIdx(phi) === 3 ? { text: 'קטן, לפי הקרח', cls: 'hot' } : `${Math.round(T_SHAFT * I0 / 2)} N·m`) },
      ],
    };
  },
};

export { wheels, kAt, nCrown };
