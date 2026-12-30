// ציור האנימציה על קנבס, והמצב שלה. בלי ספריות ובלי גישה לדף, כדי שאפשר לצייר אותה גם מחוץ לדפדפן.
// ציור מקורי לאתר מוטיטק. ענן = האזור שבו יש סיכוי גבוה למצוא את האלקטרון. הנקודות יושבות בעיקר על הגבול שלו:
// הזווית לפי הפונקציות של האורביטלים, והמרחק לפי אטום דמוי מימן בלי צמתים (r^l·e^-r). הפרטים הפנימיים של קליפות גבוהות לא מצוירים.
import { EL, BLOCK, CAP, confText, sup } from './elements.js';

export const COL = [
  { main: '#1f5fc4', tint: '#dbe7f9', glow: [120, 176, 255], name: 'ענן עגול' },
  { main: '#b45309', tint: '#fde6c8', glow: [255, 178, 92], name: 'שני בלונים' },
  { main: '#15803d', tint: '#d3f0dc', glow: [110, 224, 150], name: 'ארבעה בלונים' },
  { main: '#8a2fb8', tint: '#eddcf7', glow: [218, 150, 255], name: 'צורה מורכבת' },
];
const INK = '#14223a', MUTED = '#50607a', NIGHT = '#0d1c36', SOFT = '#a9bbd8', FONT = '"IBM Plex Sans Hebrew", system-ui, "Segoe UI", Arial, sans-serif';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

/* ---------------- ענני הנקודות ---------------- */
let seed = 7;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const ANG = [
  [() => 1],
  [(x, y, z) => z, (x) => x, (x, y) => y],
  [(x, y, z) => 3 * z * z - 1, (x, y, z) => x * z, (x, y, z) => y * z, (x, y) => x * y, (x, y) => x * x - y * y],
  [(x, y, z) => z * (5 * z * z - 3), (x, y, z) => x * (5 * z * z - 1), (x, y, z) => y * (5 * z * z - 1), (x, y, z) => z * (x * x - y * y), (x, y, z) => x * y * z, (x, y) => x * (x * x - 3 * y * y), (x, y) => y * (3 * x * x - y * y)],
];
const N_PTS = [2200, 1300, 1000, 820];
const LEVEL = [0, 0.62, 0.46, 0.52];                               // גבול הענן, כחלק מהצפיפות הגבוהה ביותר (של הפונקציה, לא הריבוע)
const CLOUD = ANG.map((fs, l) => fs.map((f) => {
  const out = new Float32Array(N_PTS[l] * 3), h = (r) => (l ? (r / l) ** l * Math.exp(l - r) : 0);
  const root = (a, lo, hi) => { const up = h(lo) * a < LEVEL[l]; for (let j = 0; j < 26; j++) { const m = (lo + hi) / 2; ((h(m) * a < LEVEL[l]) === up) ? (lo = m) : (hi = m); } return (lo + hi) / 2; };
  let top = 0;                                                    // כל ענן מנורמל לכיוון הצפוף ביותר שלו
  for (let i = 0; i < 20000; i++) { const z = 2 * rnd() - 1, w = rnd() * Math.PI * 2, s = Math.sqrt(1 - z * z); top = Math.max(top, Math.abs(f(s * Math.cos(w), s * Math.sin(w), z))); }
  const far = l ? root(1, l, 12) : 1;
  for (let i = 0; i < N_PTS[l];) {
    const z = 2 * rnd() - 1, w = rnd() * Math.PI * 2, s = Math.sqrt(1 - z * z), x = s * Math.cos(w), y = s * Math.sin(w);
    let r;
    if (!l) { const u = rnd(); r = u < 0.45 ? 1 - 0.03 * rnd() : u < 0.6 ? Math.cbrt(rnd()) : 0.9 * rnd(); }
    else {
      const a = Math.min(1, Math.abs(f(x, y, z)) / top); if (a <= LEVEL[l]) continue;
      const r1 = root(a, 1e-3, l), r2 = root(a, l, 12), u = rnd();
      if (rnd() > (r2 / far) ** 2 + 0.12) continue;
      r = (u < 0.72 ? r2 : u < 0.88 ? r1 : r1 + (r2 - r1) * rnd()) / far;
    }
    out[i * 3] = x * r; out[i * 3 + 1] = y * r; out[i * 3 + 2] = z * r; i++;
  }
  return out;
}));

