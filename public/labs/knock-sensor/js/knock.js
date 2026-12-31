// ציור האנימציה על קנבס, והמצב שלה. בלי ספריות ובלי גישה לדף, כדי שאפשר לצייר אותה גם מחוץ לדפדפן.
// ציור מקורי לאתר מוטיטק. החישוב והמקורות: model.js. התנועה מואטת מאוד, והרעידה מוגדלת כדי שיראו אותה.
import { simulate, travel, pressure, burned, ring, limit, controlLoop, LOOP, FREQ } from './model.js';

const INK = '#14223a', MUTED = '#50607a', LINE = '#c5cfdd', BLUE = '#1f5fc4', RED = '#c22f2f', ORANGE = '#b45309', GREEN = '#15803d', PURPLE = '#7a3fb0';
const FRESH = '#cfe4f8', BURNT = '#f7bd7c', METAL = '#d5dce6', METAL2 = '#b9c4d2', DARK = '#33435c', PANEL = '#f4f7fb', WATER = '#dcebf5';
const FONT = '"IBM Plex Sans Hebrew", system-ui, "Segoe UI", Arial, sans-serif';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
const ltr = (t) => `\u2066${t}\u2069`;
const HZ = 1.3;                                                  // קצב הרעידה המואט בתצוגת החיישן

/* ---------------- המצבים ---------------- */
// engine: תצוגת הצילינדר. adv/on = הקדמת הצתה ואוקטן. freeze = לעצור בזווית הזאת
export const SCENES = {
  parts: { engine: 1, adv: 18, on: 95, pose: -62, cap: 'צילינדר אחד בחתך, ותא הבעירה מלמעלה' },
  normal: { engine: 1, adv: 18, on: 95, pose: 9, cap: 'בעירה תקינה: הלחץ עולה בצורה חלקה' },
  ask: { engine: 1, adv: 28, on: 95, freeze: 6, pose: 6, cap: 'מה יקרה אם גז הקצה יידלק לבד?' },
  knock: { engine: 1, adv: 28, on: 95, pose: 11.4, cap: 'נקישה: גז הקצה נדלק לפני הלהבה' },
  why: { engine: 1, adv: 28, on: 95, pose: 11.4, cap: 'מה גורם לנקישה' },
  path: { engine: 1, adv: 28, on: 95, pose: 11.4, cap: 'הרעידה עוברת בגוש המנוע אל החיישן' },
  sensor: { cap: 'חיישן הנקישות מבפנים', pose: .19 },
  volt: { cap: 'לחיצה על הפיאזו נותנת מתח חילופין', pose: .19 },
  filter: { cap: 'המחשב מחפש רק את הנקישה', pose: 11.2 },
  ecu: { cap: 'המחשב מאחר את ההצתה, רק בצילינדר שנוקש', pose: 9 },
  fault: { cap: 'חיישן תקול או הידוק לא נכון', pose: 2 },
  try: { engine: 1, adv: 18, on: 95, pose: 9, cap: 'נסו בעצמכם: איפה הגבול?' },
};
export const ORDER = Object.keys(SCENES);
const START = -72;
const cache = new Map();
export const cycle = (adv, on) => { const k = adv + '/' + on; if (!cache.has(k)) cache.set(k, simulate(adv, on)); return cache.get(k); };
const NORMAL = cycle(18, 95);

export class Knock {
  constructor(still = false) { this.still = still; this.playing = false; this.t = 0; this.a = START; this.adv = 18; this.on = 95; this.seen = -200; this.loops = 0; this.best = null; this.mode = 'parts'; this.command('parts'); }
  get c() { return cycle(this.adv, this.on); }
  command(m) {
    const q = SCENES[m]; if (!q) return;
    this.mode = m; this.t = 0; this.loops = 0; this.trail = [];
    if (q.engine) { this.adv = q.adv; this.on = q.on; this.a = START; }
    this.playing = !this.still && m !== 'parts';
    if (this.still || m === 'parts') { if (q.engine) this.a = q.pose; else this.t = q.pose; }
  }
  // המחוון והדלק: עוברים למצב "נסו בעצמכם"
  set({ adv, on }) {
    if (this.mode !== 'try') { const p = this.playing; this.command('try'); this.playing = p || !this.still; }
    if (adv !== undefined) this.adv = clamp(Math.round(adv), 8, 36);
    if (on !== undefined) this.on = on;
    this.a = this.still ? this.c.knock ? this.c.knockAt + 2 : 9 : START; this.loops = 0;
    if (this.still) this.playing = false;
  }
  play(on) { if (on && this.mode === 'parts') { const st = this.still; this.still = false; this.command('normal'); this.still = st; } if (on && this.mode === 'ask' && this.a >= SCENES.ask.freeze) this.command('knock'), this.playing = true; else this.playing = on; }
  // מעלות לשנייה: מהר ביניקה ובפליטה, לאט בבעירה, ולאט מאוד בזמן הנקישה
  rate() {
    const a = this.a, c = this.c;
    if (c.knock && a > c.knockAt - 1 && a < c.knockAt + 15) return 4.6;
    if (a > -45 && a < 58) return 17;
    return lerp(17, 330, ease(a <= -45 ? (-45 - a) / 95 : (a - 58) / 85));
  }
  update(dt) {
    if (!this.playing) return;
    this.t += dt;
    if (!SCENES[this.mode].engine) return;
    this.a += this.rate() * dt;
    const fr = SCENES[this.mode].freeze;
    if (fr !== undefined && this.a >= fr) { this.a = fr; this.playing = false; }
    if (this.a >= 360) { this.a -= 720; this.loops++; }
  }
  // הרעידה של הנקישה עכשיו, בין 1 ל־־1
  get shake() { return SCENES[this.mode].engine ? ring(this.c, this.a) * Math.min(1, this.c.amp / 10) : 0; }
}

