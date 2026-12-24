/* =========================================================================
   מנגנון: ממסרה פלנטרית (Planetary gear set) בתלת־ממד: שמש, שלושה מזלות על נושא, וטבעת.
   כתוב במבנה של מנגנוני Inkworks (רישיון MIT), לאתר מוטיטק. מודל מקורי.

   התלמיד בוחר כניסה, יציאה, ומה עושה האלמנט השלישי (בלום, חופשי או נעול לכניסה).
   את המהירויות קובעת משוואת ויליס (planetary-math.js): n_s·Z_s + n_r·Z_r = n_c·(Z_s+Z_r).
   כל אלמנט מסתובב לפי המהירות שלו (state.mech.th), ולכן הזוויות מקיימות את ויליס בכל רגע,
   והשיניים נשארות שלובות. מצב שני: חלוקת הספק ברכב היברידי (THS).
   ========================================================================= */
import { D2R, clamp01 } from 'inkworks/kit.js';
import { Z, PLANETS, NAMES, SHORT, MEMBERS, stateOf, ths, phases, planetSpin } from '../planetary-math.js';

const CFG = { M_IN: 100, rpm0: 500, rpm1: 3000, start: 1000 };
const MOD = 0.02;                       // רדיוס הפסיעה בסצנה = MOD · Z / 2
const R = { s: MOD * Z.s / 2, p: MOD * Z.p / 2, r: MOD * Z.r / 2 };
const A = R.s + R.p;                    // מרחק מרכז המזל מהציר
const TH = 0.034;                       // גובה השן
const GW = 0.16;                        // רוחב הגלגלים
const RING_OUT = R.r + 0.11;

const COL = { s: '#d98e04', c: '#2f7de1', r: '#6b7f99', p: '#9fb4cf',
  in: '#15803d', out: '#2563eb', held: '#dc2626', free: '#64748b', locked: '#7c3aed', ths: '#7c3aed' };
const L = (x) => `⁦${x}⁩`;             // מספר בתוך טקסט עברי: מבודד משמאל לימין
const fmt = (x, d = 0) => {
  const v = Math.abs(x) < 0.5 * 10 ** -d ? 0 : x;
  return (v < 0 ? '−' : '') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
};
/** מספר בתוך משוואה: שלילי בסוגריים */
const par = (x) => { const t = fmt(Math.round(x)); return t.startsWith('−') ? `(${t})` : t; };
// הטבעת בלשון נקבה, השמש (גלגל השמש) והנושא בלשון זכר
const G = (k, male, female) => (k === 'r' ? female : male);
const rpmTxt = (n) => `${L(fmt(Math.round(n)))} סל"ד`;

/* ---------- מצבי המפתח (גם הכפתורים בשיעור, וגם "שלב קודם / הבא") ---------- */
const PRESETS = {
  low: { mode: 'gear', input: 's', output: 'c', third: 'held', label: 'הפחתה גדולה' },
  second: { mode: 'gear', input: 'r', output: 'c', third: 'held', label: 'הפחתה קטנה' },
  direct: { mode: 'gear', input: 's', output: 'c', third: 'locked', label: 'ישיר' },
  od: { mode: 'gear', input: 'c', output: 'r', third: 'held', label: 'הילוך מהיר' },
  rev: { mode: 'gear', input: 's', output: 'r', third: 'held', label: 'אחורי' },
  neutral: { mode: 'gear', input: 's', output: 'c', third: 'free', label: 'סרק' },
  ths: { mode: 'ths', mg1: 1000, engineOff: false, label: 'היברידי' },
};
const ORDER = ['low', 'second', 'direct', 'od', 'rev', 'neutral', 'ths'];
const KIND_PHASE = { reduction: 0, direct: 1, overdrive: 2, reverse: 3, neutral: 4, ths: 5 };
const KIND_NAME = { reduction: 'הפחתה', direct: 'ישיר 1:1', overdrive: 'הילוך מהיר (overdrive)', reverse: 'אחורי (הפוך)', neutral: 'סרק (neutral)', ths: 'חלוקת הספק (THS)' };

/** מצב המערכת עכשיו: מהירויות, יחס, סוג. */
function current(m, nIn) {
  if (m.mode === 'ths') {
    const nc = m.engineOff ? 0 : nIn;
    const n = ths(nc, m.mg1);
    return { kind: 'ths', n, ratio: null, nc };
  }
  const st = stateOf(m.input, m.output, m.third, nIn);
  return { ...st, kind: st.kind };
}