// במכשיר איטי מציירים פחות נקודות (index.html מודד את הקצב)
export const quality = { step: 1 };
// only: לצייר רק ענן אחד מהסוג, כדי שיראו את הצורה שלו לבד
const HUE = [[1, 1, 1], [1, .72, .62], [1, 1, .55], [.8, 1, 1], [1, .8, 1.15], [.75, .9, 1.1], [1.15, .75, .8]];
function cloud(ctx, l, c, cx, cy, R, time, fresh, dot, only = -1) {
  const n = 2 * l + 1, one = only >= 0, a = one ? 0.45 * Math.sin(time * 0.6) : time * 0.45 + 0.5, t = one ? 0.18 : 0.42 + 0.1 * Math.sin(time * 0.3);
  const ca = Math.cos(a), sa = Math.sin(a), ct = Math.cos(t), st = Math.sin(t), [r, g, b] = COL[l].glow;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const last = (c - 1) % n;                                       // קודם אלקטרון אחד בכל ענן, ואז השני
  for (let o = 0; o < n; o++) {
    if (only < 0 ? o >= c : o !== only) continue;
    const pair = c > n + o, isNew = only < 0 && o === last;
    const al = (one ? 0.95 : pair ? 0.85 : 0.6) * (isNew ? fresh : 1) + (isNew ? 0.4 * (1 - Math.abs(2 * fresh - 1)) : 0);
    if (al < 0.02) continue;
    const p = CLOUD[l][o], H = HUE[o], q = (v, i) => Math.min(255, Math.round(v * H[i] * (1 - mix) + 255 * mix)), mix = isNew ? 0.25 : 0;
    ctx.fillStyle = `rgb(${q(r, 0)},${q(g, 1)},${q(b, 2)})`;
    for (let i = 0; i < p.length; i += 3 * quality.step) {
      const x = p[i] * ca - p[i + 1] * sa, y0 = p[i] * sa + p[i + 1] * ca, y = y0 * ct - p[i + 2] * st, z = y0 * st + p[i + 2] * ct;
      // y = לעומק, z = למעלה
      ctx.globalAlpha = clamp(al * (0.75 - 0.4 * y), 0.03, 1);
      const s = dot * (1.05 - 0.3 * y);
      ctx.fillRect(cx + x * R, cy - z * R, s, s);
    }
  }
  ctx.restore();
}

/* ---------------- טקסט ---------------- */
const font = (ctx, px, w = 400) => { ctx.font = `${w} ${px}px ${FONT}`; };
function text(ctx, s, x, y, px, { w = 400, fill = INK, align = 'center', dir = 'rtl', max } = {}) {
  ctx.direction = dir; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = fill;
  font(ctx, px, w);
  if (max) while (px > 8 && ctx.measureText(s).width > max) font(ctx, (px -= 0.5), w);
  ctx.fillText(s, x, y);
}
const ltr = (s) => `\u2066${s}\u2069`;
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

/* ---------------- מצב ---------------- */
// run: ממלאים מיסוד ליסוד. dur = כמה שניות נמשך הקטע (בקצב של ההסבר הקולי). pow > 1: מתחילים לאט ומאיצים
export const RUNS = {
  row1: { from: 1, to: 2, dur: 8, then: 'ask' },
  row2: { from: 3, to: 10, dur: 16.3, pow: 1.5 },
  row3: { from: 11, to: 18, dur: 10 },
  row4: { from: 19, to: 36, dur: 10.8 },
  rest: { from: 37, to: 118, dur: 11.8, pow: 1.05 },
};
const PICK = { h: 1, o: 8, cu: 29, pt: 78 };
const pace = (z) => (z <= 10 ? 1.7 : z <= 18 ? 1.2 : z <= 36 ? 0.7 : 0.32); // שניות ליסוד בהפעלה רציפה