/* ---------------- עזרים ---------------- */
const font = (x, px, w = 400) => { x.font = `${w} ${px}px ${FONT}`; };
function text(x, s, px, py, size, { w = 400, fill = INK, align = 'center', dir = 'rtl', max } = {}) {
  x.direction = dir; x.textAlign = align; x.textBaseline = 'alphabetic'; x.fillStyle = fill; font(x, size, w);
  if (max) while (size > 8 && x.measureText(s).width > max) font(x, (size -= 0.5), w);
  x.fillText(s, px, py);
}
function lines(x, s, px, py, size, max, o = {}) {              // טקסט בכמה שורות, ממורכז סביב py
  font(x, size, o.w ?? 400); const L = [''];
  for (const w of s.split(' ')) { const t = (L.at(-1) + ' ' + w).trim(); if (x.measureText(t).width > max && L.at(-1)) L.push(w); else L[L.length - 1] = t; }
  L.forEach((l, i) => text(x, l, px, py + (i - (L.length - 1) / 2) * size * 1.28 + size * .35, size, o));
}
const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
function box(x, a, b, w, h, r, fill, stroke, lw = 1.2) { rr(x, a, b, w, h, r); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw; x.stroke(); } }
const line = (x, pts, col, lw = 1.5, dash) => { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.strokeStyle = col; x.lineWidth = lw; if (dash) x.setLineDash(dash); x.stroke(); if (dash) x.setLineDash([]); };
const disc = (x, a, b, r, fill, stroke, lw = 1.2) => { x.beginPath(); x.arc(a, b, Math.max(0, r), 0, 7); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw; x.stroke(); } };
function star(x, a, b, r, col) { x.beginPath(); for (let i = 0; i < 16; i++) { const q = i % 2 ? r * .42 : r, w = i * Math.PI / 8; x.lineTo(a + q * Math.cos(w), b + q * Math.sin(w)); } x.closePath(); x.fillStyle = col; x.fill(); }
function arrow(x, a, b, c, d, col, lw = 2.5) { const w = Math.atan2(d - b, c - a), h = lw * 3.4; line(x, [[a, b], [c - h * .7 * Math.cos(w), d - h * .7 * Math.sin(w)]], col, lw); x.beginPath(); x.moveTo(c, d); x.lineTo(c - h * Math.cos(w - .5), d - h * Math.sin(w - .5)); x.lineTo(c - h * Math.cos(w + .5), d - h * Math.sin(w + .5)); x.closePath(); x.fillStyle = col; x.fill(); }
const badge = (x, n, a, b, r) => { disc(x, a, b, r, INK, '#fff', 1.5); text(x, String(n), a, b + r * .42, r * 1.25, { w: 700, fill: '#fff', dir: 'ltr' }); };
function head(x, W, s, px) { box(x, 8, 6, W - 16, px * 2, 8, INK); text(x, SCENES[s.mode].cap, W / 2, 6 + px * 1.36, px, { w: 700, fill: '#fff', max: W - 32 }); return 6 + px * 2 + 6; }

/* ---------------- מצב הבעירה לציור ---------------- */
function flame(s) {
  const a = s.a, c = s.c, x = a > -c.adv && a < 180 ? burned(c, a) : a >= 180 ? 1 : 0;
  const k = c.knock && a >= c.knockAt && a < 180;
  const pre = c.knock ? burned(c, Math.min(a, c.knockAt)) : x;
  // הרדיוס סכמטי: בנקישה גז הקצה מצויר רחב מהאמיתי, כדי שיראו אותו
  const r = a < -c.adv ? 0 : Math.max(.07 * ease((a + c.adv) / 3), c.knock ? .72 * (pre / burned(c, c.knockAt)) ** .62 : pre ** .62);
  return { x, r: x > .985 && !c.knock || a >= 180 ? 1 : r, k, spot: k ? ease((a - c.knockAt) / 2.2) : 0, spark: a >= -c.adv - .5 && a < -c.adv + 5, hot: x > 0 && x < 1 };
}
const gasColor = (s) => (s.a < -180 ? FRESH : s.a > 150 ? '#f3d3a9' : FRESH);