export default {
  id: 'planetary3d',
  meta: {
    pageTitle: 'ממסרה פלנטרית בתלת־ממד',
    fig: 'איור 08',
    caption: 'ממסרה פלנטרית · שמש 30, מזלות 24, טבעת 78 שיניים · משוואת ויליס',
    title: 'איך <em>שלושה אלמנטים</em> נותנים הפחתה, הילוך מהיר ואחורי',
    lede: 'גלגל שמש במרכז, שלושה מזלות על נושא, וטבעת עם שיניים פנימיות. בוחרים כניסה ויציאה, ובולמים את השלישי. המהירויות נקבעות ממספרי השיניים במשוואת ויליס.',
    titleBlock: { title: 'ממסרה פלנטרית', dwg: 'PGS-30-24-78', scale: 'ללא קנה מידה' },
    alt: 'מודל תלת־ממדי של ממסרה פלנטרית: גלגל שמש צהוב במרכז, שלושה מזלות על נושא כחול, טבעת אפורה עם שיניים פנימיות, ציר לכל אלמנט, ובלם רצועה ליד כל אחד',
    layout: 'sheet',
  },
  strings: {
    prev: 'מצב קודם', next: 'מצב הבא', prevAria: 'מעבר למצב הקודם', nextAria: 'מעבר למצב הבא',
    time: 'זווית', stepping: 'מחליף מצב',
    valueText: (phase) => phase,
  },
  cycle: 360,
  start: 0,
  phases: [
    { name: 'הפחתה', nick: 'יציאה איטית יותר, מומנט גדול יותר', list: 'הפחתה', short: 'הפחתה', key: 'הפחתה', color: '#d98e04',
      text: 'היציאה מסתובבת לאט יותר מהכניסה ובאותו כיוון, והמומנט ביציאה גדל באותו יחס. כשהטבעת בלומה והשמש מניעה, הנושא יוצא לאט מאוד: זו ההפחתה הגדולה, כמו הילוך ראשון. כשהשמש בלומה והטבעת מניעה, ההפחתה קטנה יותר.' },
    { name: 'ישיר', nick: 'הכול מסתובב כגוף אחד', list: 'ישיר', short: 'ישיר', key: 'ישיר 1:1', color: '#15803d',
      text: 'מצמד נועל שני אלמנטים זה לזה. אז המזלות לא יכולים להסתובב על הצירים שלהם, וכל המערכת מסתובבת כגוף אחד. היחס 1:1 (ישיר), בלי הפחתה ובלי הגדלת מומנט.' },
    { name: 'הילוך מהיר', nick: 'Overdrive: יציאה מהירה מהכניסה', list: 'מהיר', short: 'מהיר', key: 'הילוך מהיר', color: '#2f7de1',
      text: 'הנושא מניע ואחד האלמנטים האחרים בלום: היציאה מסתובבת מהר יותר מהכניסה ובאותו כיוון. יחס ההעברה קטן מ־1, והמומנט ביציאה קטן יותר. כך עובד הילוך מהיר (overdrive) לשיוט בסל"ד נמוך.' },
    { name: 'אחורי', nick: 'הנושא בלום: הכיוון מתהפך', list: 'אחורי', short: 'אחורי', key: 'אחורי', color: '#e5482f',
      text: 'כשהנושא בלום, המזלות מסתובבים במקום ומשמשים כגלגלי ביניים. השמש והטבעת מסתובבות בכיוונים הפוכים. כשהשמש מניעה, הטבעת יוצאת לאט יותר ובכיוון הפוך: הילוך אחורי עם הגדלת מומנט.' },
    { name: 'סרק', nick: 'שום דבר לא בלום', list: 'סרק', short: 'סרק', key: 'סרק', color: '#7b8494',
      text: 'אף אלמנט לא בלום ולא נעול. היציאה מחוברת לגלגלים ונשארת עומדת, והאלמנט השלישי פשוט מסתובב חופשי. אין משהו שיחזיק את כוח התגובה, ולכן לא עובר מומנט: זה מצב סרק (neutral).' },
    { name: 'חלוקת הספק', nick: 'THS: מנוע הבעירה, MG1 ו־MG2', list: 'THS', short: 'THS', key: 'היברידי', color: '#7c3aed',
      text: 'ברכב היברידי עם חלוקת הספק (Power split, כמו THS של טויוטה) מנוע הבעירה מחובר לנושא, MG1 (מנוע־גנרטור 1) לשמש, ו־MG2 (מנוע־גנרטור 2) לטבעת ולגלגלים. מהירות MG1 קובעת את היחס בין מנוע הבעירה לגלגלים, בלי הילוכים: זו תיבה רציפה חשמלית (e-CVT). כשמנוע הבעירה כבוי, הנושא עומד, MG2 מניע לבד, ו־MG1 מסתובב אחורה.' },
  ],
  instances: { count: 1, label: 'ממסרה', short: 'ממסרה', offset: [0] },
  driver: {
    inputLabel: 'סל"ד הכניסה',
    inputHint: 'מהירות האלמנט שמקבל את הכניסה. במצב היברידי זו מהירות מנוע הבעירה (על הנושא).',
    input: (CFG.start - CFG.rpm0) / (CFG.rpm1 - CFG.rpm0),
    start: CFG.start,
    target: (x) => CFG.rpm0 + x * (CFG.rpm1 - CFG.rpm0),
    inputFormat: (x) => `${fmt(Math.round((CFG.rpm0 + x * (CFG.rpm1 - CFG.rpm0)) / 50) * 50)} סל"ד`,
    inertia: 3,
    degPerSec: (rpm) => rpm * 6,
  },
  speeds: [400, 200, 100],
  speed: 200,
  layers: [{ key: 'brakes', label: 'בלמים', on: true }, { key: 'tags', label: 'תפקידים', on: true }],
  view: { target: [0.15, 0, 0], dir: [4.2, 2.0, 4.4], radius: 1.25, radiusCompact: 1.12, radiusFigure: 1.05, minDist: 1.2, maxDist: 20,
    box: [[-1.0, -0.95, -0.95], [1.45, 0.95, 0.95]] },
  compactCallouts: [1, 2, 3, 4],

  // גרף המנוף (בגיליון המלא): שלושה אלמנטים על קו אחד. המרחקים הם מספרי השיניים, והמהירויות תמיד על קו ישר: זו משוואת ויליס.
  chart: {
    figure: false,
    label: 'תרשים המנוף: מהירויות שלושת האלמנטים',
    aria: 'תרשים מנוף של הממסרה הפלנטרית: מהירויות השמש, הנושא והטבעת כקווים אנכיים. שלוש הנקודות תמיד על קו ישר אחד',
    note: 'כל קו אנכי הוא אלמנט. המרחק בין השמש לנושא הוא מספר שיני הטבעת (78), ובין הנושא לטבעת מספר שיני השמש (30). המהירויות תמיד על קו ישר אחד: זו משוואת ויליס בציור.',
    key: [{ label: 'שמש', color: COL.s }, { label: 'נושא', color: COL.c }, { label: 'טבעת', color: COL.r }],
    draw(ctx, W, H, s) {
      const m = s.mech;
      if (!m.cur) return;
      const n = m.cur.n;
      const padL = 46, padR = 16, padT = 10, padB = 16;
      const span = Z.r + Z.s;
      const X = { s: padL, c: padL + (W - padL - padR) * Z.r / span, r: W - padR };
      const top = Math.max(1200, ...MEMBERS.map((k) => Math.abs(n[k]))) * 1.1;
      const Y = (v) => padT + (H - padT - padB) * (1 - (v + top) / (2 * top));
      ctx.clearRect(0, 0, W, H);
      ctx.direction = 'ltr';
      ctx.font = '500 9.5px "IBM Plex Mono", Consolas, monospace';
      ctx.strokeStyle = 'rgba(22,27,38,.25)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(padL - 6, Y(0)); ctx.lineTo(W - padR + 4, Y(0)); ctx.stroke();
      ctx.fillStyle = 'rgba(22,27,38,.6)'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText('0', padL - 10, Y(0));
      ctx.fillText('rpm', padL - 10, padT + 4);
      for (const k of MEMBERS) {
        ctx.strokeStyle = COL[k]; ctx.lineWidth = 1.2; ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(X[k], padT); ctx.lineTo(X[k], H - padB); ctx.stroke(); ctx.setLineDash([]);
      }
      // הקו הישר דרך שלוש הנקודות
      ctx.strokeStyle = '#161b26'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(X.s, Y(n.s)); ctx.lineTo(X.r, Y(n.r)); ctx.stroke();
      for (const k of MEMBERS) {
        ctx.fillStyle = COL[k]; ctx.strokeStyle = '#161b26'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(X[k], Y(n[k]), 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#161b26'; ctx.textAlign = k === 'r' ? 'right' : 'left';
        ctx.fillText(fmt(Math.round(n[k])), X[k] + (k === 'r' ? -9 : 9), Y(n[k]) - 9);
      }
      ctx.fillStyle = 'rgba(22,27,38,.55)'; ctx.textAlign = 'center';
      ctx.fillText(`Zr = ${Z.r}`, (X.s + X.c) / 2, H - 5);
      ctx.fillText(`Zs = ${Z.s}`, (X.c + X.r) / 2, H - 5);
    },
  },

  phaseOf: (s) => KIND_PHASE[s.mech.cur?.kind] ?? 0,
  step(dir, s) {
    const m = s.mech;
    if (!m.api) return;
    const k = ORDER.indexOf(m.preset);
    m.api.command(ORDER[(k + (dir > 0 ? 1 : -1) + ORDER.length) % ORDER.length]);
  },
  formula: ({ s }) => {
    const m = s.mech, c = m.cur;
    if (!c) return { html: '' };
    const n = c.n, v = (k) => par(n[k]);
    const willis = `n<sub>s</sub>·Z<sub>s</sub> + n<sub>r</sub>·Z<sub>r</sub> = n<sub>c</sub>·(Z<sub>s</sub>+Z<sub>r</sub>) → ${v('s')}·${Z.s} + ${v('r')}·${Z.r} = ${v('c')}·${Z.s + Z.r}`;
    let tail = '';
    if (c.kind === 'ths') tail = ` · <bdi>MG2 וגלגלים:</bdi> n<sub>r</sub> = ${v('r')}`;
    else if (c.kind === 'neutral') tail = ' · i = — <bdi>(סרק)</bdi>';
    else tail = ` · i = n<sub>${m.input}</sub> / n<sub>${m.output}</sub> = ${fmt(c.ratio, 3)}`;
    return { html: `<span dir="ltr" class="formula">${willis}${tail}</span>` };
  },

  /* ---------- הלוח: מצב, בחירת כניסה / יציאה / השלישי, ומצב היברידי ---------- */
  panel() {
    const seg = (name, items) => items.map(([v, t]) => `<button type="button" class="pl-b" data-${name}="${v}" aria-pressed="false">${t}</button>`).join('');
    const mem = MEMBERS.map((k) => [k, SHORT[k]]);
    return `
    <div class="pl" dir="rtl">
      <div class="pl-row pl-mode" role="group" aria-label="סוג המערכת">
        ${seg('mode', [['gear', 'ממסרה (תיבה אוטומטית)'], ['ths', 'היברידי (THS)']])}
      </div>
      <div class="pl-pick" id="plPick">
        <div class="pl-row" role="group" aria-label="כניסה: איזה אלמנט מקבל את הסיבוב"><span class="pl-l">כניסה</span>${seg('in', mem)}</div>
        <div class="pl-row" role="group" aria-label="יציאה: איזה אלמנט מוציא את הסיבוב"><span class="pl-l">יציאה</span>${seg('out', mem)}</div>
        <div class="pl-row" role="group" aria-label="האלמנט השלישי"><span class="pl-l" id="plThird">טבעת</span>${seg('third', [['held', 'בלום'], ['free', 'חופשי'], ['locked', 'נעול לכניסה']])}</div>
      </div>
      <div class="pl-ths" id="plThs" hidden>
        <div class="pl-row"><label for="plMg1" class="pl-l">MG1</label><input type="range" id="plMg1" dir="ltr" min="-4000" max="7500" step="100" value="1000"><bdi dir="ltr" id="plMg1v">1000</bdi></div>
        <div class="pl-row"><button type="button" class="pl-b" id="plEng" aria-pressed="false">מנוע הבעירה כבוי</button><button type="button" class="pl-b" id="plStand">רכב עומד, טוען</button><button type="button" class="pl-b" id="plCruise">שיוט: MG1 עומד</button></div>
      </div>
      <p class="pl-status" id="plStatus" aria-live="polite"></p>
    </div>`;
  },

  build(kit, api) {
    const { THREE, part, ghost, toon, M, scene, markLine, axialMark, MARK_ON_RED, gearGeometry } = kit;
    const root = new THREE.Group();
    scene.add(root);
    const S = api.state;
    const m = S.mech;
    Object.assign(m, { mode: 'gear', input: 's', output: 'c', third: 'held', mg1: 1000, engineOff: false, preset: 'low',
      th: { s: 0, c: 0, r: 0 }, cur: null });
    const ph = phases();
    const cyl = (r, len, seg = 32, open = false) => new THREE.CylinderGeometry(r, r, len, seg, 1, open).rotateZ(Math.PI / 2);

    /* ---------- גלגל שמש וציר ---------- */
    const sunG = new THREE.Group(); root.add(sunG);
    sunG.add(part(gearGeometry(R.s + TH / 2, Z.s, GW, 0.05, TH), toon(COL.s), { edges: 40 }));
    const sunShaft = part(cyl(0.05, 1.35, 24), M.steel); sunShaft.position.x = 0.67; sunG.add(sunShaft);
    const sunDrum = part(cyl(0.13, 0.12, 32), toon(COL.s)); sunDrum.position.x = 1.25; sunG.add(sunDrum);
    // סימני סיבוב: פס דרך כל עובי הגלגל (נראה משני הצדדים). על השמש הכתומה הפס כהה
    const sMark = markLine(0.13, 0.145, { width: 0.08, depth: GW + 0.012, color: MARK_ON_RED }); sunG.add(sMark);
    const sMark2 = markLine(0.07, 0.055, { width: 0.06, color: MARK_ON_RED }); sMark2.position.x = 1.312; sunG.add(sMark2);
    const sMark3 = axialMark(0.13, 0.12, { width: 0.08, color: MARK_ON_RED }); sMark3.position.x = 1.25; sunG.add(sMark3);

    /* ---------- נושא המזלות: צלחת אחורית, זרועות, פינים וציר חלול ---------- */
    const carG = new THREE.Group(); root.add(carG);
    const carMat = toon(COL.c);
    const back = part(cyl(A + 0.09, 0.04, 48), carMat, { edges: 40 }); back.position.x = -GW / 2 - 0.03; carG.add(back);
    const hub = part(cyl(0.13, 0.05, 32), carMat); hub.position.x = GW / 2 + 0.035; carG.add(hub);
    const carShaft = part(cyl(0.09, 0.6, 32), carMat); carShaft.position.x = GW / 2 + 0.33; carG.add(carShaft);
    const carDrum = part(cyl(0.24, 0.12, 40), carMat); carDrum.position.x = 0.72; carG.add(carDrum);
    const cMark = markLine(0.16, 0.07, { width: 0.08 }); cMark.position.x = 0.782; carG.add(cMark);
    const cMark2 = axialMark(0.24, 0.12, { width: 0.1 }); cMark2.position.x = 0.72; carG.add(cMark2);
    const planets = [];
    const planetMat = toon(COL.p);
    for (let i = 0; i < PLANETS; i++) {
      const phi = ph.carrier[i] * D2R, y = A * Math.cos(phi), z = A * Math.sin(phi);
      const arm = part(new THREE.BoxGeometry(0.05, A, 0.07), carMat);
      arm.position.set(GW / 2 + 0.035, y / 2, z / 2); arm.rotation.x = phi - Math.PI / 2; carG.add(arm);
      const pin = part(cyl(0.035, GW + 0.11, 16), M.steel); pin.position.set(0, y, z); carG.add(pin);
      const pg = new THREE.Group(); pg.position.set(0, y, z); carG.add(pg);
      pg.add(part(gearGeometry(R.p + TH / 2, Z.p, GW * 0.92, 0.045, TH), planetMat, { edges: 40 }));
      const pm = markLine(0.15, 0.06, { width: 0.07, depth: GW * 0.92 + 0.012 }); pg.add(pm);
      planets.push(pg);
    }

    /* ---------- הטבעת: שיניים פנימיות, תוף וציר אחורי ---------- */
    const ringG = new THREE.Group(); root.add(ringG);
    const ringShape = new THREE.Shape(); ringShape.absarc(0, 0, RING_OUT, 0, Math.PI * 2, false);
    const holePts = [];
    for (let k = 0; k < Z.r * 4; k++) {
      const a = (k / (Z.r * 4)) * Math.PI * 2, rr = (k % 4 < 2) ? R.r - TH / 2 : R.r + TH / 2;
      holePts.push(new THREE.Vector2(rr * Math.cos(a), rr * Math.sin(a)));
    }
    ringShape.holes.push(new THREE.Path(holePts.reverse()));
    const ringGeo = new THREE.ExtrudeGeometry(ringShape, { depth: GW, bevelEnabled: false, curveSegments: 48 });
    ringGeo.rotateY(Math.PI / 2); ringGeo.translate(-GW / 2, 0, 0);
    const ringMat = toon(COL.r);
    ringG.add(part(ringGeo, ringMat, { edges: 40 }));
    const drum = ghost(new THREE.CylinderGeometry(RING_OUT, RING_OUT, 0.42, 48, 1, true).rotateZ(Math.PI / 2), 40);
    drum.position.x = -GW / 2 - 0.21; ringG.add(drum);
    const disc = part(new THREE.RingGeometry(0.08, RING_OUT, 48).rotateY(-Math.PI / 2), toon(COL.r, { side: THREE.DoubleSide, transparent: true, opacity: 0.35, depthWrite: false }), { edges: 40, outline: false });
    disc.position.x = -GW / 2 - 0.42; ringG.add(disc);
    const ringShaft = part(cyl(0.07, 0.5, 24), M.steel); ringShaft.position.x = -GW / 2 - 0.65; ringG.add(ringShaft);
    const rMark = markLine(0.08, RING_OUT - 0.085, { width: 0.1, depth: GW + 0.012 }); ringG.add(rMark);
    const rMark2 = axialMark(0.07, 0.35, { width: 0.075 }); rMark2.position.x = -GW / 2 - 0.65; ringG.add(rMark2);

    /* ---------- בלמי רצועה (לא מסתובבים): אפור = משוחרר, אדום = בלום ---------- */
    const brakes = new THREE.Group(); root.add(brakes);
    const RED = new THREE.Color(COL.held), GREY = new THREE.Color('#aab4c3');
    const mkBrake = (r, x, w) => {
      const mat = toon('#aab4c3');
      const g = new THREE.Group(); g.position.x = x;
      // רצועה כמעט סגורה סביב התוף, והעוגן (מחובר לבית התיבה) ברווח שלה
      const band = part(new THREE.TorusGeometry(r, w, 8, 56, Math.PI * 2 - 0.5).rotateY(Math.PI / 2), mat, { edges: false });
      const anchor = part(new THREE.BoxGeometry(0.07, 0.1, 0.09), M.dark);
      anchor.position.set(0, -Math.sin(0.25) * r, -Math.cos(0.25) * (r + 0.03));
      g.add(band, anchor);
      brakes.add(g);
      return { g, band, mat, r };
    };
    const brake = { s: mkBrake(0.155, 1.25, 0.018), c: mkBrake(0.27, 0.72, 0.02), r: mkBrake(RING_OUT + 0.035, 0, 0.022) };
    // מצמד (נעילה לכניסה): טבעת סגולה בין הציר של השמש לנושא
    const clutchMat = toon(COL.locked);
    const clutch = part(new THREE.TorusGeometry(0.105, 0.02, 8, 32).rotateY(Math.PI / 2), clutchMat, { edges: false });
    clutch.position.x = 0.99; root.add(clutch);

    /* ---------- תוויות תפקיד (טקסט משתנה על קנבס) ---------- */
    const tags = new THREE.Group(); root.add(tags);
    function tag() {
      const cv = document.createElement('canvas'); cv.width = 320; cv.height = 72;
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
      sp.renderOrder = 9; sp.scale.set(0.42, 0.095, 1);
      let last = '';
      sp.set = (text, hex) => {
        const key = text + hex; if (key === last) return; last = key;
        const x = cv.getContext('2d');
        x.clearRect(0, 0, 320, 72);
        x.font = '700 38px "IBM Plex Sans Hebrew", Arial, sans-serif';
        const w = Math.min(312, x.measureText(text).width + 34);
        x.fillStyle = hex; x.beginPath(); if (x.roundRect) x.roundRect(160 - w / 2, 6, w, 60, 16); else x.rect(160 - w / 2, 6, w, 60); x.fill();
        x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl';
        x.fillText(text, 160, 38);
        tex.needsUpdate = true;
      };
      tags.add(sp);
      return sp;
    }
    const tg = { s: tag(), c: tag(), r: tag() };
    tg.s.position.set(1.25, 0.25, 0);
    tg.c.position.set(0.72, 0.38, 0);
    tg.r.position.set(0, RING_OUT + 0.16, 0);

    /* ---------- DOM של הלוח ---------- */
    const $ = (id) => document.getElementById(id);
    const btns = (sel) => [...document.querySelectorAll(sel)];
    const drive = $('drive');
    const ui = { pick: $('plPick'), ths: $('plThs'), status: $('plStatus'), third: $('plThird'), mg1: $('plMg1'), mg1v: $('plMg1v'), eng: $('plEng') };
    const setText = (el, t) => { if (el && el.textContent !== t) el.textContent = t; };
    const press = (b, on) => { if (b.getAttribute('aria-pressed') !== String(on)) b.setAttribute('aria-pressed', String(on)); };

    function setMode(mode) { m.mode = mode; m.preset = mode === 'ths' ? 'ths' : 'custom'; }
    btns('[data-mode]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
    btns('[data-in]').forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.in;
      if (k === m.output) m.output = m.input;     // מחליפים ביניהם, כדי שתמיד יהיו שלושה אלמנטים שונים
      m.input = k; m.preset = 'custom';
    }));
    btns('[data-out]').forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.out;
      if (k === m.input) m.input = m.output;
      m.output = k; m.preset = 'custom';
    }));
    btns('[data-third]').forEach((b) => b.addEventListener('click', () => { m.third = b.dataset.third; m.preset = 'custom'; }));
    ui.mg1?.addEventListener('input', () => { m.mg1 = +ui.mg1.value; m.preset = 'custom-ths'; });
    ui.eng?.addEventListener('click', () => { m.engineOff = !m.engineOff; if (m.engineOff && m.mg1 > 0) setMg1(-2600); });
    $('plStand')?.addEventListener('click', () => { m.engineOff = false; setMg1(Math.round(S.rate * (Z.s + Z.r) / Z.s / 100) * 100); });
    $('plCruise')?.addEventListener('click', () => { m.engineOff = false; setMg1(0); });
    function setMg1(v) { m.mg1 = Math.max(-4000, Math.min(7500, v)); if (ui.mg1) ui.mg1.value = String(m.mg1); }
    const setRpm = (rpm) => { if (!drive) return; drive.value = String(Math.round(clamp01((rpm - CFG.rpm0) / (CFG.rpm1 - CFG.rpm0)) * 100)); drive.dispatchEvent(new Event('input')); };

    /** קפיצה למצב מפתח (מהשיעור באתר, או "מצב קודם / הבא") */
    function command(key) {
      const p = PRESETS[key];
      if (!p) return;
      m.preset = key;
      m.mode = p.mode;
      if (p.mode === 'gear') Object.assign(m, { input: p.input, output: p.output, third: p.third });
      else { m.engineOff = p.engineOff; setMg1(p.mg1); }
      setRpm(key === 'ths' ? 2000 : CFG.start);
    }
    m.api = { command };

    function statusText(c) {
      const nIn = S.rate;
      if (c.kind === 'ths') {
        if (m.engineOff) return `נסיעה חשמלית: מנוע הבעירה כבוי והנושא עומד. MG2 מניע את הטבעת, ו־MG1 על השמש מסתובב אחורה (${rpmTxt(c.n.s)}) בלי לייצר.`;
        if (Math.abs(c.n.r) < 30) return 'הרכב עומד: הטבעת לא זזה. כל הסיבוב של מנוע הבעירה עובר דרך המזלות אל MG1, שמייצר חשמל וטוען את הסוללה.';
        if (Math.abs(c.n.s) < 30) return 'MG1 עומד, כמו שמש בלומה: הטבעת מסתובבת מהר מהמנוע, יחס קבוע של הילוך מהיר.';
        if (c.n.s > 0) return 'MG1 מסתובב קדימה ופועל כגנרטור. ככל שהוא מאט, הטבעת (והרכב) מאיצים, בלי לשנות את סל"ד מנוע הבעירה.';
        return 'MG1 מסתובב אחורה ופועל כמנוע: הטבעת מסתובבת מהר עוד יותר ממצב "MG1 עומד".';
      }
      const o = NAMES[c.other], i = NAMES[m.input], u = NAMES[m.output];
      if (c.kind === 'neutral') return `סרק: ${o} ${G(c.other, 'חופשי ומסתובב', 'חופשית ומסתובבת')} לבד (${rpmTxt(c.n[c.other])}). ${u} ${G(m.output, 'עומד', 'עומדת')} בגלל העומס, ולא עובר מומנט.`;
      if (c.kind === 'direct') return `ישיר: ${o} ${G(c.other, 'נעול', 'נעולה')} ל${i} במצמד. כל המערכת מסתובבת יחד, ${L('1:1')}.`;
      const r = Math.abs(c.ratio);
      const what = c.kind === 'reverse' ? (r > 1 ? 'אחורי עם הפחתה' : 'אחורי מהיר') : c.kind === 'overdrive' ? 'הילוך מהיר' : r > 2 ? 'הפחתה גדולה' : 'הפחתה קטנה';
      return `${o} ${G(c.other, 'בלום', 'בלומה')}. ${i} ${G(m.input, 'מניע', 'מניעה')}, ${u} ${G(m.output, 'יוצא', 'יוצאת')}: ${what}, i = ${L(fmt(c.ratio, 2))}. ב־${rpmTxt(nIn)} בכניסה, היציאה ${rpmTxt(c.n[m.output])}.`;
    }

    function drawUi(c) {
      const gear = m.mode === 'gear';
      if (ui.pick) ui.pick.hidden = !gear;
      if (ui.ths) ui.ths.hidden = gear;
      btns('[data-mode]').forEach((b) => press(b, b.dataset.mode === m.mode));
      btns('[data-in]').forEach((b) => press(b, b.dataset.in === m.input));
      btns('[data-out]').forEach((b) => press(b, b.dataset.out === m.output));
      btns('[data-third]').forEach((b) => press(b, b.dataset.third === m.third));
      if (gear) {
        setText(ui.third, SHORT[c.other]);
        const word = { held: ['בלום', 'בלומה'], free: ['חופשי', 'חופשית'], locked: ['נעול לכניסה', 'נעולה לכניסה'] };
        btns('[data-third]').forEach((b) => setText(b, G(c.other, ...word[b.dataset.third])));
      }
      setText(ui.mg1v, fmt(m.mg1));
      if (ui.eng) press(ui.eng, m.engineOff);
      setText(ui.status, statusText(c));
    }

    /* ---------- pose ---------- */
    let lastTheta = null;
    function pose(theta, dt, s) {
      const c = current(m, s.rate);
      m.cur = c;
      // הזוויות מתקדמות לפי המהירויות (סל"ד → מעלות), רק כשהמודל רץ או כשגוררים את הזמן
      const dTh = lastTheta == null ? 0 : theta - lastTheta; lastTheta = theta;
      if (dTh) {
        // dTh = כמה הסתובבה הכניסה במעלות. כשהכניסה עומדת (מנוע כבוי במצב היברידי) מתקדמים לפי הזמן
        const k = s.rate ? dTh / s.rate : 0;
        for (const key of MEMBERS) m.th[key] += c.n[key] * k;
      }
      const th = m.th;
      sunG.rotation.x = (th.s + 90) * D2R;
      carG.rotation.x = th.c * D2R;
      ringG.rotation.x = (ph.ring + th.r + 90) * D2R;
      const spin = planetSpin(th.s, th.c) - th.c;
      planets.forEach((p, i) => { p.rotation.x = (ph.planet[i] + spin + 90) * D2R; });

      // תפקידים: כניסה, יציאה, בלום, חופשי, נעול
      const role = {};
      if (c.kind === 'ths') Object.assign(role, { c: ['מנוע בעירה', m.engineOff ? COL.free : COL.in], s: ['MG1', COL.ths], r: ['MG2 וגלגלים', COL.out] });
      else {
        role[m.input] = ['כניסה', COL.in];
        role[m.output] = ['יציאה', COL.out];
        const o = c.other;
        role[o] = m.third === 'held' ? [G(o, 'בלום', 'בלומה'), COL.held] : m.third === 'locked' ? [G(o, 'נעול לכניסה', 'נעולה לכניסה'), COL.locked] : [G(o, 'חופשי', 'חופשית'), COL.free];
      }
      for (const key of MEMBERS) tg[key].set(...role[key]);
      for (const key of MEMBERS) {
        const on = c.kind !== 'ths' && m.third === 'held' && c.other === key;
        const b = brake[key];
        b.mat.color.copy(on ? RED : GREY);
        b.g.scale.setScalar(on ? 1 : 1.07);
      }
      clutch.visible = c.kind === 'direct';
      drawUi(c);
    }

    return {
      root,
      pose,
      command,
      setLayer(key, on) {
        if (key === 'brakes') brakes.visible = on;
        if (key === 'tags') tags.visible = on;
      },
      callouts: [
        { n: 1, name: 'גלגל שמש (30 שיניים)', at: (v) => v.set(GW / 2, R.s * 0.55, 0.05) },
        { n: 2, name: 'מזל (24 שיניים)', at: (v) => { const a = (ph.carrier[0] + m.th.c) * D2R; return v.set(GW / 2, A * Math.cos(a), A * Math.sin(a)); } },
        { n: 3, name: 'נושא המזלות', at: (v) => v.set(0.72, -0.22, 0.1) },
        { n: 4, name: 'טבעת (78 שיניים פנימיות)', at: (v) => v.set(GW / 2, -(R.r + 0.05), 0) },
        { n: 5, name: 'ציר השמש', at: (v) => v.set(1.05, 0.05, 0) },
                { n: 6, name: 'בלם רצועה', at: (v) => v.set(0, -0.2, RING_OUT + 0.03) },
      ],
      readouts: [
        { label: 'מצב', value: ({ s }) => ({ text: KIND_NAME[s.mech.cur.kind], cls: s.mech.cur.kind === 'reverse' ? 'hot' : 'on' }) },
        { label: 'כניסה', value: ({ s }) => (s.mech.mode === 'ths' ? `מנוע הבעירה (נושא) · ${rpmTxt(s.mech.cur.n.c)}` : `${NAMES[s.mech.input]} · ${rpmTxt(s.mech.cur.n[s.mech.input])}`) },
        { label: 'יציאה', value: ({ s }) => (s.mech.mode === 'ths' ? `טבעת: MG2 וגלגלים · ${rpmTxt(s.mech.cur.n.r)}` : `${NAMES[s.mech.output]} · ${rpmTxt(s.mech.cur.n[s.mech.output])}`) },
        { label: 'יחס העברה i = n כניסה / n יציאה', value: ({ s }) => { const c = s.mech.cur; return c.ratio == null ? '—' : L(fmt(c.ratio, 3)); } },
        { label: 'כיוון היציאה', value: ({ s }) => { const c = s.mech.cur; if (c.kind === 'neutral') return 'עומדת (אין העברת כוח)'; if (c.kind === 'ths') return c.n.r < -20 ? { text: 'אחורה', cls: 'hot' } : Math.abs(c.n.r) < 20 ? 'הרכב עומד' : { text: 'קדימה', cls: 'on' }; return c.ratio < 0 ? { text: 'הפוך לכניסה', cls: 'hot' } : { text: 'כמו הכניסה', cls: 'on' }; } },
        { label: `מומנט יציאה (כניסה ${CFG.M_IN} N·m, בלי הפסדים)`, value: ({ s }) => { const c = s.mech.cur; return c.ratio == null ? '—' : L(`${fmt(CFG.M_IN * c.ratio)} N·m`); } },
        { label: 'האלמנט השלישי', value: ({ s }) => { const m2 = s.mech, c = m2.cur; if (m2.mode === 'ths') return `MG1 (שמש) · ${rpmTxt(c.n.s)}`; const o = NAMES[c.other]; const k = c.other; return m2.third === 'held' ? `${o}: ${G(k, 'בלום', 'בלומה')}, 0 סל"ד` : m2.third === 'locked' ? `${o}: ${G(k, 'נעול', 'נעולה')}, ${rpmTxt(c.n[k])}` : `${o}: ${G(k, 'חופשי', 'חופשית')}, ${rpmTxt(c.n[k])}`; } },
      ],
    };
  },
};

export { PRESETS, ORDER, current };