export class Table {
  constructor(still = false) { this.still = still; this.time = 0; this.z = 1; this.fill = 1; this.mode = 'el'; this.age = 9; this.dwell = 1; this.run = null; this.playing = false; this.modeAge = 0; }
  set(z, { fill } = {}) {
    z = clamp(Math.round(z), 1, 118);
    if (z !== this.z || this.mode !== 'el') this.age = 0;
    this.z = z; this.setMode('el');
    this.fill = fill ?? z;
  }
  setMode(m) { if (m !== this.mode) this.modeAge = 0; this.mode = m; }
  command(c) {
    this.run = null; this.playing = false;
    if (RUNS[c]) {
      const r = RUNS[c];
      if (this.still) return r.then ? this.command(r.then) : this.set(r.to);
      this.set(r.from); this.age = 0; this.run = { ...r, t: 0 }; this.playing = true;
    } else if (PICK[c]) this.set(PICK[c], { fill: c === 'h' ? 1 : 118 });
    else if (c === 'car') { this.z = 1; this.fill = 0; this.setMode('car'); this.modeAge = 0; }
    else if (c === 'ask') { this.set(2); this.age = 9; this.setMode('ask'); }
    else if (c === 'col') { this.fill = Math.max(19, this.fill > 19 && this.fill < 118 ? 19 : this.fill); this.setMode('col'); }
    else if (c === 'all') { this.fill = 118; this.setMode('all'); }
  }
  play(on) {
    if (on && this.z >= 118 && !this.run) this.set(1);
    if (on && this.mode !== 'el') { const z = this.mode === 'ask' ? 3 : this.mode === 'col' ? 19 : 1; this.set(z); }
    if (on && this.fill > this.z) this.fill = this.z;
    this.playing = on;
  }
  update(dt) {
    this.time += dt; this.age += dt; this.modeAge += dt;
    if (!this.playing) return;
    if (this.run) {
      const r = this.run, n = r.to - r.from + 1;
      r.t += dt;
      const u = clamp(r.t / r.dur, 0, 0.99999), z = r.from + Math.floor(n * Math.pow(u, r.pow ?? 1));
      this.dwell = r.dur / n;
      if (z !== this.z) this.set(z);
      if (r.t >= r.dur) { this.run = null; this.playing = false; if (r.then) this.command(r.then); }
    } else {
      this.dwell = pace(this.z);
      if (this.age >= this.dwell) { if (this.z >= 118) { this.playing = false; this.command('all'); } else this.set(this.z + 1); }
    }
  }
}

/* ---------------- הטבלה ---------------- */
export function layout(W, H) {
  const pad = W < 560 ? 8 : 16, wide = W >= 640, cw = (W - 2 * pad) / 18;
  const ch = clamp(H * (wide ? 0.5 : 0.42) / 9.55, 15, Math.min(cw * 1.35, 54));
  const legend = clamp(ch * 1.05, 20, 34);
  const ty = H - pad - ch * 9.55;
  return { W, H, pad, wide, cw, ch, tx: pad, ty, legend, stage: { x: pad, y: pad, w: W - 2 * pad, h: ty - legend - 2 * pad + 2 } };
}
const rowY = (L, row) => L.ty + (row <= 7 ? row - 1 : row - 1 + 0.55) * L.ch;
export function hit(L, x, y, fill) {
  for (let z = 1; z <= fill; z++) { const e = EL[z], cx = L.tx + (e.col - 1) * L.cw, cy = rowY(L, e.row); if (x >= cx && x < cx + L.cw && y >= cy && y < cy + L.ch) return z; }
  return 0;
}
const CAR_SET = new Set([1, 6, 7, 8, 26]);