/* ---------------- הצילינדר בחתך ---------------- */
function engine(x, b, s, o = {}) {
  const B = Math.min(b.w * .37, b.h / 3.82), cx = b.x + b.w * (o.cx ?? .53), sh = s.shake * B * .028;
  const deck = b.y + B * .84, f = flame(s), top = deck + travel(s.a) * B * .95, crank = deck + B * 2.2, R = B * .475, half = B / 2;
  x.save(); x.translate(cx + sh, 0);
  const lw = Math.max(1, B * .017);
  // גוש המנוע
  box(x, -B * .8, deck, B * 1.6, B * 1.5, [2, 2, 0, 0], METAL, DARK, lw);
  box(x, -B * .7, deck + B * .1, B * .13, B * 1.12, B * .05, WATER, '#9fb6c9', lw * .7);
  box(x, B * .57, deck + B * .1, B * .13, B * 1.12, B * .05, WATER, '#9fb6c9', lw * .7);
  // בית הארכובה
  x.beginPath(); x.moveTo(-B * .8, deck + B * 1.5); x.lineTo(-B * .92, deck + B * 1.68); x.lineTo(-B * .92, deck + B * 2.72); x.quadraticCurveTo(-B * .92, deck + B * 2.94, -B * .7, deck + B * 2.94); x.lineTo(B * .7, deck + B * 2.94); x.quadraticCurveTo(B * .92, deck + B * 2.94, B * .92, deck + B * 2.72); x.lineTo(B * .92, deck + B * 1.68); x.lineTo(B * .8, deck + B * 1.5); x.closePath();
  x.fillStyle = METAL; x.fill(); x.strokeStyle = DARK; x.lineWidth = lw; x.stroke();
  x.beginPath(); x.moveTo(-half, deck); x.lineTo(-half, deck + B * 1.5); x.lineTo(-B * .82, deck + B * 1.74); x.lineTo(-B * .82, deck + B * 2.68); x.quadraticCurveTo(-B * .82, deck + B * 2.84, -B * .66, deck + B * 2.84); x.lineTo(B * .66, deck + B * 2.84); x.quadraticCurveTo(B * .82, deck + B * 2.84, B * .82, deck + B * 2.68); x.lineTo(B * .82, deck + B * 1.74); x.lineTo(half, deck + B * 1.5); x.lineTo(half, deck); x.closePath();
  x.fillStyle = '#fff'; x.fill(); x.strokeStyle = DARK; x.stroke();
  // הראש
  box(x, -B * .82, deck - B * .52, B * 1.64, B * .52, [B * .08, B * .08, 0, 0], METAL2, DARK, lw);
  const port = (d) => { x.beginPath(); x.moveTo(d * B * .17, deck - B * .16); x.quadraticCurveTo(d * B * .32, deck - B * .37, d * B * .82, deck - B * .4); x.lineTo(d * B * .82, deck - B * .2); x.quadraticCurveTo(d * B * .52, deck - B * .2, d * B * .43, deck - B * .06); x.closePath(); x.fillStyle = d < 0 ? '#e4f0fb' : '#f8e5cd'; x.fill(); x.strokeStyle = DARK; x.lineWidth = lw * .7; x.stroke(); };
  port(-1); port(1);
  // הגז בתא: טרי, שרוף, וגז הקצה
  const gas = () => { x.beginPath(); x.moveTo(-half, deck); x.lineTo(-B * .08, deck - B * .19); x.lineTo(B * .08, deck - B * .19); x.lineTo(half, deck); x.lineTo(half, top); x.lineTo(-half, top); x.closePath(); };
  gas(); x.fillStyle = gasColor(s); x.fill();
  x.save(); gas(); x.clip();
  if (f.r > 0 && s.a < 180) {
    if (f.r >= .4 && f.r < 1) { x.fillStyle = o.end ? '#f7e08a' : '#e8e7b8'; x.fillRect(-half, deck - B * .3, B, B * 2); }
    if (f.r >= 1) { x.fillStyle = BURNT; x.fillRect(-half, deck - B * .3, B, B * 2); }
    disc(x, 0, deck - B * .16, f.r * B * .56, BURNT, ORANGE, lw * 1.6);
    if (f.k) { x.globalAlpha = 1; disc(x, half, deck + B * .02, f.spot * B * .95, '#ee7f5b', RED, lw * 1.6); x.globalAlpha = 1 - ease((s.a - s.c.knockAt - 3) / 9); x.fillStyle = '#ee7f5b'; if (f.spot >= 1) x.fillRect(-half, deck - B * .3, B, B * 2); x.globalAlpha = 1; if (f.spot >= 1) { x.globalAlpha = ease((s.a - s.c.knockAt - 3) / 9); x.fillStyle = BURNT; x.fillRect(-half, deck - B * .3, B, B * 2); x.globalAlpha = 1; } }
  }
  x.restore(); gas(); x.strokeStyle = DARK; x.lineWidth = lw; x.stroke();
  // שסתומים: יניקה משמאל, פליטה מימין
  const lift = (open, close) => (s.a > open && s.a < close ? Math.sin(Math.PI * (s.a - open) / (close - open)) : 0);
  const li = Math.max(lift(-370, -132), lift(350, 588)), le = lift(132, 368) || lift(-588, -352);
  for (const [d, l] of [[-1, li], [1, le]]) { x.save(); x.translate(d * B * .3, deck - B * .105); x.rotate(d * .36); x.translate(0, l * B * .13); line(x, [[0, 0], [0, -B * .62]], DARK, lw * 2.4); x.beginPath(); x.moveTo(-B * .15, 0); x.lineTo(B * .15, 0); x.lineTo(B * .03, -B * .07); x.lineTo(-B * .03, -B * .07); x.closePath(); x.fillStyle = DARK; x.fill(); x.restore(); }
  // מצת
  box(x, -B * .055, deck - B * .82, B * .11, B * .32, B * .03, '#fff', DARK, lw); box(x, -B * .085, deck - B * .52, B * .17, B * .1, 2, '#8d9bb0', DARK, lw); box(x, -B * .05, deck - B * .42, B * .1, B * .24, 1, '#8d9bb0', DARK, lw);
  line(x, [[0, deck - B * .18], [0, deck - B * .145]], DARK, lw * 1.6);
  if (f.spark) star(x, 0, deck - B * .12, B * .15, '#ffd84a');
  // טלטל וגל ארכובה
  const th = s.a * Math.PI / 180, pin = top + B * .34, px = R * Math.sin(th), py = crank - R * Math.cos(th);
  x.save(); x.translate(0, crank); x.rotate(th); x.beginPath(); x.moveTo(-B * .13, -R); x.lineTo(B * .13, -R); x.lineTo(B * .2, B * .1); x.arc(0, B * .06, B * .5, .15, Math.PI - .15); x.lineTo(-B * .2, B * .1); x.closePath(); x.fillStyle = METAL2; x.fill(); x.strokeStyle = DARK; x.lineWidth = lw; x.stroke(); x.restore();
  disc(x, 0, crank, B * .13, '#fff', DARK, lw);
  const w = Math.atan2(py - pin, px); x.save(); x.translate(0, pin); x.rotate(w - Math.PI / 2); const len = Math.hypot(px, py - pin); x.beginPath(); x.moveTo(-B * .065, 0); x.lineTo(-B * .09, len); x.lineTo(B * .09, len); x.lineTo(B * .065, 0); x.closePath(); x.fillStyle = '#eef2f7'; x.fill(); x.strokeStyle = DARK; x.stroke(); disc(x, 0, len, B * .15, '#eef2f7', DARK, lw); disc(x, 0, len, B * .07, METAL2, DARK, lw); x.restore();
  // בוכנה
  box(x, -half + lw, top, B - 2 * lw, B * .56, [B * .03, B * .03, B * .06, B * .06], '#aebaca', DARK, lw);
  for (const q of [.07, .14, .21]) line(x, [[-half + lw, top + B * q], [half - lw, top + B * q]], DARK, lw * 1.4);
  disc(x, 0, pin, B * .085, '#fff', DARK, lw);
  // חיישן הנקישות על דופן הגוש
  const sy = deck + B * .66, sx = -B * .8, on = o.sensor;
  if (on && Math.abs(s.shake) > .02) for (let i = 0; i < 3; i++) { const u = ((s.a * .27 + i / 3) % 1 + 1) % 1; x.globalAlpha = Math.min(1, .3 + Math.abs(s.shake)) * (1 - u * .4); x.beginPath(); x.arc(-half + B * .62, sy - B * .1, B * .62 + u * B * .3, Math.PI * .86, Math.PI * 1.14); x.strokeStyle = RED; x.lineWidth = lw * 2.4; x.stroke(); x.globalAlpha = 1; }
  box(x, sx - B * .05, sy - B * .1, B * .05, B * .2, 0, METAL2, DARK, lw);
  box(x, sx - B * .2, sy - B * .13, B * .15, B * .26, B * .03, on ? PURPLE : '#3b4a63', DARK, lw);
  box(x, sx - B * .27, sy - B * .05, B * .07, B * .1, 1, '#8d9bb0', DARK, lw);
  x.beginPath(); x.moveTo(sx - B * .125, sy + B * .13); x.quadraticCurveTo(sx - B * .13, sy + B * .5, sx - B * .02 - B * .3, sy + B * .56); x.strokeStyle = on ? PURPLE : '#3b4a63'; x.lineWidth = lw * 2.4; x.stroke();
  if (on) { x.globalAlpha = .45 + .4 * Math.abs(s.shake); disc(x, sx - B * .13, sy, B * .27, null, PURPLE, lw * 2); x.globalAlpha = 1; }
  x.restore();
  return { B, cx, deck, crank, top, rod: [cx + px * .55, pin + (py - pin) * .55], sensor: [cx + sx - B * .12, sy] };
}

