/* =========================================================================
   Inkworks: the page around a mechanism.
   Builds the DOM from the mechanism's metadata, owns the state, the loop,
   the layout (sheet or figure), controls, gauge, charts, callouts and tags.
   A mechanism only supplies geometry + kinematics + words (see mechanisms/).
   ========================================================================= */
import { makeKit, THREE, D2R, mod, clamp01, INK_HEX, PAPER_HEX } from './kit.js';

const $ = (id) => document.getElementById(id);
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// סמלים כמו ברצועת השליטה של האיורים באתר (src/lib/figures.ts)
const ICON = {
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true" class="i-pause"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true" class="i-play"><path d="M7 4.5v15L19.5 12z" fill="currentColor"/></svg>',
};
const speedLabel = (s) => (s === 1 ? '1x' : `1/${s}`);
const SANS = '"IBM Plex Sans Hebrew", "Segoe UI", Arial, sans-serif';
const MONO = '"IBM Plex Mono", Consolas, "Courier New", monospace';

/* כל המחרוזות של הממשק במקום אחד (עברית). */
const STR = {
  play: 'הפעלה', pause: 'עצירה', playAria: 'הפעלת המודל', pauseAria: 'עצירת המודל',
  prev: 'שלב קודם', next: 'שלב הבא', prevAria: 'חזרה לפעימה הקודמת', nextAria: 'מעבר לפעימה הבאה',
  time: 'מיקום במחזור (מעלות גל ארכובה)',
  speed: 'מהירות', slowMotion: 'הילוך איטי', speedWord: 'מהירות',
  shownAt: (s) => `מוצג במהירות <bdi dir="ltr">${s}</bdi>`,
  running: 'פועל', paused: 'עצור', stepping: 'עובר פעימה', scrubbing: 'גרירה',
  labels: 'תוויות', orbit: 'סיבוב אוטומטי', layers: 'שכבות', show: 'הצגה',
  dragOrbit: 'גררו כדי לסובב',
  instruments: 'מכשירים', cycleChart: 'תרשים מחזור', key: 'מקרא',
  title: 'כותרת', dwg: 'מס׳ שרטוט', scale: 'קנה מידה', sheet: 'גיליון', nts: 'ללא קנה מידה',
  drawingInfo: 'פרטי השרטוט', model3d: 'מודל תלת־ממדי אינטראקטיבי',
  follow: (l) => `מעקב אחרי ${l}`,
  chartAria: 'תרשים הרמת השסתומים. גררו כדי להזיז את המנוע',
  formula: (a, b) => `<span dir="ltr" class="formula"><bdi>ארכובה</bdi> ${a} ÷ 2 = <bdi>גל זיזים</bdi> ${b}</span>`,
  valueText: (phase, deg) => `${phase}, ${deg}°`,
};