function drawTable(ctx, L, s) {
  const { cw, ch } = L, g = cw > 30 ? 2 : 1, r = Math.min(4, cw * 0.16);
  // הקו שמראה איפה נכנסות שתי השורות הנפרדות
  if (s.fill >= 57) {
    ctx.strokeStyle = COL[3].main; ctx.globalAlpha = 0.55; ctx.lineWidth = 1.2; ctx.setLineDash([3, 3]);
    ctx.beginPath(); const x = L.tx + 2 * cw; ctx.moveTo(x, rowY(L, 6)); ctx.lineTo(x, rowY(L, 8) + ch * (s.fill >= 89 ? 2 : 1)); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
  }
  // פס לכל שורה, כדי שיראו מה עוד לא התמלא
  if (s.mode !== 'all') for (let row = 1; row <= 7; row++) {
    const begun = s.fill >= [1, 3, 11, 19, 37, 55, 87][row - 1], y = rowY(L, row);
    rr(ctx, L.tx, y + g / 2, cw * 18, ch - g, r); ctx.fillStyle = '#f6f8fb'; ctx.fill();
    if (!begun && s.mode !== 'car' && !(s.mode === 'ask' && row === 2)) text(ctx, `שורה ${row}`, L.tx + cw * 9, y + ch * 0.64, Math.min(13, ch * 0.42), { fill: '#6b7590' });
  }
  const pulse = 0.5 + 0.5 * Math.sin(s.time * 3.2);
  for (let z = 1; z <= 118; z++) {
    const e = EL[z], car = s.mode === 'car' && CAR_SET.has(z);
    if (z > s.fill && !car) continue;
    const x = L.tx + (e.col - 1) * cw, y = rowY(L, e.row), C = COL[e.l];
    let on = s.mode === 'el' && z === s.z, dim = false;
    if (s.mode === 'col') { on = e.col === 1 && z !== 1 && z <= 19; dim = !on; }
    if (car) on = s.modeAge > [0, .6, 1.4, 1.4, .1][[26, 6, 1, 7, 8].indexOf(z)] * 1.6;
    if (car && !on) continue;
    const pop = s.mode === 'el' && z === s.z && s.fill === z ? 1 + 0.35 * (1 - ease(s.age / 0.35)) : 1;
    const w = (cw - g) * pop, h = (ch - g) * pop, x0 = x + g / 2 - (w - cw + g) / 2, y0 = y + g / 2 - (h - ch + g) / 2;
    ctx.globalAlpha = dim ? 0.45 : 1;
    rr(ctx, x0, y0, w, h, r); ctx.fillStyle = on ? C.main : C.tint; ctx.fill();
    if (on) { ctx.lineWidth = 1.5; ctx.strokeStyle = INK; ctx.stroke(); }
    const fs = Math.min(cw * (cw > 34 ? 0.42 : 0.5), ch * 0.52);
    text(ctx, e.sym, x + cw / 2, y + ch / 2 + fs * (cw > 34 ? 0.5 : 0.36), fs, { w: 600, fill: on ? '#fff' : INK, dir: 'ltr' });
    if (cw > 34) text(ctx, String(z), x + cw / 2, y + ch * 0.27, Math.min(10.5, ch * 0.24), { fill: on ? '#fff' : MUTED, dir: 'ltr' });
    ctx.globalAlpha = 1;
  }
  if (s.mode === 'ask') {
    const y = rowY(L, 2);
    ctx.strokeStyle = COL[0].main; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]); ctx.globalAlpha = 0.5 + 0.5 * pulse;
    rr(ctx, L.tx + 1, y + 1, cw * 18 - 2, ch - 2, 5); ctx.stroke(); ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    text(ctx, 'כמה יסודות יהיו כאן?', L.tx + cw * 9, y + ch * 0.68, clamp(ch * 0.55, 12, 20), { w: 700, fill: COL[0].main });
  }
}