/* ---------------- תא הבעירה מלמעלה ---------------- */
function chamber(x, cx, cy, R, s, o = {}) {
  const f = flame(s), lw = Math.max(1, R * .018), sh = s.shake;
  disc(x, cx, cy, R * 1.1, METAL, DARK, lw);
  x.save(); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.clip();
  x.fillStyle = gasColor(s); x.fillRect(cx - R, cy - R, 2 * R, 2 * R);
  if (s.a > -s.c.adv && s.a < 150) {
    if (f.r > .4 && f.r < 1) { x.fillStyle = o.end ? '#f7e08a' : '#e8e7b8'; x.fillRect(cx - R, cy - R, 2 * R, 2 * R); }
    if (f.r >= 1) { x.fillStyle = BURNT; x.fillRect(cx - R, cy - R, 2 * R, 2 * R); }
    else disc(x, cx, cy, R * f.r, BURNT, ORANGE, lw * 2.2);
    if (f.k) {
      // מוקדי ההתלקחות העצמית, בצד שסתומי הפליטה החם
      x.save(); x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.moveTo(cx + R * f.r, cy); x.arc(cx, cy, R * f.r, 0, Math.PI * 2); x.clip('evenodd');
      for (const w of [-.35, .3]) disc(x, cx + R * .95 * Math.cos(w), cy + R * .95 * Math.sin(w), f.spot * R * 1.9, '#ee6a4a', null);
      x.restore();
      const fade = 1 - ease((s.a - s.c.knockAt - 2) / 10);
      if (fade < 1) { x.globalAlpha = 1 - fade; x.fillStyle = BURNT; x.fillRect(cx - R, cy - R, 2 * R, 2 * R); x.globalAlpha = 1; }
      // הלחץ מתנדנד מצד לצד: צד אחד גבוה והצד השני נמוך (אופן התנודה הראשון)
      const g = x.createLinearGradient(cx - R, 0, cx + R, 0), a = Math.min(.5, Math.abs(sh) * .55), hi = `rgba(194,47,47,${a})`, lo = `rgba(31,95,196,${a * .7})`;
      g.addColorStop(0, sh > 0 ? lo : hi); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, sh > 0 ? hi : lo);
      x.fillStyle = g; x.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    }
  }
  for (const [dx, dy, r] of [[-.45, -.4, .33], [-.45, .4, .33], [.47, -.38, .29], [.47, .38, .29]]) { x.setLineDash([3, 3]); disc(x, cx + dx * R, cy + dy * R, r * R, null, 'rgba(51,67,92,.45)', lw); x.setLineDash([]); }
  x.restore();
  disc(x, cx, cy, R, null, DARK, lw * 1.4);
  if (f.k && Math.abs(sh) > .06) { const d = sh > 0 ? 1 : -1, l = R * .55 * Math.min(1, .35 + Math.abs(sh)); arrow(x, cx - d * l, cy, cx + d * l, cy, RED, Math.max(2, R * .045)); }
  else { disc(x, cx, cy, R * .07, '#fff', DARK, lw); if (f.spark) star(x, cx, cy, R * .2, '#ffd84a'); }
}

/* ---------------- גרף הלחץ ---------------- */
function graph(x, b, s, { base = false, ghost = false, sensor = false } = {}) {
  const c = s.c, L = b.x + 30, R = b.x + b.w - 10, A = -60, Z = 60, fs = clamp(b.w * .034, 11, 15);
  const h1 = sensor ? b.h * .56 : b.h, T = b.y + fs * 1.7, F = b.y + h1 - (sensor ? 8 : fs * 1.7), X = (a) => lerp(L, R, (a - A) / (Z - A)), Y = (p) => lerp(F, T, p / 95);
  box(x, b.x, b.y, b.w, b.h, 8, PANEL);
  text(x, 'לחץ בצילינדר (בר)', b.x + b.w - 10, b.y + fs * 1.25, fs, { w: 600, align: 'right', fill: MUTED });
  for (const p of sensor ? [0, 80] : [0, 40, 80]) { line(x, [[L, Y(p)], [R, Y(p)]], LINE, 1); text(x, String(p), L - 5, Y(p) + 4, fs * .9, { align: 'right', dir: 'ltr', fill: MUTED }); }
  line(x, [[X(0), T], [X(0), F]], '#8fa0b7', 1, [2, 3]); line(x, [[X(-c.adv), T + 2], [X(-c.adv), F]], GREEN, 1.5, [5, 3]);
  text(x, 'ניצוץ', X(-c.adv) - 4, T + fs * .95, fs, { align: 'right', fill: GREEN, w: 600 });
  if (!sensor) { text(x, 'נמ״ע', X(0), F + fs * 1.25, fs, { fill: MUTED }); text(x, 'סיבוב גל הארכובה', R, F + fs * 1.25, fs, { align: 'right', fill: MUTED, max: (R - L) * .42 }); text(x, ltr(`${c.adv}°`), Math.min(X(-c.adv), X(0) - 34), F + fs * 1.25, fs, { fill: GREEN, w: 600, dir: 'ltr' }); }
  const plot = (cy, to, col, lw, dash) => { x.beginPath(); for (let a = A; a <= to; a += .25) { const q = [X(a), Y(pressure(cy, a))]; a === A ? x.moveTo(...q) : x.lineTo(...q); } x.strokeStyle = col; x.lineWidth = lw; x.lineJoin = 'round'; if (dash) x.setLineDash(dash); x.stroke(); x.setLineDash([]); };
  if (ghost && c.knock) { plot(NORMAL, Z, '#8db2e6', 1.6, [5, 4]); }
  const upto = clamp(s.a, A, Z);
  const done = s.a >= Z || s.a < A && s.loops > 0;
  if (done) plot(c, Z, c.knock ? '#dc9a9a' : '#8db2e6', 1.8); else plot(c, upto, c.knock && s.a > c.knockAt ? RED : BLUE, 2.4);
  if (!done && s.a >= A) disc(x, X(s.a), Y(pressure(c, s.a)), 4.5, c.knock && s.a > c.knockAt ? RED : BLUE, '#fff', 1.5);
  if (ghost && c.knock && (s.a > c.knockAt + 2 || done)) { text(x, 'נקישה', X(c.knockAt) + 14, T + fs * .95, fs, { align: 'left', w: 700, fill: RED }); text(x, 'תקין', X(36), Y(40), fs, { align: 'left', w: 600, fill: '#3f74c0' }); }
  if (sensor) {
    const y0 = b.y + h1 + 4, h2 = b.h - h1 - 8, m = y0 + h2 * .56, amp = h2 * .36;
    line(x, [[b.x + 8, y0], [b.x + b.w - 8, y0]], LINE, 1); text(x, 'המתח שיוצא מהחיישן', b.x + b.w - 10, y0 + fs * 1.2, fs, { w: 600, align: 'right', fill: PURPLE });
    line(x, [[L, m], [R, m]], LINE, 1); text(x, '0', L - 5, m + 4, fs * .9, { align: 'right', dir: 'ltr', fill: MUTED });
    const v = (a) => (a > c.knockAt + .6 ? ring(c, a - .6) : 0) + .05 * Math.sin(a * 2.3) * Math.sin(a * .71);
    x.beginPath(); for (let a = A; a <= (done ? Z : Math.max(A, s.a)); a += .25) { const q = [X(a), m - amp * v(a)]; a === A ? x.moveTo(...q) : x.lineTo(...q); } x.strokeStyle = PURPLE; x.lineWidth = 2; x.stroke();
  }
}

