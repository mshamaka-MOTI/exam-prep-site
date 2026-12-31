// הבסיס המשותף לפרקים 2 עד 4 בסדרת הסוללות: זמן, סצנות, לחיצות וציור המסגרת. הסיפור של כל פרק ב־js/scenes.js שלו.
import { clamp, ease, rr, text, fade, NIGHT, INK, SOFT, E_COL } from './kit.js';
import { layout, hit, drawTable, pickCard } from './table.js';
import { SITES, FLIGHT } from './cell.js';
export const at = (t, a, d = 0.5) => ease((t - a) / d);
export const FULL = SITES + FLIGHT;
export class Story {
  constructor(def, still = false) { this.def = def; this.still = still; this.time = 0; this.mode = def.order[0]; this.t = 0; this.playing = false; this.free = false; this.fq = 0; this.dir = 1; this.pick = 0; this.spin = 0; this.x = def.init ? def.init() : {}; }
  cue(m = this.mode) { return this.def.cues[m] ?? { dur: 10, s: [0, 1.5, 3, 4.5, 6, 7.5, 9], c: [0] }; }
  len(m = this.mode) { return this.cue(m).dur + (this.def.hold[m] ?? 1.2); }
  sub(i, f) { const { s, dur } = this.cue(), a = s[i], b = s[i + 1] ?? dur; return a + (b - a) * f; }
  command(c) {
    if (c === 'discharge' || c === 'chargeup') { this.goFree(); this.dir = c === 'chargeup' ? -1 : 1; if (this.still) this.fq = this.dir > 0 ? FULL : 0; return; }
    if (this.def.act?.(this, c)) return;
    if (!this.def.order.includes(c)) return;
    this.mode = c; this.t = 0; this.free = false; this.pick = 0; this.playing = !this.still; if (this.def.init) this.x = this.def.init();
    if (this.still) this.t = this.cue(c).dur * (this.def.stillAt?.[c] ?? 1);
  }
  goFree() { if (!this.free) { this.fq = clamp(this.q(), 0, FULL); this.free = true; this.t = Math.max(this.t, this.cue().dur); } this.playing = !this.still; }
  get done() { return !this.free && this.t >= this.len(); }
  get state() { return `${this.mode}|${this.pick}|${this.free}|${this.dir}|${JSON.stringify(this.x)}`; }
  play(on) { if (on && this.done) return this.command(this.mode); this.playing = on; }
  tap(L, x, y) { const z = hit(L, x, y); if (z) { this.pick = this.pick === z ? 0 : z; return z; } this.pick = 0; this.def.tap?.(this, L, x, y); return 0; }
  update(dt) {
    this.time += dt; if (!this.playing) return;
    this.spin += dt * (this.free ? (this.dir > 0 ? (this.fq < FULL ? 5 : 0) : this.fq > 0 ? -5 : 0) : 5);
    if (this.free) { this.fq = clamp(this.fq + this.dir * dt * 2.4, 0, FULL); return; }
    this.t += dt; if (this.t >= this.len()) { this.t = this.len(); this.playing = false; }
  }
  q() { return this.free ? this.fq : this.def.q?.(this) ?? 0; }
}
export function frame(def, ctx, W, H, s) {
  const L = layout(W, H), b = L.stage; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
  ctx.save(); rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.fillStyle = NIGHT; ctx.fill(); ctx.clip();
  def.scenes[s.mode](ctx, b, s, L); if (s.pick) pickCard(ctx, b, s.pick); ctx.restore();
  const m = new Map(); def.lit[s.mode](s, (z, a = -1, k = 1) => m.set(z, Math.max(m.get(z) ?? 0, k * at(s.t, a, 0.4))), (z, k) => m.set(z, k)); drawTable(ctx, L, m, s.time, s.pick); return L;
}
// שורות של משוואות מתחת לתא: למעלה הצד השלילי, למטה החיובי
// rev: 0 פריקה, 1 טעינה. בטעינה כל חצי תגובה נכתבת בכיוון ההפוך
const flip = (e) => e.split(' → ').reverse().join(' → ');
export function equations(ctx, b, L, fs, eq, cols, a, rev = 0) { const back = rev > 0.5, vis = Math.abs(2 * rev - 1), y = b.y + b.h - fs * (L.wide ? 0.6 : 1.95); eq.forEach((e, i) => fade(ctx, a[i] * vis, () => text(ctx, back ? flip(e) : e, L.wide ? b.x + b.w * (i ? 0.73 : 0.26) : b.x + b.w / 2, L.wide ? y : y + i * fs * 1.42, fs, { w: 600, fill: cols[i], dir: 'ltr', max: L.wide ? b.w * 0.47 : b.w - 14 }))); }
export const eqRoom = (L, fs) => (L.wide ? fs * 1.9 : fs * 3.3);
// כדור עם מילה, או שני כדורים זה מול זה
export function big(ctx, s, sub, x, y, px, col = E_COL, max) { text(ctx, s, x, y, px, { w: 700, fill: col, max }); if (sub) text(ctx, sub, x, y + px * 0.75, px * 0.5, { w: 600, max }); }
export { layout, INK, SOFT };