/* סמל קטן של צורת הענן */
function icon(ctx, l, x, y, r, col) {
  ctx.fillStyle = col;
  const lobe = (a) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(r * 0.55, 0, r * 0.5, r * [0, .36, .28, .2][l], 0, 0, 7); ctx.fill(); ctx.restore(); };
  if (l === 0) { ctx.beginPath(); ctx.arc(x, y, r * 0.75, 0, 7); ctx.fill(); }
  else for (let i = 0; i < 2 * l; i++) lobe(Math.PI / l * i + (l === 1 ? Math.PI / 2 : l === 2 ? Math.PI / 4 : Math.PI / 2));
}
function drawLegend(ctx, L, s) {
  const first = [1, 5, 21, 57], w = L.cw * 18 / 4, y = L.ty - L.legend - 1, fs = clamp(L.legend * 0.52, 11, 16);
  if (s.mode === 'car' || s.mode === 'ask') return;
  for (let l = 0; l < 4; l++) {
    if (s.fill < first[l]) continue;
    const x = L.tx + w * (3 - l), C = COL[l], on = s.mode === 'el' && EL[s.z].l === l;
    rr(ctx, x + 2, y, w - 4, L.legend - 3, 6); ctx.fillStyle = on || s.mode === 'all' ? C.tint : '#f3f6fa'; ctx.fill();
    const t = `עד ${CAP[l]}`, mid = x + w / 2;
    icon(ctx, l, mid + w * 0.22, y + (L.legend - 3) / 2, L.legend * 0.32, C.main);
    text(ctx, `${ltr(BLOCK[l])} ${t}`, mid + w * 0.22 - L.legend * 0.5, y + (L.legend - 3) / 2 + fs * 0.36, fs, { w: 600, fill: C.main, align: 'right', max: w * 0.62 });
  }
}

/* ---------------- הבמה ---------------- */
function tile(ctx, e, x, y, s, big = true) {                     // משבצת של יסוד, כמו בטבלה
  const C = COL[e.l];
  rr(ctx, x, y, s, s, s * 0.09); ctx.fillStyle = '#fff'; ctx.fill();
  rr(ctx, x, y, s, s * 0.08, [s * 0.09, s * 0.09, 0, 0]); ctx.fillStyle = C.main; ctx.fill();
  text(ctx, String(e.z), x + s * 0.09, y + s * 0.26, s * 0.16, { w: 600, fill: C.main, align: 'left', dir: 'ltr' });
  text(ctx, e.sym, x + s / 2, y + s * 0.66, s * 0.46, { w: 700, dir: 'ltr' });
  if (big) text(ctx, e.name, x + s / 2, y + s * 0.88, s * 0.155, { w: 600, max: s * 0.92 });
}
function electron(ctx, x0, y0, x1, y1, u, dot, glow) {
  if (u <= 0 || u >= 1) return;
  const P = (v) => { const k = ease(v); return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 26]; };
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (let i = 0; i < 10; i++) { const a = P(Math.max(0, u - i * 0.03)), b = P(Math.max(0, u - (i + 1) * 0.03)); ctx.strokeStyle = `rgba(${glow},${0.5 * (1 - i / 10)})`; ctx.lineWidth = dot * 2.6 * (1 - i / 11); ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); }
  const [x, y] = P(u); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, dot * 2.1, 0, 7); ctx.fill();
  ctx.restore();
}
function nucleus(ctx, x, y, r, z) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = '#e0482d'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = '#ffd9d0'; ctx.stroke();
  text(ctx, `+${z}`, x, y + r * 0.36, r * (z > 99 ? 0.8 : z > 9 ? 0.95 : 1.05), { w: 700, fill: '#fff', dir: 'ltr' });
}