/* ---------------- כרטיסים ---------------- */
function cards(x, b, list, fs) {
  const g = 6, cols = 2, w = (b.w - g) / cols, h = (b.h - g * (Math.ceil(list.length / cols) - 1)) / Math.ceil(list.length / cols);
  list.forEach((q, i) => { const a = b.x + b.w - w - (i % cols) * (w + g), y = b.y + Math.floor(i / cols) * (h + g); box(x, a, y, w, h, 8, q.bg ?? PANEL, q.on ? q.col : null, 2); const r = Math.min(h * .26, 20); q.icon(x, a + w - r - 10, y + h / 2, r, q.col); lines(x, q.t, a + (w - 2 * r - 18) / 2 + 4, y + h / 2, fs, w - 2 * r - 26, { w: 600 }); });
}
const IC = {
  spark: (x, a, b, r, c) => star(x, a, b, r, c),
  drop: (x, a, b, r, c) => { x.beginPath(); x.moveTo(a, b - r); x.quadraticCurveTo(a + r * 1.1, b + r * .2, a, b + r); x.quadraticCurveTo(a - r * 1.1, b + r * .2, a, b - r); x.fillStyle = c; x.fill(); },
  heat: (x, a, b, r, c) => { box(x, a - r * .22, b - r, r * .44, r * 1.4, r * .22, '#fff', c, 2); disc(x, a, b + r * .55, r * .42, c); x.fillStyle = c; x.fillRect(a - r * .1, b - r * .5, r * .2, r); },
  gauge: (x, a, b, r, c) => { disc(x, a, b, r, '#fff', c, 2.5); arrow(x, a - r * .3, b + r * .35, a + r * .55, b - r * .55, c, 2); },
  down: (x, a, b, r, c) => arrow(x, a, b - r, a, b + r, c, r * .28), up: (x, a, b, r, c) => arrow(x, a, b + r, a, b - r, c, r * .28),
  no: (x, a, b, r, c) => { disc(x, a, b, r * .8, null, '#8d9bb0', r * .4); line(x, [[a - r, b + r], [a + r, b - r]], c, 3); },
  ok: (x, a, b, r, c) => { x.lineJoin = 'round'; line(x, [[a - r * .8, b], [a - r * .2, b + r * .7], [a + r * .9, b - r * .7]], c, r * .3); },
};