export function createSheet(mech, { layout: forcedLayout } = {}) {
  // מנגנון שאינו מנוע בעירה מחליף מחרוזות (למשל "מעבר לפעימה הבאה" -> "מעבר לשלב הבא"). מנגנון אחד בכל דף.
  if (mech.strings) Object.assign(STR, mech.strings);
  const q = new URLSearchParams(location.search);
  const layoutName = forcedLayout || q.get('layout') || document.body.dataset.layout || mech.meta.layout || 'sheet';
  document.body.dataset.layout = layoutName;
  const figure = layoutName === 'figure';
  const N = mech.instances.count;
  const CYCLE = mech.cycle;
  const EPS = CYCLE / 180;                       // land a hair inside a phase, not on its edge
  const P = mech.phases;
  document.documentElement.style.setProperty('--n-phases', P.length);
  P.forEach((p, k) => document.documentElement.style.setProperty(`--ph${k}`, p.color));
  if (mech.meta.pageTitle) document.title = mech.meta.pageTitle;

  /* ---------------- DOM ---------------- */
  buildDom(mech, figure);

  /* ---------------- state ---------------- */
  // ?still=1: מתחילים עצורים (שלב "הכירו את החלקים"). גם "פחות תנועה" מתחיל עצור.
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches || q.get('still') === '1';
  const D = mech.driver;
  const layers = { callouts: true, orbit: false };
  (mech.layers || []).forEach((l) => { layers[l.key] = l.on !== false; });
  const state = {
    theta: mech.start ?? 0,        // the ONE driver variable: cycle degrees, unbounded
    playing: !reduceMotion,
    input: D.input,                // 0..1 from the slider
    rate: D.start ?? D.target(D.input),
    slow: mech.speed ?? mech.speeds[1] ?? mech.speeds[0],
    focus: 0,
    tween: null,
    scrubbing: false,
    phi: new Array(N).fill(0),
    layers,
    mech: {},                      // mechanism-private state (tyre pressure, heat...)
  };
  const bounds = () => (mech.bounds ? mech.bounds(state) : P.map((_, k) => (k * CYCLE) / P.length));
  const phaseOf = (phi, b = bounds()) => { let k = 0; for (let j = 0; j < b.length; j++) if (phi >= b[j]) k = j; return k; };
  const phiOf = (i, theta = state.theta) => mod(theta - (mech.instances.offset?.[i] ?? 0), CYCLE);
  const api = { state, phaseOf, phiOf, bounds, cycle: CYCLE };

  /* ---------------- 3D ---------------- */
  const stageEl = $('stage');
  const kit = makeKit($('gl'));
  const { renderer, scene, camera, controls } = kit;
  const V = mech.view;
  const TARGET = new THREE.Vector3(...V.target);
  const VIEW_DIR = new THREE.Vector3(...V.dir).normalize();
  controls.target.copy(TARGET);
  controls.minDistance = V.minDist ?? 5;
  controls.maxDistance = V.maxDist ?? 40;
  const model = mech.build(kit, api);
  if (model.root && !model.root.parent) scene.add(model.root);
  for (let i = 0; i < N; i++) state.phi[i] = phiOf(i);
  model.pose(state.theta, 0, state);

  /* ---------------- controls ---------------- */
  const playBtn = $('playBtn');
  function setPlaying(p) {
    state.playing = p;
    playBtn.classList.toggle('paused', !p);
    playBtn.innerHTML = p ? `${ICON.pause}<span>${STR.pause}</span>` : `${ICON.play}<span>${STR.play}</span>`;
    playBtn.setAttribute('aria-label', p ? STR.pauseAria : STR.playAria);
  }
  setPlaying(state.playing);
  playBtn.addEventListener('click', () => { state.tween = null; setPlaying(!state.playing); });

  function jumpTo(phiTarget, dir = 0) {
    const cur = state.phi[state.focus];
    let d = mod(phiTarget - cur, CYCLE);
    if (dir < 0 && d > 0) d -= CYCLE;                 // stepping back always goes back
    else if (dir === 0 && d > CYCLE / 2) d -= CYCLE;  // clicked phase: shortest way round
    state.tween = { from: state.theta, to: state.theta + d, t: 0, dur: 0.5 + (Math.abs(d) / CYCLE) * 0.9 };
    setPlaying(false);
  }
  const stepPhase = (dir) => {
    // מנגנון שהשלבים שלו אינם זוויות (למשל תיבת הילוכים: "הבא" = העלאת הילוך) מטפל בזה בעצמו
    if (mech.step) return mech.step(dir, state, api);
    const b = bounds(), phi = state.phi[state.focus], k = phaseOf(phi, b);
    if (dir > 0) jumpTo(b[(k + 1) % b.length] + EPS, 1);
    else {
      const into = mod(phi - b[k], CYCLE);
      const back = into > (CYCLE / 24) ? k : (k - 1 + b.length) % b.length;
      jumpTo(b[back] + EPS, -1);
    }
  };
  $('nextBtn').addEventListener('click', () => stepPhase(1));
  $('prevBtn').addEventListener('click', () => stepPhase(-1));
  addEventListener('keydown', (e) => {
    if (e.target.closest('input, button, [tabindex]')) return;
    if (e.code === 'Space') { e.preventDefault(); setPlaying(!state.playing); }
    // בעברית קוראים מימין לשמאל: חץ שמאלה = הבא
    if (e.key === 'ArrowLeft') stepPhase(1);
    if (e.key === 'ArrowRight') stepPhase(-1);
  });

  // מחוון הזמן: זווית בתוך המחזור. הזזה עוצרת את המודל.
  const tRange = $('tRange');
  const tStep = $('tStep');
  if (tRange) {
    tRange.max = String(CYCLE);
    tRange.addEventListener('input', () => {
      state.tween = null;
      if (state.playing) setPlaying(false);
      let d = Number(tRange.value) - mod(state.theta, CYCLE);
      if (d > CYCLE / 2) d -= CYCLE; if (d < -CYCLE / 2) d += CYCLE;
      state.theta += d;
    });
  }

  const phaseListEls = [...document.querySelectorAll('#phaseList li')];
  phaseListEls.forEach((li) => {
    if (mech.phaseOf) return;      // השלב נקבע לפי מצב המנגנון, לא לפי זווית: אין לאן לקפוץ
    li.tabIndex = 0;
    const go = () => jumpTo(bounds()[+li.dataset.s] + EPS);
    li.addEventListener('click', go);
    li.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });

  function setFocus(i) {
    state.focus = i;
    document.querySelectorAll('#focusSeg button').forEach((x) => x.classList.toggle('on', +x.dataset.c === i));
    for (const id of ['plotInst', 'chipInst']) { const el = $(id); if (el) el.textContent = i + 1; }
    shownPhase = -1;
    model.focusChanged?.(i, state);
  }
  document.querySelectorAll('#focusSeg button').forEach((b) => b.addEventListener('click', () => setFocus(+b.dataset.c)));

  const drive = $('drive');
  const setInput = () => {
    state.input = drive.value / 100;
    $('driveVal').textContent = D.inputFormat ? D.inputFormat(state.input) : `${drive.value}%`;
    drive.style.setProperty('--fill', `${drive.value}%`);
  };
  drive.value = Math.round(D.input * 100);
  drive.addEventListener('input', setInput);
  setInput();

  document.querySelectorAll('#slowSeg button').forEach((b) => b.addEventListener('click', () => {
    state.slow = +b.dataset.s;
    document.querySelectorAll('#slowSeg button').forEach((x) => x.classList.toggle('on', x === b));
    document.querySelectorAll('#slowSeg button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const sv = $('slowVal'); if (sv) sv.textContent = speedLabel(state.slow);
  }));

  (mech.actions || []).forEach((a, k) => {
    const b = $(`act${k}`);
    if (b) b.addEventListener('click', () => a.run(state, api));
  });

  document.querySelectorAll('#slowSeg button').forEach((x) => x.setAttribute('aria-pressed', String(x.classList.contains('on'))));
  document.querySelectorAll('.tog').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.layer;
    layers[k] = !layers[k];
    b.classList.toggle('on', layers[k]);
    b.setAttribute('aria-pressed', String(layers[k]));
    applyLayers();
  }));
  function applyLayers() {
    for (const l of mech.layers || []) model.setLayer?.(l.key, layers[l.key]);
    stageEl.classList.toggle('no-callouts', !layers.callouts);
    controls.autoRotate = layers.orbit;
  }
  applyLayers();

  /* ---------------- phase panel / status ---------------- */
  let shownPhase = -1;
  const roBox = $('readout');
  const readoutEls = (model.readouts || []).map((r) => {
    if (!roBox) return null;
    const row = h(`<div><dt>${esc(r.label)}</dt><dd dir="auto"></dd></div>`);
    roBox.appendChild(row);
    return row.lastChild;
  });
  function updatePanel() {
    const i = state.focus, phi = state.phi[i], s = mech.phaseOf ? mech.phaseOf(state) : phaseOf(phi);
    if (s !== shownPhase) {
      shownPhase = s;
      const d = P[s];
      const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
      set('phaseNum', String(s + 1).padStart(2, '0'));
      set('phaseName', d.name);
      set('phaseNick', `"${d.nick}"`);
      set('phaseText', d.text);
      set('chipPhase', d.name);
      document.body.style.setProperty('--accent', d.color);
      phaseListEls.forEach((li) => li.classList.toggle('on', +li.dataset.s === s));
    }
    const ctx = { phi, i, s: state, phase: s, api };
    (model.readouts || []).forEach((r, k) => {
      const el = readoutEls[k]; if (!el) return;
      const v = r.value(ctx);
      const text = typeof v === 'string' ? v : v.text;
      if (el.textContent !== text) el.textContent = text;
      el.className = (typeof v === 'object' && v.cls) || '';
    });
    const fEl = $('formula');
    let fHtml = '';
    if (mech.formula) {
      const f = mech.formula(ctx);
      // מנגנון יכול להחזיר html משלו (מחרוזת קבועה שהוא בונה), אחרת נוסחת הארכובה/גל הזיזים
      fHtml = f.html ?? STR.formula(f.a, f.b);
      if (fEl && fEl.innerHTML !== fHtml) fEl.innerHTML = fHtml;
    }
    const st = $('statusSpeed');
    const playWord = state.tween ? STR.stepping : state.scrubbing ? STR.scrubbing : state.playing ? STR.running : STR.paused;
    if (st) {
      const sh = STR.shownAt(speedLabel(state.slow));
      if (st.innerHTML !== sh) st.innerHTML = sh;
      $('statusPlay').textContent = playWord;
    }
    if (tRange && document.activeElement !== tRange) tRange.value = String(Math.round(mod(state.theta, CYCLE)));
    if (tRange) {
      const vt = STR.valueText(P[s].name, Math.round(phi));
      if (tRange.getAttribute('aria-valuetext') !== vt) tRange.setAttribute('aria-valuetext', vt);
      if (tStep && tStep.textContent !== P[s].name) tStep.textContent = P[s].name;
    }
    postToParent(s, ctx, playWord);
  }

  // כשהדף מוטמע (iframe בדף הנושא), שולחים לדף ההורה את הפעימה, הקריאות והנוסחה כדי שיוצגו שם בעברית
  const embedded = window.parent !== window;
  let lastPost = 0, lastKey = '';
  function postToParent(s, ctx, playWord) {
    if (!embedded) return;
    const now = performance.now();
    const readouts = (model.readouts || []).map((r) => { const v = r.value(ctx); return typeof v === 'string' ? { label: r.label, text: v } : { label: r.label, text: v.text, cls: v.cls || '' }; });
    const f = mech.formula ? mech.formula(ctx) : null;
    const formulaHtml = f ? (f.html ?? STR.formula(f.a, f.b)) : '';
    const key = JSON.stringify([s, readouts, f, state.playing]);
    if (key === lastKey || now - lastPost < 90) return;
    lastKey = key; lastPost = now;
    try {
      window.parent.postMessage({ type: 'inkworks', id: mech.id, phase: { k: s, name: P[s].name, nick: P[s].nick, text: P[s].text, color: P[s].color }, readouts, formula: f, formulaHtml, playing: state.playing, status: playWord }, location.origin);
    } catch { /* אין הורה באותו מקור */ }
  }

  /* ---------------- gauge ---------------- */
  const G = mech.gauge;
  let needle = null;
  const A0 = -210, A1 = 30;
  const gPt = (v, r) => { const a = (A0 + (A1 - A0) * clamp01(v / G.max)) * D2R; return [100 + r * Math.cos(a), 100 + r * Math.sin(a)]; };
  if ($('gauge') && G) {
    let s = '';
    if (G.red != null) {
      const [rx0, ry0] = gPt(G.red, 88), [rx1, ry1] = gPt(G.max, 88);
      const big = (G.max - G.red) / G.max * 240 > 180 ? 1 : 0;
      s += `<path d="M${rx0} ${ry0} A88 88 0 ${big} 1 ${rx1} ${ry1}" fill="none" stroke="#e5482f" stroke-width="4"/>`;
    }
    const [ax0, ay0] = gPt(0, 92), [ax1, ay1] = gPt(G.max, 92);
    s += `<path d="M${ax0} ${ay0} A92 92 0 1 1 ${ax1} ${ay1}" fill="none" stroke="rgba(22,27,38,.6)" stroke-width="1"/>`;
    for (let v = 0; v <= G.max + 1e-6; v += G.minor) {
      const major = Math.abs(v / G.major - Math.round(v / G.major)) < 1e-6;
      const [x0, y0] = gPt(v, major ? 78 : 83), [x1, y1] = gPt(v, 91);
      s += `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${G.red != null && v >= G.red ? '#e5482f' : INK_HEX}" stroke-width="${major ? 1.6 : 0.8}"/>`;
      if (major) { const [tx, ty] = gPt(v, 66); s += `<text x="${tx}" y="${ty + 3.5}" text-anchor="middle" font-family='IBM Plex Mono, Consolas, monospace' font-size="13" font-weight="600" fill="rgba(22,27,38,.88)">${G.tick ? G.tick(v) : v}</text>`; }
    }
    s += `<text x="100" y="58" text-anchor="middle" font-family='IBM Plex Mono, Consolas, monospace' font-size="12" font-weight="600" letter-spacing=".8" fill="rgba(22,27,38,.75)">${esc(G.label)}</text>`;
    s += `<g id="needle"><line x1="100" y1="100" x2="100" y2="22" stroke="#e5482f" stroke-width="2" stroke-linecap="round"/><line x1="100" y1="100" x2="100" y2="114" stroke="#e5482f" stroke-width="2.2"/></g>`;
    s += `<circle cx="100" cy="100" r="6" fill="${PAPER_HEX}" stroke="${INK_HEX}" stroke-width="1.3"/>`;
    $('gauge').innerHTML = s;
    needle = $('gauge').querySelector('#needle');
  }
  function updateGauge() {
    if (!needle) return;
    const v = G.value(state);
    $('gaugeVal').textContent = G.readout ? G.readout(v) : Math.round(v);
    needle.setAttribute('transform', `rotate(${A0 + (A1 - A0) * clamp01(v / G.max) + 90} 100 100)`);
  }

  /* ---------------- cycle chart ---------------- */
  const chart = $('chart');
  const cctx = chart?.getContext('2d');
  const plot = $('plot');
  const pctx = plot?.getContext('2d');
  let chartW = 0, chartH = 0;
  function sizeCharts() {
    if (chart) {
      const r = chart.getBoundingClientRect();
      const dpr = Math.min(devicePixelRatio, 2);
      chartW = r.width; chartH = r.height;
      chart.width = Math.round(r.width * dpr); chart.height = Math.round(r.height * dpr);
      cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    if (plot) {   // the plot draws in 2x canvas pixels; size from the box so it never squashes
      const pr = plot.getBoundingClientRect();
      if (pr.width) { plot.width = Math.round(pr.width * 2); plot.height = Math.round(pr.height * 2); }
    }
  }
  const LIFT = mech.chart?.lift;
  const GUT = LIFT ? 14 : 52;          // שוליים משמאל (בגרף ההרמה אין עמודת שמות)
  const PADR = LIFT ? 14 : 6;
  const rowCount = () => N;
  const xOfDeg = (deg, W) => GUT + (W - GUT - PADR) * deg / CYCLE;

  /* גרף הרמת שסתומים: ציר גל ארכובה 0–720 למעלה, ציר גל זיזים 0–360 למטה, חפיפה מוצללת, סמן נע */
  function drawLiftChart() {
    const W = chartW, H = chartH, ctx = cctx;
    if (!W) return;
    ctx.clearRect(0, 0, W, H);
    const bandH = 17, topAxis = 17, botAxis = 17;
    const y0 = bandH + topAxis + 4, y1 = H - botAxis - 4;        // אזור העקומות
    const X = (d) => xOfDeg(d, W);
    const b = bounds();
    // כיתוב בתוך הגרף: הילה בצבע הנייר מתחת לאותיות, כדי שיבלוט גם על קו, קווקוו או הצללה
    const haloText = (t, x, y) => { ctx.save(); ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(248,249,251,.94)'; ctx.setLineDash([]); ctx.strokeText(t, x, y); ctx.restore(); ctx.fillText(t, x, y); };
    ctx.textBaseline = 'middle';
    // רצועת הפעימות למעלה
    ctx.font = `700 12px ${SANS}`;
    for (let s = 0; s < P.length; s++) {
      const a = b[s], z = b[s + 1] ?? CYCLE, x0 = X(a), x1 = X(z);
      ctx.fillStyle = P[s].color; ctx.globalAlpha = 0.9;
      ctx.fillRect(x0 + 1, 1, x1 - x0 - 2, bandH - 2);
      ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
      // תווית בלי אותיות עבריות (למשל U+) נכתבת משמאל לימין, כדי שהסימן לא יקפוץ לצד השני
      ctx.direction = /[֐-׿]/.test(P[s].short) ? 'inherit' : 'ltr';
      ctx.fillText(P[s].short, (x0 + x1) / 2, bandH / 2 + 0.5);
      ctx.direction = 'inherit';
    }
    // ציר גל ארכובה (מעלות) מתחת לרצועה
    ctx.font = `600 12px ${MONO}`; ctx.fillStyle = 'rgba(22,27,38,.8)'; ctx.strokeStyle = 'rgba(22,27,38,.35)'; ctx.lineWidth = 1;
    const narrow = W < 520;
    const tick = LIFT.tick ?? 90;
    for (let d = 0; d <= CYCLE + 1e-6; d += tick) {
      const x = X(d);
      ctx.beginPath(); ctx.moveTo(x, y0 - 3); ctx.lineTo(x, y1); ctx.setLineDash([2, 3]); ctx.stroke(); ctx.setLineDash([]);
      if (!narrow || d % (tick * 2) === 0) { ctx.textAlign = d === 0 ? 'left' : d === CYCLE ? 'right' : 'center'; ctx.fillText(LIFT.tickLabel ? LIFT.tickLabel(d) : `${d}°`, x, bandH + topAxis / 2 + 2); }
    }
    // ציר גל זיזים למטה
    const div = LIFT.second?.div ?? 2;
    if (LIFT.second) for (let d = 0; d <= CYCLE / div + 1e-6; d += 45) {
      const x = X(d * div);
      if (!narrow || d % 90 === 0) { ctx.textAlign = d === 0 ? 'left' : d * div === CYCLE ? 'right' : 'center'; ctx.fillText(`${d}°`, x, H - botAxis / 2); }
    }
    ctx.textAlign = 'right'; ctx.font = `600 12px ${SANS}`; ctx.fillStyle = 'rgba(22,27,38,.82)';
    // שמות הצירים (בעברית) בפינה
    ctx.textAlign = 'left';
    // מקום שמות הצירים: ברירת המחדל 40% מהמחזור (במנוע: 288°), או labelAt של המנגנון
    const LX = X(LIFT.labelAt ?? CYCLE * 0.4);
    ctx.textAlign = "center";
    if (LIFT.first?.label) haloText(`↑ ${LIFT.first.label}`, LX, y0 + 7);
    if (LIFT.second?.label) haloText(`↓ ${LIFT.second.label}`, LX, y1 - 6);
    // חפיפה: הצללה סגולה עם קווקוו (סימן שאינו צבע)
    const sh = LIFT.shade;
    if (sh) {
      sh.spans.forEach(([a, z]) => {
        const x0 = X(a), x1 = X(z);
        ctx.fillStyle = sh.color; ctx.globalAlpha = 0.18; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); ctx.globalAlpha = 1;
        ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
        ctx.strokeStyle = sh.color; ctx.lineWidth = 1;
        for (let x = x0 - (y1 - y0); x < x1; x += 5) { ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x + (y1 - y0), y0); ctx.stroke(); }
        ctx.restore();
      });
      const [a] = sh.spans[0];
      ctx.fillStyle = sh.color; ctx.font = `700 12px ${SANS}`; ctx.textAlign = 'right';
      // בגרף צר אין מקום לשם: הקווקוו הסגול נשאר, והקריאה "חפיפה" מוצגת מתחת למודל
      if (narrow) { /* בלי תווית */ }
      else haloText(sh.label, X(a) - 3, y0 + 7);
    }
    // עקומות ההרמה
    // טווח העקומות: ברירת המחדל 0..1 (הרמה). range: [-1, 1] לזרם חילופין, עם קו אפס
    const [lo, hi] = LIFT.range || [0, 1];
    const yOf = (f) => y1 - (y1 - y0 - 14) * (f - lo) / (hi - lo);
    if (lo < 0) {
      ctx.strokeStyle = 'rgba(22,27,38,.55)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(X(0), yOf(0)); ctx.lineTo(X(CYCLE), yOf(0)); ctx.stroke();
      if (LIFT.zeroLabel) { ctx.fillStyle = 'rgba(22,27,38,.8)'; ctx.font = `600 12px ${MONO}`; ctx.textAlign = 'left'; haloText(LIFT.zeroLabel, X(0) + 2, yOf(0) - 6); }
    }
    LIFT.curves.forEach((c) => {
      ctx.strokeStyle = c.color; ctx.lineWidth = 2.4; ctx.setLineDash(c.dash || []);
      ctx.beginPath();
      for (let k = 0; k <= 360; k++) { const d = (k / 360) * CYCLE, x = X(d), y = yOf(c.f(d)); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke(); ctx.setLineDash([]);
      // שם העקומה ליד השיא שלה
      let best = 0, bd = 0;
      best = -Infinity;
      for (let d = 0; d < CYCLE; d += 4) { const f = c.f(d); if (f > best) { best = f; bd = d; } }
      ctx.fillStyle = c.color; ctx.font = `700 12px ${SANS}`; ctx.textAlign = 'center';
      // השם נשאר כולו בתוך הגרף, גם כשהשיא קרוב לקצה
      if (c.label) { const hw = ctx.measureText(c.label).width / 2 + 3, lx = Math.min(Math.max(X(c.labelAt ?? bd), X(0) + hw), X(CYCLE) - hw); haloText(c.label, lx, yOf(c.labelAt != null ? c.f(c.labelAt) : best) - 7); }
    });
    // סימני IO/IC/EO/EC
    ctx.font = `700 12px ${MONO}`; ctx.fillStyle = 'rgba(22,27,38,.8)';
    (LIFT.marks || []).forEach((m) => {
      const x = X(m.at);
      ctx.strokeStyle = 'rgba(22,27,38,.6)'; ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x, y1 + 4); ctx.stroke();
      ctx.textAlign = 'center';
      if (!narrow) haloText(m.label, Math.min(Math.max(x, GUT + 8), W - PADR - 8), y1 - 5);
    });
    // הצתה
    for (const m of mech.chart?.markers || []) {
      const sx = X(mod(typeof m.at === 'function' ? m.at(state) : m.at, CYCLE));
      ctx.strokeStyle = '#e5482f'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(sx - 3, y0 + 2); ctx.lineTo(sx + 1, (y0 + y1) / 2); ctx.lineTo(sx - 2, (y0 + y1) / 2); ctx.lineTo(sx + 2, y1 - 2); ctx.stroke();
    }
    // סמן
    const x = X(mod(state.theta, CYCLE));
    ctx.strokeStyle = INK_HEX; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x, bandH); ctx.lineTo(x, y1 + 2); ctx.stroke();
    ctx.fillStyle = INK_HEX;
    ctx.beginPath(); ctx.moveTo(x - 5, bandH); ctx.lineTo(x + 5, bandH); ctx.lineTo(x, bandH + 6); ctx.fill();
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }

  function drawChart() {
    // מנגנון יכול לצייר גרף משלו (למשל גרף המסור של תיבת ההילוכים)
    if (mech.chart?.draw) { if (chartW) mech.chart.draw(cctx, chartW, chartH, state); return; }
    if (LIFT) return drawLiftChart();
    const W = chartW, H = chartH, ctx = cctx;
    if (!W) return;
    ctx.clearRect(0, 0, W, H);
    const top = 4, axisH = 16, rowH = (H - top - axisH) / rowCount();
    const xOf = (deg) => GUT + (W - GUT - 6) * deg / CYCLE;
    const b = bounds();
    ctx.font = `600 12px ${MONO}`;
    ctx.textBaseline = 'middle';
    for (let i = 0; i < N; i++) {
      const y = top + i * rowH;
      const focus = i === state.focus;
      const off = mech.instances.offset?.[i] ?? 0;
      ctx.fillStyle = focus ? INK_HEX : 'rgba(22,27,38,.72)';
      ctx.fillText(N > 1 ? `${mech.instances.short.toUpperCase()} ${i + 1}` : mech.instances.short.toUpperCase(), 4, y + rowH / 2);
      for (let s = 0; s < P.length; s++) {
        const len = mod((b[(s + 1) % b.length] ?? CYCLE) - b[s], CYCLE) || CYCLE;
        const start = mod(off + b[s], CYCLE);
        const segs = start + len > CYCLE ? [[start, CYCLE], [0, start + len - CYCLE]] : [[start, start + len]];
        segs.forEach(([a, z]) => {
          const x0 = xOf(a), x1 = xOf(z);
          ctx.fillStyle = P[s].color;
          ctx.globalAlpha = focus ? 0.92 : 0.28;
          ctx.fillRect(x0 + 1, y + 3, Math.max(0, x1 - x0 - 2), rowH - 6);
          ctx.globalAlpha = 1;
          if (x1 - x0 > ctx.measureText(P[s].short).width + 14) {
            ctx.fillStyle = focus ? '#ffffff' : 'rgba(22,27,38,.82)';
            ctx.fillText(P[s].short, x0 + 7, y + rowH / 2 + 0.5);
          }
        });
      }
      for (const m of mech.chart?.markers || []) {
        const at = typeof m.at === 'function' ? m.at(state) : m.at;
        const sx = xOf(mod(off + at, CYCLE));
        ctx.strokeStyle = focus ? '#ffffff' : INK_HEX; ctx.lineWidth = 1.4;
        ctx.beginPath();
        if (m.kind === 'spark') { ctx.moveTo(sx - 3, y + 5); ctx.lineTo(sx + 1, y + rowH / 2); ctx.lineTo(sx - 2, y + rowH / 2); ctx.lineTo(sx + 2, y + rowH - 5); }
        else { ctx.moveTo(sx, y + 4); ctx.lineTo(sx, y + rowH - 4); }
        ctx.stroke();
      }
    }
    ctx.strokeStyle = 'rgba(22,27,38,.4)'; ctx.lineWidth = 1;
    ctx.fillStyle = 'rgba(22,27,38,.8)';
    ctx.textAlign = 'center';
    const step = CYCLE / 8;
    for (let d = 0; d <= CYCLE + 1e-6; d += step) {
      const x = xOf(d);
      ctx.beginPath(); ctx.moveTo(x, H - axisH); ctx.lineTo(x, H - axisH + 4); ctx.stroke();
      if (W > 520 || Math.round(d / step) % 2 === 0) ctx.fillText(`${Math.round(d)}°`, Math.min(Math.max(x, GUT + 10), W - 16), H - 6);
    }
    ctx.textAlign = 'left';
    const x = xOf(mod(state.theta, CYCLE));
    ctx.strokeStyle = INK_HEX; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H - axisH); ctx.stroke();
    ctx.fillStyle = INK_HEX;
    ctx.beginPath(); ctx.moveTo(x - 5, 0); ctx.lineTo(x + 5, 0); ctx.lineTo(x, 6); ctx.fill();
  }
  let scrubWasPlaying = false;
  function scrubAt(e) {
    const r = chart.getBoundingClientRect();
    const deg = clamp01((e.clientX - r.left - GUT) / (r.width - GUT - PADR)) * CYCLE;
    let d = deg - mod(state.theta, CYCLE);
    if (d > CYCLE / 2) d -= CYCLE; if (d < -CYCLE / 2) d += CYCLE;
    state.theta += d;
  }
  if (chart && !mech.chart?.draw) {
    chart.addEventListener('pointerdown', (e) => {
      const r = chart.getBoundingClientRect();
      if (!LIFT && e.clientX - r.left < GUT) {   // row label: follow that instance
        const row = Math.floor((e.clientY - r.top - 4) / ((r.height - 20) / rowCount()));
        if (row >= 0 && row < N) setFocus(row);
        return;
      }
      chart.setPointerCapture(e.pointerId);
      state.scrubbing = true; state.tween = null;
      scrubWasPlaying = state.playing; setPlaying(false);
      scrubAt(e);
    });
    chart.addEventListener('pointermove', (e) => { if (state.scrubbing) scrubAt(e); });
    const endScrub = () => { if (!state.scrubbing) return; state.scrubbing = false; if (scrubWasPlaying) setPlaying(true); };
    chart.addEventListener('pointerup', endScrub);
    chart.addEventListener('pointercancel', endScrub);
  }

  /* ---------------- x-y loop plot (P-V and friends) ---------------- */
  const PL = mech.plot;
  let plotMax = PL?.yMin ?? 1;
  function drawPlot() {
    if (!pctx || !PL) return;
    const ctx = pctx, W = plot.width, H = plot.height;
    ctx.clearRect(0, 0, W, H);
    const padL = 58, padB = 44, padT = 14, padR = 14;
    let peak = 0;
    for (let phi = 0; phi < CYCLE; phi += CYCLE / 180) peak = Math.max(peak, PL.y(phi, state));
    plotMax += (Math.max(PL.yMin ?? 1, peak * 1.15) - plotMax) * 0.08;
    const X = (v) => padL + (W - padL - padR) * clamp01(v);
    const Y = (p) => H - padB - (H - padB - padT) * (p / plotMax);
    ctx.strokeStyle = 'rgba(22,27,38,.14)'; ctx.lineWidth = 1;
    for (let k = 0; k <= 4; k++) { const y = padT + (H - padB - padT) * k / 4; ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(22,27,38,.6)';
    ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, H - padB); ctx.lineTo(W - padR, H - padB); ctx.stroke();
    ctx.fillStyle = 'rgba(22,27,38,.78)';
    ctx.font = `600 19px ${MONO}`;
    ctx.textAlign = 'right';
    ctx.fillText(plotMax >= 10 ? `${Math.round(plotMax)}` : plotMax.toFixed(1), padL - 8, padT + 6);
    ctx.fillText('0', padL - 8, H - padB + 2);
    ctx.save(); ctx.translate(18, (H - padB + padT) / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillText(PL.yUnit, 0, 0); ctx.restore();
    const [xl, xm, xr] = PL.xTicks;
    ctx.textAlign = 'left'; ctx.fillText(xl, padL + 4, H - 14);
    ctx.textAlign = 'right'; ctx.fillText(xr, W - padR, H - 14);
    ctx.textAlign = 'center'; ctx.fillText(xm, (padL + W) / 2, H - 14);
    ctx.lineWidth = 3.2; ctx.lineJoin = 'round';
    const b = bounds();
    for (let s = 0; s < P.length; s++) {
      const a = b[s], len = mod((b[(s + 1) % b.length] ?? CYCLE) - a, CYCLE) || CYCLE;
      ctx.strokeStyle = P[s].color;
      ctx.beginPath();
      const n = Math.max(4, Math.ceil(len / (CYCLE / 360)));
      for (let k = 0; k <= n; k++) {
        let phi = a + len * k / n;
        if (phi > CYCLE) phi -= CYCLE;   // keep the end of the last phase at CYCLE, not 0
        const x = X(PL.x(phi, state)), y = Y(PL.y(phi, state));
        k === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    const phi = state.phi[state.focus];
    const x = X(PL.x(phi, state)), y = Y(PL.y(phi, state));
    ctx.fillStyle = PAPER_HEX; ctx.strokeStyle = INK_HEX; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  /* ---------------- callouts ---------------- */
  // Drafting balloons in two columns either side of the model, elbow leaders,
  // de-overlapped every frame so orbiting never piles them up.
  const CALLOUTS = model.callouts || [];
  const calloutLayer = $('callouts');
  const leaderSvg = $('leaders');
  const SVGNS = 'http://www.w3.org/2000/svg';
  CALLOUTS.forEach((c) => {
    // short (לא חובה): שם קצר יותר למסך צר, למשל "משאבה (Impeller)" במקום "משאבה (Impeller): מסתובבת עם המנוע"
    c.short = c.short || c.name;
    c.el = h(`<div class="callout"><span class="bn">${c.n}</span><span class="nm">${esc(c.name)}</span></div>`);
    calloutLayer.appendChild(c.el);
    c.line = document.createElementNS(SVGNS, 'polyline');
    c.line.setAttribute('fill', 'none');
    c.line.setAttribute('stroke', 'rgba(22,27,38,.62)');
    c.line.setAttribute('stroke-width', '1');
    leaderSvg.appendChild(c.line);
    c.dot = document.createElementNS(SVGNS, 'circle');
    c.dot.setAttribute('r', '2.4');
    c.dot.setAttribute('fill', INK_HEX);
    leaderSvg.appendChild(c.dot);
  });
  const cv3 = new THREE.Vector3();
  const BOX = [];
  const [bmin, bmax] = V.box;
  for (const x of [bmin[0], bmax[0]]) for (const y of [bmin[1], bmax[1]]) for (const z of [bmin[2], bmax[2]]) BOX.push(new THREE.Vector3(x, y, z));
  const toScreen = (v, W, H) => [(v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H];
  function footprint(W, H) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    BOX.forEach((p) => { cv3.copy(p).project(camera); const [x, y] = toScreen(cv3, W, H); minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); });
    return { minX, maxX, minY, maxY };
  }
  function placeCallouts(W, H) {
    if (!layers.callouts) return;
    const { minX, maxX, minY, maxY } = footprint(W, H);
    const compact = W < 700;
    const items = CALLOUTS.filter((c) => !compact || !mech.compactCallouts || mech.compactCallouts.includes(c.n));
    CALLOUTS.forEach((c) => { c.el.style.opacity = 0; c.line.style.opacity = 0; c.dot.style.opacity = 0; const nm = c.el.querySelector('.nm'), t = compact ? c.short : c.name; if (nm.textContent !== t) nm.textContent = t; });
    const shown = [];
    items.forEach((c) => {
      c.at(cv3, state); cv3.project(camera);
      if (cv3.z >= 1) return;
      [c.ax, c.ay] = toScreen(cv3, W, H);
      shown.push(c);
    });
    shown.sort((a, b) => a.ax - b.ax);
    const half = Math.ceil(shown.length / 2);
    let sides = { L: shown.slice(0, half), R: shown.slice(half) };
    // מרווח בין שורות התוויות: מספיק לכיתוב בגודל 12.5–13 פיקסלים ולעיגול המספר
    const gap = compact ? 26 : 30;
    let wL = Math.max(0, ...sides.L.map((c) => c.el.offsetWidth));
    let wR = Math.max(0, ...sides.R.map((c) => c.el.offsetWidth));
    // מסך צר ושתי עמודות לא נכנסות זו ליד זו: כל התוויות בעמודה אחת, כדי שלא יעלו זו על זו (רק כשיש לעמודה מקום לגובה)
    if (compact && wL + wR + 16 > W && shown.length * gap <= free.h - 16) { sides = { L: [], R: shown.slice() }; wL = 0; wR = Math.max(0, ...shown.map((c) => c.el.offsetWidth)); }
    const fL = compact ? 4 : free.x, fR = compact ? W - 4 : free.x + free.w;
    const reach = figure ? 70 : 36;
    const colL = Math.max(fL + wL + 4, minX - (compact ? 4 : reach));
    const colR = Math.min(fR - wR - 4, maxX + (compact ? 4 : reach));
    const yTop = free.y + 8, yBot = free.y + free.h - 8;
    for (const [key, list] of Object.entries(sides)) {
      list.sort((a, b) => a.ay - b.ay);
      let y = -Infinity;
      list.forEach((c) => { c.ly = Math.max(c.ay, y + gap, yTop); y = c.ly; });
      const over = y - Math.min(yBot, Math.max(maxY, minY + list.length * gap) + 10);
      if (over > 0) list.forEach((c) => { c.ly -= over; });
      for (let k = list.length - 2; k >= 0; k--) list[k].ly = Math.min(list[k].ly, list[k + 1].ly - gap);
      list.forEach((c) => {
        const left = key === 'L';
        const colX = left ? colL : colR;
        c.el.classList.toggle('left', left);
        const ex = left ? colX - c.el.offsetWidth : colX;
        c.el.style.transform = `translate(${ex.toFixed(1)}px, ${(c.ly - 10).toFixed(1)}px)`;
        const elbow = left ? colX + 8 : colX - 8;
        c.line.setAttribute('points', `${c.ax.toFixed(1)},${c.ay.toFixed(1)} ${elbow.toFixed(1)},${c.ly.toFixed(1)} ${colX.toFixed(1)},${c.ly.toFixed(1)}`);
        c.dot.setAttribute('cx', c.ax.toFixed(1)); c.dot.setAttribute('cy', c.ay.toFixed(1));
        c.el.style.opacity = 1; c.line.style.opacity = 1; c.dot.style.opacity = 1;
      });
    }
  }

  /* ---------------- instance tags ---------------- */
  // sheet: numbered balloons under the model. figure: "Cyl 1" header tags above it with a dashed leader.
  const tags = [];
  const tagLines = [];
  if (N > 1 && model.tagAnchor) {
    for (let i = 0; i < N; i++) {
      const el = figure
        ? h(`<button class="itag" type="button">${esc(mech.instances.short)} ${i + 1}</button>`)
        : h(`<div class="callout cyltag"><span class="bn">${i + 1}</span></div>`);
      el.addEventListener('click', () => setFocus(i));
      stageEl.appendChild(el);
      tags.push(el);
      if (figure) {
        const ln = document.createElementNS(SVGNS, 'line');
        ln.setAttribute('stroke', 'rgba(22,27,38,.55)'); ln.setAttribute('stroke-width', '1'); ln.setAttribute('stroke-dasharray', '3 3');
        leaderSvg.appendChild(ln);
        tagLines.push(ln);
      }
    }
  }
  const tv = new THREE.Vector3();
  function placeTags(W, H) {
    tags.forEach((el, i) => {
      const s = phaseOf(state.phi[i]);
      if (el.dataset.s !== String(s)) {
        el.dataset.s = s;
        el.style.setProperty('--tagc', P[s].color);
        el.title = `${mech.instances.label} ${i + 1}: ${P[s].name}`;
      }
      el.classList.toggle('focus', i === state.focus);
      if (figure) {
        model.tagAnchor(i, cv3, 'above'); cv3.project(camera);
        const [x, y] = toScreen(cv3, W, H);
        model.tagAnchor(i, tv, 'point'); tv.project(camera);
        const [px, py] = toScreen(tv, W, H);
        const w = el.offsetWidth, hh = el.offsetHeight;
        el.style.transform = `translate(${(x - w / 2).toFixed(1)}px, ${(y - hh).toFixed(1)}px)`;
        const ln = tagLines[i];
        ln.setAttribute('x1', x.toFixed(1)); ln.setAttribute('y1', y.toFixed(1));
        ln.setAttribute('x2', px.toFixed(1)); ln.setAttribute('y2', py.toFixed(1));
      } else {
        model.tagAnchor(i, cv3, 'below'); cv3.project(camera);
        const [x, y] = toScreen(cv3, W, H);
        const bn = el.firstChild;
        bn.style.borderColor = bn.style.color = P[s].color;
        el.style.transform = `translate(${(x - 9).toFixed(1)}px, ${(y - 9).toFixed(1)}px)`;
      }
    });
  }

  /* ---------------- layout: centre the model in the free region ---------------- */
  let vw = 0, vh = 0, fitDist = 15;
  const free = { x: 0, y: 0, w: 0, h: 0 };
  function layout() {
    const r = stageEl.getBoundingClientRect();
    vw = r.width; vh = r.height;
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh;
    let fx = 0, fy = 0, fw = vw, fh = vh;
    const rect = (sel) => document.querySelector(sel)?.getBoundingClientRect();
    if (figure) {
      const card = rect('.card'), head = rect('.fig-head'), foot = rect('.fig-foot');
      fx = card.left - r.left + 12; fw = card.width - 24;
      fy = (head ? head.bottom : card.top) - r.top + 8;
      fh = (foot ? foot.top : card.bottom) - r.top - 8 - fy;
    } else if (innerWidth > 960) {
      // בעברית (dir=rtl) לוח הפעימה מימין ולוח המכשירים משמאל: מחשבים לפי המיקום בפועל
      const a = rect('.phase-panel'), c = rect('.instr-panel'), head = rect('.topbar'), foot = rect('.chart-panel');
      const left = a.left < c.left ? a : c, right = left === a ? c : a;
      fx = left.right + 10; fw = right.left - 10 - fx;
      fy = head.bottom + 4; fh = foot.top - 8 - fy;
    }
    Object.assign(free, { x: fx, y: fy, w: fw, h: fh });
    const offX = (fx + fw / 2) - vw / 2, offY = (fy + fh / 2) - vh / 2;
    camera.setViewOffset(vw, vh, -offX, -offY, vw, vh);
    camera.updateProjectionMatrix();
    const vFov = camera.fov * D2R;
    const tanV = Math.tan(vFov / 2) * (fh / vh);
    const tanH = Math.tan(vFov / 2) * camera.aspect * (fw / vw);
    const radius = innerWidth < 700 ? (V.radiusCompact ?? V.radius * 1.2) : figure ? (V.radiusFigure ?? V.radius * 1.15) : V.radius;
    fitDist = radius / Math.min(tanV, tanH);
    fitDist = Math.min(Math.max(fitDist, controls.minDistance + 0.5), controls.maxDistance);
    kit.outlineMat.uniforms.uPx.value = (2 * Math.tan(vFov / 2) / vh) * 1.4;
    sizeCharts();
  }
  addEventListener('resize', layout);
  if (document.fonts) document.fonts.ready.then(layout);

  /* ---------------- loop ---------------- */
  const clock = new THREE.Clock();
  let intro = 0;
  layout();
  camera.position.copy(TARGET).addScaledVector(VIEW_DIR, fitDist * 1.6);
  let lastFit = fitDist;
  const tmpV = new THREE.Vector3();

  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    // the rate follows the input with some inertia
    state.rate += (D.target(state.input) - state.rate) * (1 - Math.exp(-dt * (D.inertia ?? 1.4)));
    if (state.tween) {
      const tw = state.tween;
      tw.t += dt / tw.dur;
      const k = tw.t >= 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * tw.t);
      state.theta = tw.from + (tw.to - tw.from) * k;
      if (tw.t >= 1) state.tween = null;
    } else if (state.playing) {
      state.theta += D.degPerSec(state.rate) / state.slow * dt;
    }
    for (let i = 0; i < N; i++) state.phi[i] = phiOf(i);
    model.pose(state.theta, dt, state);

    if (intro < 1) {
      intro = Math.min(1, intro + dt / 1.8);
      const e = 1 - Math.pow(1 - intro, 3);
      tmpV.copy(camera.position).sub(controls.target).normalize();
      camera.position.copy(controls.target).addScaledVector(tmpV, fitDist * (1.6 - 0.6 * e));
    } else if (Math.abs(fitDist - lastFit) > 0.01) {
      tmpV.copy(camera.position).sub(controls.target).multiplyScalar(fitDist / lastFit);
      camera.position.copy(controls.target).add(tmpV);
    }
    lastFit = fitDist;
    controls.update();
    renderer.render(scene, camera);

    placeCallouts(vw, vh);
    placeTags(vw, vh);
    updatePanel();
    if (chart) drawChart();
    drawPlot();
    updateGauge();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // for scripted shots, the clip recorder and the console
  // setLayer: לשיעור באתר (למשל להציג את כל התוויות בשלב "הכירו את החלקים")
  const setLayer = (k, on) => {
    layers[k] = on;
    const b = document.querySelector(`.tog[data-layer="${k}"]`);
    if (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
    applyLayers();
  };
  window.__sheet = { state, model, mech, kit, api, setFocus, jumpTo, setPlaying, setLayer, layout };
  if (embedded) try { window.parent.postMessage({ type: 'inkworks-ready', id: mech.id }, location.origin); } catch { /* */ }
  return window.__sheet;
}


/* =========================================================================
   DOM, generated from the mechanism so index.html stays generic.
   כל הטקסטים מ־STR ומקובץ המנגנון. לוחות הטקסט בעברית מימין לשמאל; הקנבס, הגרפים והמספרים משמאל לימין.
   ========================================================================= */
function buildDom(mech, figure) {
  const m = mech.meta, P = mech.phases, N = mech.instances.count;
  const layerBtns = [...(mech.layers || []), { key: 'callouts', label: STR.labels, on: true }, { key: 'orbit', label: STR.orbit, on: false }]
    .map((l) => `<button type="button" class="tog${l.on !== false ? ' on' : ''}" data-layer="${l.key}" aria-pressed="${l.on !== false}">${esc(l.label)}</button>`).join('');
  const sp0 = mech.speed ?? mech.speeds[1] ?? mech.speeds[0];
  const speeds = mech.speeds.map((s) => `<button type="button" class="motion-btn${s === sp0 ? ' on' : ''}" data-s="${s}" aria-label="${STR.speedWord} ${speedLabel(s)}"><bdi dir="ltr">${speedLabel(s)}</bdi></button>`).join('');
  const focusSeg = N > 1
    ? `<div class="seg seg-mini" id="focusSeg" role="group" aria-label="${esc(STR.follow(mech.instances.label))}">${Array.from({ length: N }, (_, i) => `<button type="button" data-c="${i}"${i ? '' : ' class="on"'}>${i + 1}</button>`).join('')}</div>`
    : '';
  // רצועת השליטה: אותן מחלקות כמו באיורים המונפשים באתר (.motion-ctl / .motion-btn / .motion-range)
  const transport = `<div class="motion-ctl" role="group" aria-label="שליטה בתנועת המודל">
      <button type="button" class="motion-btn motion-play" id="playBtn" aria-label="${STR.pauseAria}">${ICON.pause}<span>${STR.pause}</span></button>
      <button type="button" class="motion-btn" id="prevBtn" aria-label="${STR.prevAria}"><span aria-hidden="true">→</span> ${STR.prev}</button>
      <button type="button" class="motion-btn" id="nextBtn" aria-label="${STR.nextAria}">${STR.next} <span aria-hidden="true">←</span></button>
      <label class="motion-time"><span class="motion-sr">${STR.time}</span><input type="range" class="motion-range" id="tRange" dir="ltr" min="0" max="${mech.cycle}" step="1" value="0"></label>
      <span class="motion-step" id="tStep" aria-hidden="true"></span>
    </div>`;
  const D = mech.driver;
  // לוח משלו של המנגנון (HTML קבוע שהמנגנון בונה), למשל בורר הילוכים ומד משולב
  const panel = mech.panel ? `<div class="mech-panel">${mech.panel(figure)}</div>` : '';
  const actions = (mech.actions || []).map((a, k) => `<button class="act motion-btn" id="act${k}" type="button">${esc(a.label)}</button>`).join('');
  const stage = `<div class="stage" id="stage" dir="ltr"><canvas id="gl" role="img" aria-label="${esc(m.alt || STR.model3d)}"></canvas><svg class="leaders" id="leaders" aria-hidden="true"></svg><div class="callouts" id="callouts" dir="rtl"></div></div>`;
  const chartEl = `<canvas id="chart" class="${mech.chart?.lift ? 'lift' : ''}" role="img" aria-label="${esc(mech.chart?.aria || STR.chartAria)}"></canvas>`;

  if (figure) {
    document.body.insertAdjacentHTML('afterbegin', `
      <div class="card" aria-hidden="true"></div>
      ${stage}
      <main class="fig">
        <header class="fig-head">
          <div class="status">
            <div><b id="statusSpeed">${STR.shownAt(speedLabel(sp0))}</b> &middot; <span id="statusPlay">${STR.running}</span></div>
            <div class="chip">${N > 1 ? `<span>${esc(mech.instances.short)} </span><span id="chipInst">1</span> &middot; ` : ''}<b id="chipPhase">${esc(P[0].name)}</b></div>
          </div>
          <div class="fig-title"><div class="toggles" role="group" aria-label="${STR.layers}">${layerBtns}</div></div>
        </header>
        <footer class="fig-foot">
          ${mech.chart && mech.chart.figure !== false ? `<div class="fig-chart">${chartEl}</div>` : ''}
          ${panel}
          ${transport}
          <div class="fig-row">
            <div class="motion-speed" id="slowSeg" role="group" aria-label="${STR.speed}">${speeds}</div>
            <div class="ctrl ctrl-inline"><label for="drive">${esc(D.inputLabel)}</label><input type="range" id="drive" dir="ltr" min="0" max="100"><span id="driveVal" dir="rtl"></span></div>
            ${actions ? `<div class="acts">${actions}</div>` : ''}
            ${focusSeg}
            <span class="orbit-hint">${STR.dragOrbit}</span>
          </div>
        </footer>
      </main>`);
    return;
  }

  const zones = (n, l) => Array.from({ length: n }, (_, i) => `<span>${l ? String.fromCharCode(65 + i) : i + 1}</span>`).join('');
  document.body.insertAdjacentHTML('afterbegin', `
    <div class="sheet" aria-hidden="true" dir="ltr">
      <div class="zones zones-top">${zones(8)}</div><div class="zones zones-bottom">${zones(8)}</div>
      <div class="zones zones-left">${zones(5, 1)}</div><div class="zones zones-right">${zones(5, 1)}</div>
    </div>
    ${stage}
    <main class="layout">
      <header class="topbar">
        <div class="fig-tag"><b>${esc(m.fig)}</b><span>${esc(m.caption)}</span></div>
        <div class="toggles" role="group" aria-label="${STR.layers}"><span class="lbl">${STR.show}</span>${layerBtns}</div>
      </header>
      <section class="masthead"><h1>${m.title}</h1><p class="lede">${esc(m.lede)}</p></section>
      <section class="block phase-panel" aria-live="polite">
        <div class="block-head"><span class="ph-n">A</span><span>${esc(mech.instances.label)}</span>${focusSeg}</div>
        <div class="phase-now">
          <div class="phase-num" id="phaseNum">01</div>
          <div><div class="phase-name" id="phaseName">${esc(P[0].name)}</div><div class="phase-nick" id="phaseNick"></div></div>
        </div>
        <p class="phase-text" id="phaseText"></p>
        <ol class="phase-list" id="phaseList" style="grid-template-columns: repeat(${P.length}, 1fr)">
          ${P.map((p, k) => `<li data-s="${k}" title="${esc(p.name)}"><i style="background:${p.color}"></i>${esc(p.list || p.nick)}</li>`).join('')}
        </ol>
        ${mech.formula ? '<p class="formula-line" id="formula"></p>' : ''}
        <dl class="readout" id="readout"></dl>
      </section>
      <section class="block instr-panel">
        <div class="block-head"><span class="ph-n">B</span><span>${STR.instruments}</span></div>
        ${panel}
        ${mech.gauge ? `<div class="gauge-wrap" dir="ltr"><svg class="gauge" id="gauge" viewBox="0 0 200 150" aria-hidden="true"></svg><div class="gauge-read"><b id="gaugeVal"></b><span>${esc(mech.gauge.unit)}</span></div></div>` : ''}
        <div class="ctrl">
          <div class="ctrl-row"><label for="drive">${esc(D.inputLabel)}</label><span id="driveVal"></span></div>
          <input type="range" id="drive" dir="ltr" min="0" max="100">
          ${D.inputHint ? `<p class="hint">${esc(D.inputHint)}</p>` : ''}
        </div>
        <div class="ctrl">
          <div class="ctrl-row"><label>${STR.slowMotion}</label><bdi dir="ltr" id="slowVal">${speedLabel(sp0)}</bdi></div>
          <div class="motion-speed" id="slowSeg" role="group" aria-label="${STR.speed}">${speeds}</div>
        </div>
        ${mech.plot ? `<div class="plot-box"><div class="plot-head"><span>${esc(mech.plot.label)}</span>${N > 1 ? `<span class="plot-sub">${esc(mech.instances.short)} <b id="plotInst">1</b></span>` : ''}</div><canvas id="plot" width="560" height="300" aria-hidden="true"></canvas></div>` : ''}
        ${transport}
        ${actions ? `<div class="acts">${actions}</div>` : ''}
        <div class="title-block" aria-label="${STR.drawingInfo}">
          <div class="tb-main"><span>${STR.title}</span><b>${esc(m.titleBlock.title)}</b></div>
          <div class="tb-grid">
            <div><span>${STR.dwg}</span><b dir="ltr">${esc(m.titleBlock.dwg)}</b></div>
            <div><span>${STR.scale}</span><b>${esc(m.titleBlock.scale || STR.nts)}</b></div>
            <div><span>${STR.sheet}</span><b dir="ltr">1 / 1</b></div>
          </div>
        </div>
      </section>
      <section class="block chart-panel" style="--rows:${N}">
        <div class="block-head"><span class="ph-n">C</span><span>${esc(mech.chart?.label || STR.cycleChart)}</span>
          <ul class="key" aria-label="${STR.key}">${mech.chart?.key
            ? mech.chart.key.map((k) => `<li><i class="${k.dash ? 'dash' : ''}" style="--c:${k.color};background:${k.color}"></i>${esc(k.label)}</li>`).join('')
            : mech.chart?.lift
            ? [...mech.chart.lift.curves.map((c) => `<li><i class="${c.dash?.length ? 'dash' : ''}" style="--c:${c.color}"></i>${esc(c.label)}</li>`), mech.chart.lift.shade ? `<li><i class="hatch" style="--c:${mech.chart.lift.shade.color}"></i>${esc(mech.chart.lift.shade.label)}</li>` : ''].join('')
            : P.map((p) => `<li><i style="background:${p.color}"></i>${esc(p.key || p.name)}</li>`).join('')}</ul>
        </div>
        ${chartEl}
        ${mech.chart?.note ? `<p class="chart-note">${esc(mech.chart.note)}</p>` : ''}
      </section>
    </main>`);
}