function stageElement(ctx, L, s) {
  const { x, y, w, h } = L.stage, e = EL[s.z], C = COL[e.l], wide = L.wide;
  const foot = clamp(h * 0.13, 24, 38), hh = h - foot;                 // הפס התחתון: איפה ברכב
  const side = wide ? clamp(hh * 0.92 - 58, 70, 200) : clamp(Math.min(w * 0.31, hh * 0.46), 84, 128);
  const R = Math.min(hh * 0.47, (w - side * (wide ? 2.6 : 1.12)) * 0.47);
  const cx = wide ? x + w / 2 : x + 10 + Math.max(R, (w - side - 18) / 2), cy = y + hh * (wide ? 0.5 : 0.46);
  const fly = Math.min(0.75, s.dwell * 0.55), u = s.age / fly, fresh = ease((s.age - fly * 0.8) / Math.min(0.5, s.dwell * 0.4));
  const dot = clamp(R / 78, 1, 2.6);
  cloud(ctx, e.l, e.c, cx, cy, R * (e.l === 0 ? 0.86 : 1), s.time, fresh, dot);
  electron(ctx, x + w * 0.04, y + h * 0.06, cx, cy, u, dot, C.glow);
  nucleus(ctx, cx, cy, clamp(R * 0.13, 9, 20), e.z);

  // המשבצת וכמה פרוטונים
  const tx = x + w - side - (wide ? 18 : 9), ty = y + (wide ? 16 : 9), fs = clamp(side * 0.125, 11.5, 17);
  tile(ctx, e, tx, ty, side);
  let yy = ty + side + fs * 1.55;
  const right = tx + side, line = (a, b, col = '#fff') => {
    text(ctx, a, right, yy, fs, { fill: SOFT, align: 'right', max: side });
    ctx.font = `400 ${fs}px ${FONT}`; const ww = ctx.measureText(a + ' ').width;
    text(ctx, b, right - ww, yy, fs * 1.08, { w: 700, fill: col, align: 'right', max: side - ww });
    yy += fs * 1.5;
  };
  line('פרוטונים:', String(e.z)); line('אלקטרונים:', String(e.z));

  // הענן שמתמלא, הקליפות והגודל
  const nx = wide ? x + 22 : x + 12, big = wide ? clamp(h * 0.13, 24, 44) : clamp(h * 0.115, 22, 34);
  const ny = wide ? y + hh * 0.06 + big : y + hh - fs * 1.0, gw = Math.min(w * 0.22, 210);
  const nota = `${e.n}${BLOCK[e.l]}${sup(e.c)}`, sh = `קליפות: ${ltr(e.shells.join(' · '))}`;
  const cnt = `${e.c} מתוך ${CAP[e.l]}`;
  if (!wide) {                                                    // רקע כהה, כדי שהנקודות של הענן לא יסתירו את הטקסט
    font(ctx, big, 700); let bw = ctx.measureText(nota).width + 14; font(ctx, fs); bw += ctx.measureText(cnt).width;
    rr(ctx, nx - 5, ny - big * 0.95, bw + 4, big * 1.2, 7); ctx.globalAlpha = 0.82; ctx.fillStyle = NIGHT; ctx.fill(); ctx.globalAlpha = 1;
  }
  text(ctx, nota, nx, ny, big, { w: 700, fill: `rgb(${C.glow})`, align: 'left', dir: 'ltr' });
  const nw = ctx.measureText(nota).width;
  text(ctx, cnt, nx + nw + 8, ny - 2, fs, { fill: SOFT, align: 'left' });
  if (wide) { text(ctx, sh, nx, ny + fs * 1.9, fs, { fill: '#fff', align: 'left', max: w * 0.3 }); gauge(ctx, e, nx, ny + fs * 3.7, gw, fs); }
  else gauge(ctx, e, tx, Math.min(yy + 2, y + hh - fs * 1.2), side, fs * 0.94);

  // הפס התחתון
  if (!wide || e.car || e.predicted) { ctx.fillStyle = 'rgba(255,255,255,.09)'; rr(ctx, x, y + h - foot, w, foot, [0, 0, 12, 12]); ctx.fill(); }
  const by = y + h - foot / 2 + fs * 0.36;
  if (e.real && s.age > fly * 0.5) {
    const t = `חריג. בפועל: ${ltr(confText(e))}`, m = wide ? w * 0.3 : w - side - 40, px = fs * 0.98;
    font(ctx, px, 700); const bw = Math.min(m, ctx.measureText(t).width + 16);
    const bx = wide ? nx : x + 8, yb = wide ? ny + fs * 5.1 : y + 8;
    rr(ctx, bx, yb, bw, px * 1.9, px * 0.95); ctx.fillStyle = '#ffd34d'; ctx.fill();
    text(ctx, t, bx + bw / 2, yb + px * 1.3, px, { w: 700, max: bw - 12 });
  }
  if (e.predicted) text(ctx, 'יסוד כבד מאוד. הסידור שלו הוא תחזית', x + w / 2, by, fs * 1.02, { fill: '#ffd34d', max: w * 0.94 });
  else if (e.car) text(ctx, `ברכב: ${e.car}`, x + w / 2, by, fs * 1.08, { w: 600, fill: '#fff', max: w * 0.94 });
  else if (!wide) text(ctx, sh, x + w / 2, by, fs, { fill: SOFT, max: w * 0.94 });
}
function gauge(ctx, e, x, y, w, fs) {
  text(ctx, 'גודל', x + w, y, fs, { fill: SOFT, align: 'right' });
  if (e.r) text(ctx, `${e.r} pm`, x, y, fs, { w: 700, fill: '#fff', align: 'left', dir: 'ltr' });
  else text(ctx, 'לא נמדד', x, y, fs, { fill: SOFT, align: 'left' });
  const yy = y + fs * 0.55, h = clamp(fs * 0.36, 4, 7);
  rr(ctx, x, yy, w, h, h / 2); ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fill();
  if (e.r) { const k = clamp(e.r / 260, 0.02, 1); rr(ctx, x + w * (1 - k), yy, w * k, h, h / 2); ctx.fillStyle = `rgb(${COL[e.l].glow})`; ctx.fill(); }
}