/* ---------------- החיישן מבפנים ---------------- */
function sensorCut(x, b, s, { labels = false, charge = false, torque = false } = {}) {
  const u = Math.min(b.w * .235, b.h / 3.55), cx = b.x + b.w * .5, base = b.y + b.h - u * .95;
  const w = s.t * HZ * Math.PI * 2, d = torque ? 0 : Math.sin(w) * u * .07, c = torque ? 0 : Math.sin(w), lw = Math.max(1.1, u * .018);
  const H = (r0, r1, y, h, fill, st = DARK) => { for (const q of [-1, 1]) box(x, q < 0 ? cx - r1 * u : cx + r0 * u, y, (r1 - r0) * u, h, 2, fill, st, lw); };
  x.save(); x.beginPath(); x.rect(b.x, b.y, b.w, b.h); x.clip(); x.translate(0, d);
  // גוש המנוע
  x.fillStyle = METAL; x.fillRect(b.x - 5, base, b.w + 10, u * 1.4); line(x, [[b.x, base], [b.x + b.w, base]], DARK, lw * 1.4);
  text(x, 'גוש המנוע', b.x + b.w * .84, base + u * .42, clamp(u * .22, 11, 17), { w: 600, fill: DARK });
  // בית החיישן והמחבר
  const y0 = base - u * .16, piezo = u * .34 * (1 - .26 * c), py = y0 - u * .1 - piezo, my = py - u * .1 - u * .5;
  box(x, cx - u * 1.32, base - u * 1.62, u * 2.64, u * 1.52, u * .12, '#46566f', DARK, lw); box(x, cx - u * 1.2, base - u * 1.52, u * 2.4, u * 1.4, u * .08, '#e9eef5', DARK, lw);
  box(x, cx - u * 1.88, base - u * 1.12, u * .56, u * .46, u * .06, '#46566f', DARK, lw);
  x.beginPath(); x.moveTo(cx - u * 1.88, base - u * .89); x.quadraticCurveTo(cx - u * 2.4, base - u * .89, cx - u * 2.9, base - u * 1.3); x.strokeStyle = PURPLE; x.lineWidth = lw * 3; x.stroke();
  // שרוול עם אוגן, מגע, פיאזו, מגע, משקולת, קפיץ
  H(.3, 1.02, y0, u * .16, '#c9a45c'); box(x, cx - u * .42, base - u * 1.66, u * .84, u * 1.66, 0, '#c9a45c', DARK, lw);
  H(.46, 1, y0 - u * .1, u * .1, '#e08a3c'); H(.46, 1, py, piezo, c > 0 ? `rgb(${lerp(217, 190, c)},${lerp(198, 140, c)},${lerp(240, 232, c)})` : '#d9c6f0', PURPLE); H(.46, 1, py - u * .1, u * .1, '#e08a3c');
  H(.46, 1.08, my, u * .5, '#7f8da3');
  for (const q of [-1, 1]) line(x, [[cx + q * u * .46, my - u * .14], [cx + q * u * .74, my - u * .03], [cx + q * u * 1.02, my - u * .1]], DARK, lw * 2.4);
  // חוט מהמגעים למחבר
  line(x, [[cx - u, py - u * .05], [cx - u * 1.12, py - u * .05], [cx - u * 1.12, base - u * .96], [cx - u * 1.6, base - u * .96]], '#e08a3c', lw * 1.6); line(x, [[cx - u, y0 - u * .05], [cx - u * 1.08, y0 - u * .05], [cx - u * 1.08, base - u * .8], [cx - u * 1.6, base - u * .8]], '#e08a3c', lw * 1.6);
  // בורג
  box(x, cx - u * .22, base - u * 1.75, u * .44, u * 2.55, 0, '#aeb9c8', DARK, lw); for (let i = 0; i < 7; i++) line(x, [[cx - u * .22, base + u * (.08 + i * .1)], [cx + u * .22, base + u * (.03 + i * .1)]], DARK, lw * .7);
  box(x, cx - u * .5, base - u * 2.02, u, u * .3, u * .04, '#8f9db1', DARK, lw);
  if (!torque && Math.abs(c) > .12) for (const q of labels ? [-1] : [-1, 1]) { const l = u * .3 * Math.abs(c), ax = cx + q * u * .86, m0 = my + u * .25; if (c > 0) arrow(x, ax, m0 - l * .5, ax, m0 + l * .6, RED, u * .05); }
  if (charge && Math.abs(c) > .1) { x.globalAlpha = Math.min(1, Math.abs(c) * 1.3); for (const q of [-1, 1]) for (const r of [.6, .8]) { const z = u * .2; text(x, c > 0 ? '+' : '−', cx + q * r * u, py + z * .72, z * 1.1, { w: 700, fill: c > 0 ? RED : BLUE, dir: 'ltr' }); text(x, c > 0 ? '−' : '+', cx + q * r * u, py + piezo - z * .06, z * 1.1, { w: 700, fill: c > 0 ? BLUE : RED, dir: 'ltr' }); } x.globalAlpha = 1; }
  x.restore();
  if (torque) { const a0 = -Math.PI * .9 + .25 * Math.sin(s.t * 1.8), r = u * .8; x.save(); x.translate(cx, base - u * 2.05); x.scale(1, .32); x.beginPath(); x.arc(0, 0, r, a0, a0 + 4.2); x.restore(); x.strokeStyle = BLUE; x.lineWidth = u * .07; x.stroke(); const e = a0 + 4.2, ex = cx + r * Math.cos(e), ey = base - u * 2.05 + r * .32 * Math.sin(e); arrow(x, ex + 1, ey - 1, ex - u * .02 - Math.sin(e) * u * .22, ey + Math.cos(e) * u * .08, BLUE, u * .07); }
  if (labels) {
    const r = clamp(u * .17, 9, 14), P = [[cx, base - u * 1.87], [cx + u * .74, my + u * .25], [cx - u * .74, py + piezo / 2], [cx + u * .74, y0 - u * .05]];
    P.forEach((q, i) => badge(x, i + 1, q[0], q[1] + d, r));
    text(x, 'למחשב', b.x + 4, base - u * 1.5, clamp(b.w * .036, 12, 17), { w: 700, align: 'left', fill: PURPLE });
  }
}
function scroll(x, b, s, fs) {                                   // המתח לאורך הזמן, לפי אותה רעידה
  box(x, b.x, b.y, b.w, b.h, 8, PANEL); const m = b.y + b.h * .57, amp = b.h * .29, L = b.x + 28, R = b.x + b.w - 10, now = lerp(L, R, .86), k = (R - L) / 3.4;
  text(x, 'המתח שיוצא מהחיישן', b.x + b.w - 10, b.y + fs * 1.3, fs, { w: 600, align: 'right', fill: PURPLE });
  line(x, [[L, m], [R, m]], '#8fa0b7', 1); text(x, '+', L - 12, m - amp * .72, fs * 1.3, { w: 700, fill: RED, dir: 'ltr' }); text(x, '0', L - 12, m + 5, fs, { fill: MUTED, dir: 'ltr' }); text(x, '−', L - 12, m + amp + 2, fs * 1.3, { w: 700, fill: BLUE, dir: 'ltr' });
  x.beginPath(); for (let i = L; i <= now; i += 2) { const q = m - amp * Math.sin((s.t - (now - i) / k) * HZ * Math.PI * 2); i === L ? x.moveTo(i, q) : x.lineTo(i, q); } x.strokeStyle = PURPLE; x.lineWidth = 2.6; x.stroke();
  disc(x, now, m - amp * Math.sin(s.t * HZ * Math.PI * 2), 5, PURPLE, '#fff', 1.5);
}

/* ---------------- הסינון במחשב ---------------- */
const FT = [5.2, 7.6];                                           // כמה שניות לצילינדר 1 (בלי נקישה) ולצילינדר 3 (עם נקישה)
const WIN = [8, 62], KA = 14;
const noise = (a, k) => .1 * Math.sin(a * 1.7 + k) * Math.sin(a * .43 + 1) + .07 * Math.sin(a * 2.9 + k * 2);
const bump = (a, c, w, p) => (a > c ? Math.exp(-(a - c) / w) * Math.sin((a - c) * p) : 0);
const heard = (a, kn, k) => noise(a, k) + .62 * bump(a, -58, 7, 1.1) + .42 * bump(a, 84, 7, .9) + (kn ? .95 * bump(a, KA, 12, 1.9) : 0);
function filter(x, b, s, fs) {
  const T = FT[0] + FT[1], t = s.t % T, kn = t >= FT[0], u = kn ? (t - FT[0]) / FT[1] : t / FT[0], A = -90, Z = 110, cur = lerp(A, Z, clamp(u / .8, 0, 1)), cyl = kn ? 3 : 1;
  const chip = fs * 2.1, cw = (b.w - 18) / 4;
  for (let i = 1; i <= 4; i++) { const on = i === cyl, a = b.x + (i - 1) * (cw + 6); box(x, a, b.y, cw, chip, 7, on ? BLUE : PANEL); text(x, `צילינדר ${i}`, a + cw / 2, b.y + chip * .67, fs, { w: 700, fill: on ? '#fff' : MUTED, max: cw - 6 }); }
  const y = b.y + chip + 6, h = (b.y + b.h - y - 12) / 3, L = b.x + 10, R = b.x + b.w - 10, X = (a) => lerp(L, R, (a - A) / (Z - A));
  const P = ['כל מה שהחיישן שומע', 'רק בחלון, ורק בתדר של הנקישה', 'האם זה עובר את הסף?'];
  P.forEach((q, i) => { box(x, b.x, y + i * (h + 6), b.w, h, 8, PANEL); });
  x.fillStyle = 'rgba(21,128,61,.13)'; for (const i of [0, 1]) x.fillRect(X(WIN[0]), y + i * (h + 6) + 2, X(WIN[1]) - X(WIN[0]), h - 4);
  P.forEach((q, i) => text(x, q, b.x + b.w - 10, y + i * (h + 6) + fs * 1.3, fs, { w: 700, align: 'right' }));
  const trace = (i, fn, col) => { const m = y + i * (h + 6) + h * .62, am = h * .33; line(x, [[L, m], [R, m]], LINE, 1); x.beginPath(); for (let a = A; a <= cur; a += .3) { const q = [X(a), m - am * fn(a)]; a === A ? x.moveTo(...q) : x.lineTo(...q); } x.strokeStyle = col; x.lineWidth = 1.8; x.stroke(); disc(x, X(cur), m - am * fn(cur), 3.6, col); };
  trace(0, (a) => heard(a, kn, cyl), '#5b6b85'); trace(1, (a) => (a > WIN[0] && a < WIN[1] ? (kn ? .95 * bump(a, KA, 12, 1.9) : 0) + .035 * Math.sin(a * 1.9) : 0), PURPLE);
  text(x, 'חלון ההקשבה', (X(WIN[0]) + X(WIN[1])) / 2, y + h - 5, fs * .92, { w: 600, fill: GREEN });
  if (cur > -56) text(x, 'שסתום נסגר', X(-46), y + h - 5, fs * .92, { fill: MUTED }); if (cur > 86) text(x, 'רעש אחר', X(90), y + h - 5, fs * .92, { fill: MUTED });
  const g = y + 2 * (h + 6), v = clamp((cur - WIN[0]) / 34, 0, 1), e = kn ? .92 * ease(v) : .16 * ease(v), bh = Math.min(22, h * .24), by = g + h * .5, thr = lerp(L, R, .55);
  box(x, L, by, R - L, bh, 5, '#e3e9f1'); if (e > .01) box(x, L, by, (R - L) * e, bh, 5, e > .55 ? RED : BLUE); line(x, [[thr, by - 6], [thr, by + bh + 6]], INK, 2, [4, 3]); text(x, 'סף', thr, by + bh + 6 + fs, fs, { w: 600 });
  if (u > .8 || cur >= WIN[1]) text(x, kn ? 'נקישה בצילינדר 3' : 'אין נקישה', kn ? L + 2 : R - 2, by + bh + 6 + fs, fs * 1.1, { w: 700, align: kn ? 'left' : 'right', fill: kn ? RED : GREEN });
}

/* ---------------- הבקרה ---------------- */
const LOOPS = controlLoop();
const CPS = 3.4;                                                 // מחזורי מנוע לשנייה, מואט
function ecu(x, b, s, fs) {
  const n = (s.t * CPS) % (LOOP.n - 1), i = Math.floor(n), cur = LOOPS[i], hit = cur.knock, y1 = b.y, h1 = b.h * .43;
  // הלולאה: חיישן, מחשב, מצת. החצים מימין לשמאל
  const bw = b.w * .25, bh = Math.min(h1 * .4, 56), ty = y1 + 4, xs = [b.x + b.w - bw, b.x + (b.w - bw) / 2, b.x], nm = ['חיישן נקישות', 'מחשב המנוע', 'מצת'], cl = [PURPLE, INK, GREEN];
  const act = hit || (i > 0 && LOOPS[i - 1].knock);
  xs.forEach((a, k) => { box(x, a, ty, bw, bh, 8, act ? cl[k] : '#fff', cl[k], 2); lines(x, nm[k], a + bw / 2, ty + bh / 2, fs, bw - 8, { w: 700, fill: act ? '#fff' : cl[k] }); });
  for (const k of [0, 1]) arrow(x, xs[k] - 4, ty + bh / 2, xs[k + 1] + bw + 4, ty + bh / 2, act ? RED : '#8d9bb0', 3);
  const r = Math.min(b.w / 11, (h1 - bh - fs * 1.8 - 16) / 2), cy = ty + bh + 14 + r;
  for (let k = 0; k < 4; k++) { const cx = b.x + b.w * (k + .5) / 4, kn = k === 2 && hit, sh = kn ? 2 * Math.sin(s.t * 14) : 0; disc(x, cx + sh, cy, r * 1.12, METAL, DARK, 1.4); disc(x, cx + sh, cy, r, kn ? '#ee7f5b' : BURNT, DARK, 1.2); disc(x, cx + sh, cy, r * .13, '#fff', DARK, 1); if (kn) text(x, 'נקישה', cx, cy + r * .1 + fs * .9 - r * .55, fs, { w: 700, fill: '#7a1414', max: r * 1.8 }); text(x, `צילינדר ${k + 1}`, cx, cy + r * 1.12 + fs * 1.15, fs, { w: k === 2 ? 700 : 400, fill: k === 2 ? ORANGE : MUTED }); }
  // הגרף: הקדמת ההצתה לאורך המחזורים
  const g = { x: b.x, y: y1 + h1 + 4, w: b.w, h: b.h - h1 - 4 }, L = g.x + 32, R = g.x + g.w - 10, T = g.y + fs * 1.9, F = g.y + g.h - fs * 1.8, X = (q) => lerp(L, R, q / (LOOP.n - 1)), Y = (v) => lerp(F, T, (v - 17) / 6);
  box(x, g.x, g.y, g.w, g.h, 8, PANEL); text(x, 'הקדמת ההצתה (מעלות)', g.x + g.w - 10, g.y + fs * 1.3, fs, { w: 700, align: 'right' });
  for (const v of [18, 20, 22]) { line(x, [[L, Y(v)], [R, Y(v)]], LINE, 1); text(x, String(v), L - 6, Y(v) + 4, fs * .92, { align: 'right', dir: 'ltr', fill: MUTED }); }
  line(x, [[L, Y(LOOP.limit)], [R, Y(LOOP.limit)]], RED, 1.4, [6, 4]); text(x, 'גבול הנקישה', R, Y(LOOP.limit) - 8, fs, { align: 'right', w: 600, fill: RED });
  text(x, 'זמן (מחזורי מנוע)', (L + R) / 2, F + fs * 1.4, fs, { fill: MUTED });
  x.beginPath(); for (let q = 0; q <= i; q++) { const v = Y(LOOPS[q].adv); q ? x.lineTo(X(q), v) : x.moveTo(X(q), v); x.lineTo(X(Math.min(n, q + 1)), v); } x.strokeStyle = ORANGE; x.lineWidth = 3; x.lineJoin = 'round'; x.stroke();
  let first = -1; for (let q = 0; q <= i; q++) if (LOOPS[q].knock) { star(x, X(q + .5), Y(LOOPS[q].adv), 8, RED); if (first < 0) first = q; }
  if (first >= 0 && i > first + 2) text(x, 'מאחר בבת אחת', X(first + 1) + 6, Y(18.35), fs, { align: 'left', w: 600, fill: ORANGE });
  if (first >= 0 && i > first + 12) text(x, 'ואז מקדים בצעדים קטנים', X(first + 1) + 6, Y(17.55), fs, { align: 'left', w: 600, fill: ORANGE });
}