function stageCar(ctx, L, s) {
  const { x, y, w, h } = L.stage, rows = [['הפלדה', [26, 6]], ['הדלק', [6, 1]], ['האוויר', [7, 8]]];
  const rh = h / 3.35, ts = Math.min(rh * 0.82, w * 0.21), fs = clamp(rh * 0.3, 16, 30);
  rows.forEach(([name, zs], i) => {
    const k = ease((s.modeAge - 0.3 - i * 1.1) / 0.6); if (!k) return;
    const yy = y + h * 0.06 + i * rh * 1.04;
    ctx.globalAlpha = k;
    text(ctx, name, x + w * (L.wide ? 0.7 : 0.95), yy + ts * 0.6, fs, { w: 700, fill: '#fff', align: 'right' });
    zs.forEach((z, j) => tile(ctx, EL[z], x + w * (L.wide ? 0.5 : 0.62) - (j + 1) * (ts + 10) + (1 - k) * 20, yy, ts));
    ctx.globalAlpha = 1;
  });
}
function stageAsk(ctx, L, s) {
  const { x, y, w, h } = L.stage, fs = clamp(h * 0.09, 17, 30);
  const R = Math.min(h * 0.24, w * 0.17), cy = y + h * 0.36;
  [1, 2].forEach((z, i) => { const cx = x + w * (i ? 0.29 : 0.71); cloud(ctx, 0, z, cx, cy, R, s.time, 1, clamp(R / 60, 1, 2)); nucleus(ctx, cx, cy, clamp(R * 0.17, 9, 18), z); text(ctx, EL[z].name, cx, cy + R + fs * 1.1, fs * 0.9, { w: 600, fill: '#fff' }); });
  text(ctx, 'בשורה הראשונה: 2 יסודות', x + w / 2, y + h * 0.83, fs, { w: 700, fill: '#fff', max: w * 0.9 });
  text(ctx, 'ובשורה השנייה?', x + w / 2, y + h * 0.95, fs, { w: 700, fill: '#ffd34d' });
}
function stageCol(ctx, L, s) {
  const { x, y, w, h } = L.stage, fs = clamp(h * 0.08, 15, 28), rh = h * 0.235, ts = Math.min(rh * 0.86, w * 0.2);
  [3, 11, 19].forEach((z, i) => {
    const e = EL[z], yy = y + h * 0.055 + i * rh, rx = x + w * (L.wide ? 0.74 : 0.955);
    tile(ctx, e, rx - ts, yy, ts);
    const n = e.shells.length, step = Math.min(w * 0.145, ts * 0.95), r = step * 0.38;
    e.shells.forEach((c, k) => {
      const cx = rx - ts - step * (k + 0.85), cy = yy + ts / 2, lastOne = k === n - 1;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fillStyle = lastOne ? '#ffd34d' : 'rgba(255,255,255,.14)'; ctx.fill();
      text(ctx, String(c), cx, cy + r * 0.4, r * 1.1, { w: 700, fill: lastOne ? INK : '#fff', dir: 'ltr' });
    });
  });
  text(ctx, 'כמה אלקטרונים יש בכל קליפה', x + w / 2, y + h * 0.83, fs * 0.9, { fill: SOFT, max: w * 0.92 });
  text(ctx, 'בקליפה החיצונית: אלקטרון אחד', x + w / 2, y + h * 0.94, fs, { w: 700, fill: '#ffd34d', max: w * 0.92 });
}
function stageAll(ctx, L, s) {
  const { x, y, w, h } = L.stage, wide = L.wide, fs = clamp(h * 0.085, 15, 26);
  const cell = wide ? w / 4 : w / 2, R = wide ? Math.min(h * 0.33, cell * 0.43) : Math.min(h * 0.18, cell * 0.33);
  for (let l = 0; l < 4; l++) {
    const k = ease((s.modeAge - l * 0.55) / 0.6); if (!k) continue;
    const cx = x + w - cell * ((wide ? l : l % 2) + 0.5) + (wide ? 0 : cell * 0.12), cy = y + (wide ? h * 0.42 : h * (0.24 + 0.49 * (l > 1)));
    ctx.save(); ctx.globalAlpha = k;
    cloud(ctx, l, 2 * l + 2, cx, cy, R * k * (l ? 1.08 : 0.84), s.time, 1, clamp(R / 70, 0.9, 2), [0, 0, 1, 1][l]);
    ctx.restore();
    if (wide) text(ctx, `${ltr(BLOCK[l])}: ${CAP[l]} מקומות`, cx, y + h * 0.9, fs, { w: 700, fill: `rgb(${COL[l].glow})`, max: cell * 0.9 });
    else { text(ctx, String(CAP[l]), cx - R - 26, cy + 4, fs * 1.4, { w: 700, fill: `rgb(${COL[l].glow})`, dir: 'ltr' }); text(ctx, 'מקומות', cx - R - 26, cy + fs, fs * 0.68, { fill: SOFT }); }
  }
}

export function draw(ctx, W, H, s) {
  const L = layout(W, H), { x, y, w, h } = L.stage;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
  ctx.save(); rr(ctx, x, y, w, h, 12); ctx.fillStyle = NIGHT; ctx.fill(); ctx.clip();
  ({ car: stageCar, ask: stageAsk, col: stageCol, all: stageAll }[s.mode] ?? stageElement)(ctx, L, s);
  ctx.restore();
  drawLegend(ctx, L, s);
  drawTable(ctx, L, s);
  return L;
}