/* ---------------- הציור הראשי ---------------- */
export function draw(x, W, H, s) {
  x.clearRect(0, 0, W, H); x.lineCap = 'butt'; x.lineJoin = 'miter';
  const wide = W >= 640, px = clamp(W * .036, 13, 19), fs = clamp(W * .034, 11.5, 15.5), y = head(x, W, s, px), m = s.mode, pad = 8, full = { x: pad, y, w: W - 2 * pad, h: H - y - pad };
  if (SCENES[m].engine) {
    const h1 = full.h * (m === 'parts' ? .66 : .58), end = m === 'ask' || m === 'knock' || m === 'why' || m === 'path' || m === 'try';
    const ew = wide ? Math.min(W * .46, h1 * 1.05) : W * .54, gap = wide ? (W - ew - h1 * .95) / 2.4 : 0;
    const e = engine(x, { x: pad + gap, y: y + 2, w: ew, h: h1 - 4 }, s, { end, sensor: m === 'path', cx: .58 });
    const R = Math.min((W - pad - gap - ew - pad) / 2.35, h1 * .33), cx = wide ? pad + gap + ew + gap * .5 + R * 1.15 : W - pad - R * 1.12, cy = y + h1 * .47;
    chamber(x, cx, cy, R, s, { end });
    if (m !== 'parts') {
      text(x, 'מבט מלמעלה', cx, cy - R * 1.1 - fs * .7, fs, { fill: MUTED });
      const f = flame(s), a = s.a, k = s.c;
      const st = f.k && a < k.knockAt + 24 ? ['נקישה!', RED] : a >= -k.adv - 1 && a < -k.adv + 6 ? ['ניצוץ', GREEN] : end && k.knock && f.r > .4 && f.r < 1 && !f.k ? ['גז הקצה נלחץ', '#8a6a00'] : f.hot && !f.k ? ['הלהבה מתקדמת', ORANGE] : a > 20 && a < 170 ? ['דוחף את הבוכנה', ORANGE] : a >= -180 && a < -k.adv ? ['דחיסה', BLUE] : a < -180 ? ['יניקה', BLUE] : ['פליטה', MUTED];
      text(x, st[0], cx, cy + R * 1.1 + fs * 1.5, fs * 1.12, { w: 700, fill: st[1], max: R * 2.6 });
    }
    const b = { x: pad, y: y + h1 + 2, w: full.w, h: full.h - h1 - 2 };
    if (m === 'parts') {
      const r = clamp(e.B * .13, 9, 13), at = [[e.cx, e.deck - e.B * .7], [e.cx - e.B * .62, e.deck - e.B * .32], [e.cx + e.B * .62, e.deck - e.B * .32], [e.cx, e.top + e.B * .42], e.rod, [e.cx + e.B * .3, e.crank + e.B * .3], [e.sensor[0] - e.B * .02, e.sensor[1] - e.B * .3], [cx, cy + R * .02]];
      const N = ['מצת', 'שסתום יניקה', 'שסתום פליטה', 'בוכנה', 'טלטל', 'גל ארכובה', 'חיישן נקישות', 'תא הבעירה מלמעלה'];
      at.forEach((q, i) => badge(x, i + 1, q[0], q[1], r));
      box(x, b.x, b.y, b.w, b.h, 8, PANEL); const rows = 4, rh = b.h / (rows + .3);
      N.forEach((t, i) => { const col = Math.floor(i / rows), xx = b.x + b.w - 12 - r - col * b.w / 2, yy = b.y + rh * (i % rows + .65); badge(x, i + 1, xx, yy, r); text(x, t, xx - r - 7, yy + fs * .38, fs * 1.08, { align: 'right', w: i === 6 ? 700 : 400, fill: i === 6 ? PURPLE : INK, max: b.w / 2 - 2 * r - 22 }); });
    } else if (m === 'why') cards(x, b, [{ t: 'הצתה מוקדמת מדי', icon: IC.spark, col: GREEN }, { t: 'דלק עם אוקטן נמוך מדי', icon: IC.drop, col: ORANGE }, { t: 'מנוע או אוויר חמים מדי', icon: IC.heat, col: RED }, { t: 'דחיסה או גידוש גבוהים', icon: IC.gauge, col: BLUE }].map((q, i) => ({ ...q, on: Math.floor(s.t / 2.6) % 4 === i })), fs * 1.06);
    else graph(x, b, s, { ghost: m === 'knock' || m === 'try' || m === 'ask', sensor: m === 'path' });
    return;
  }
  if (m === 'sensor') {
    const h1 = full.h * .6, b = { x: pad, y: y + h1 + 6, w: full.w, h: full.h - h1 - 6 }, r = clamp(fs * .85, 9, 13), rh = b.h / 4.2;
    sensorCut(x, { ...full, h: h1 }, s, { labels: true }); box(x, b.x, b.y, b.w, b.h, 8, PANEL);
    [['בורג', 'מצמיד את החיישן לגוש המנוע'], ['טבעת כבדה', 'לוחצת כשהמנוע רועד'], ['טבעת פיאזו', 'הופכת לחיצה למתח'], ['מגעים', 'מעבירים את המתח לחוטים']].forEach(([a, q], i) => { const yy = b.y + rh * (i + .6), xx = b.x + b.w - 12 - r; badge(x, i + 1, xx, yy, r); text(x, a, xx - r - 7, yy + fs * .38, fs * 1.08, { align: 'right', w: 700, fill: i === 2 ? PURPLE : INK }); text(x, q, b.x + b.w * .62, yy + fs * .38, fs * 1.04, { align: 'right', max: b.w * .6 }); });
  }
  else if (m === 'volt') { const h1 = full.h * .62; sensorCut(x, { ...full, h: h1 }, s, { charge: true }); scroll(x, { x: pad, y: y + h1 + 6, w: full.w, h: full.h - h1 - 6 }, s, fs); }
  else if (m === 'filter') filter(x, full, s, fs);
  else if (m === 'ecu') ecu(x, full, s, fs);
  else if (m === 'fault') { const h1 = full.h * .54; sensorCut(x, { ...full, h: h1 }, s, { torque: true }); cards(x, { x: pad, y: y + h1 + 6, w: full.w, h: full.h - h1 - 6 }, [{ t: 'מומנט הידוק לפי היצרן', icon: IC.ok, col: GREEN }, { t: 'בלי דסקית', icon: IC.no, col: RED }, { t: 'חיישן תקול: פחות הספק', icon: IC.down, col: RED }, { t: 'חיישן תקול: יותר דלק', icon: IC.up, col: ORANGE }], fs * 1.06); }
}
export { limit, FREQ };
