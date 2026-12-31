// התא הכללי של סדרת הסוללות: שני חומרים, נוזל ביניהם, ומסלול בחוץ.
// בפרקים הבאים מוסיפים שורה ל־MATS ומעבירים אותה ל־drawCell. הציור עצמו לא משתנה.
//   side: name, sign, sym (מה כתוב על האטום), fill (צבע), host: true = מסגרת עם מקומות שמתמלאים ומתרוקנים, layers = צבע השכבות של המארח
//   after: מה האטום נעשה אחרי התגובה (sym, fill, ink), כשהוא נשאר במקום
//   ion: מה כתוב על היון. per: כמה אלקטרונים על כל יון. rock: true = היון מתיישב בצד השני (אפשר גם לטעון)
//   flow: 'both' = יונים מהנוזל לשני הלוחות (מצבר). 'swap' = מים לכאן ו־OH⁻ לשם (ניקל מטאל). בלי flow = מהמוסר למקבל
//   gas: הגז שעולה בצד המקבל. liquid: name, fill, weak (צבע אחרי פריקה), solid. sep: מפריד באמצע. dev: 'lamp' | 'charger' | 'motor' נקבע במצב, לא בחומר
import { clamp, ease, mix, rr, text, pill, electron, ion, arrow, fade, E_COL, I_COL, INK, SOFT } from './kit.js';

const OX = '#d95f4b';
export const MATS = {
  volta: {
    left: { name: 'אבץ', sign: '−', sym: 'Zn', fill: '#b4c1d6', ink: INK },
    right: { name: 'נחושת', sign: '+', sym: 'Cu', fill: '#dd8d50', ink: '#3a1a04' },
    ion: 'Zn²⁺', per: 2, rock: false, gas: 'H₂', liquid: { name: 'מי מלח', fill: '#1d4f8f' },
  },
  generic: {
    left: { name: 'חומר שמוסר', sign: '−', sym: '', fill: '#7fb0ff', ink: INK, host: true },
    right: { name: 'חומר שמקבל', sign: '+', sym: '', fill: '#6fd6a0', ink: INK, host: true },
    ion: '+', per: 1, rock: true, gas: '', liquid: { name: 'אלקטרוליט', fill: '#1d4f8f' },
  },
  lead: {
    left: { name: 'עופרת', sign: '−', sym: 'Pb', fill: '#9fb0c9', ink: INK, after: { sym: '', fill: '#f1f4f9', ink: INK } },
    right: { name: 'עופרת דו־חמצנית', sign: '+', sym: '', fill: '#a4552f', ink: '#fff', after: { sym: '', fill: '#f1f4f9', ink: INK } },
    ion: 'HSO₄⁻', per: 2, flow: 'both', gas: '', liquid: { name: 'חומצה גופרתית ומים', fill: '#7a5a12', weak: '#1d4f8f' },
  },
  nimh: {
    left: { name: 'סגסוגת עם מימן', sign: '−', sym: 'H', fill: '#e8f3ff', ink: INK, host: true, layers: '#8d9bb5' },
    right: { name: 'תרכובת ניקל', sign: '+', sym: 'H', fill: '#e8f3ff', ink: INK, host: true, layers: '#4fae7b' },
    ion: 'OH⁻', per: 1, rock: true, flow: 'swap', gas: '', sep: true, liquid: { name: 'נוזל בסיסי', fill: '#2a4a86' },
  },
  liion: {
    left: { name: 'גרפיט', sign: '−', sym: 'Li', fill: '#c9b6ff', ink: INK, host: true, layers: '#8b95a8' },
    right: { name: 'מתכת וחמצן', sign: '+', sym: 'Li', fill: '#c9b6ff', ink: INK, host: true, layers: OX },
    ion: 'Li⁺', per: 1, rock: true, gas: '', sep: true, liquid: { name: 'נוזל בלי מים', fill: '#3a3f7a' },
  },
  naion: {
    left: { name: 'פחמן קשיח', sign: '−', sym: 'Na', fill: '#ffcf9a', ink: INK, host: true, layers: '#8b95a8', messy: true },
    right: { name: 'תרכובת נתרן', sign: '+', sym: 'Na', fill: '#ffcf9a', ink: INK, host: true, layers: '#4fae7b' },
    ion: 'Na⁺', per: 1, rock: true, gas: '', sep: true, liquid: { name: 'נוזל בלי מים', fill: '#3a3f7a' },
  },
  solid: {
    left: { name: 'ליתיום מתכתי', sign: '−', sym: 'Li', fill: '#c9b6ff', ink: INK },
    right: { name: 'מתכת וחמצן', sign: '+', sym: 'Li', fill: '#c9b6ff', ink: INK, host: true, layers: OX },
    ion: 'Li⁺', per: 1, rock: true, gas: '', liquid: { name: 'חומר מוצק', fill: '#b9a56a', solid: true },
  },
};
export const COLS = 3, ROWS = 7, SITES = COLS * ROWS;
export const FLIGHT = 5;                                   // כמה אירועים נמצאים בדרך בו זמנית

// סדר קבוע שנראה אקראי: קודם העמודה שנוגעת בנוזל, ואז הבאה
const RORD = [3, 5, 1, 4, 0, 6, 2];
const site = (j) => { const k = ((j % SITES) + SITES) % SITES, c = Math.floor(k / ROWS); return [c, (RORD[k % ROWS] + c * 2) % ROWS]; };
const hash = (j, a) => { const v = Math.sin(j * 127.1 + a * 311.7) * 43758.5453; return v - Math.floor(v); };

export function geom(b) {
  const top = clamp(b.h * 0.2, 50, 84), foot = clamp(b.h * 0.1, 20, 30);
  const v = { x: b.x, y: b.y + top, w: b.w, h: b.h - top - foot };
  const r = Math.min((v.h - 26) / (2 * ROWS), v.w * 0.24 / (2 * COLS)), ew = r * 2 * COLS, eh = r * 2 * ROWS;
  const ey = v.y + v.h - eh - 8, gap = Math.max(8, v.w * 0.05);
  const L = { x: v.x + gap, y: ey, w: ew, h: eh }, R = { x: v.x + v.w - gap - ew, y: ey, w: ew, h: eh };
  const wy = b.y + clamp(top * 0.36, 17, 30), dev = { x: b.x + b.w / 2, y: wy, r: clamp(top * 0.32, 15, 26) };
  return { b, v, r, L, R, wy, dev, liqY: v.y + 12, tab: Math.max(12, r * 1.1), foot };
}
const pos = (G, right, j) => { const [c, q] = site(j); return right ? [G.R.x + (c + 0.5) * 2 * G.r, G.R.y + (q + 0.5) * 2 * G.r] : [G.L.x + G.L.w - (c + 0.5) * 2 * G.r, G.L.y + (q + 0.5) * 2 * G.r]; };

function along(P, u) {                                     // נקודה לאורך קו שבור
  let t = 0; const D = []; for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); D.push(d); t += d; }
  let s = clamp(u, 0, 1) * t;
  for (let i = 0; i < D.length; i++) { if (s <= D[i] || i === D.length - 1) { const k = D[i] ? s / D[i] : 0; return [mix(P[i][0], P[i + 1][0], k), mix(P[i][1], P[i + 1][1], k)]; } s -= D[i]; }
}
const hex = (a, b, k) => { const p = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(mix(v, y[i], k))).join(',')})`; };

// st: q = כמה אירועים קרו (עולה בפריקה, יורד בטעינה), time, wire (1 מחובר, 0 מנותק), dev, light 0..1,
//     showE, showI, hl: 'in' | 'out', bounce 0..1, names, liquidName, showWire, spin (זווית המנוע), hideR / hideL (0..1), solid 0..1
export function drawCell(ctx, G, M, st) {
  const { v, r, L, R, wy, dev } = G, lx = L.x + L.w / 2, rx = R.x + R.w / 2, q = st.q, sw = st.showWire ?? 1;
  const dim = (k) => (st.hl && st.hl !== k ? 0.38 : 1), vL = 1 - (st.hideL ?? 0), vR = 1 - (st.hideR ?? 0), hard = st.solid ?? (M.liquid.solid ? 1 : 0);
  // כלי ונוזל
  rr(ctx, v.x, v.y, v.w, v.h, [4, 4, 16, 16]); ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = M.liquid.weak ? hex(M.liquid.fill, M.liquid.weak, clamp(q / SITES, 0, 1)) : M.liquid.fill; ctx.fillRect(v.x, G.liqY, v.w, v.h);
  if (st.hl === 'in') { ctx.fillStyle = 'rgba(255,154,213,.13)'; ctx.fillRect(v.x, G.liqY, v.w, v.h); }
  if (hard) fade(ctx, hard, () => { ctx.fillStyle = MATS.solid.liquid.fill; ctx.fillRect(v.x, G.liqY, v.w, v.h); ctx.strokeStyle = 'rgba(70,52,10,.4)'; ctx.lineWidth = 1.2; const a = 22; for (let y = G.liqY, k = 0; y < v.y + v.h; y += a, k++) for (let x = v.x - a + (k % 2) * a / 2; x < v.x + v.w + a; x += a) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + a / 2, y + a); ctx.lineTo(x + a, y); ctx.stroke(); } });
  ctx.strokeStyle = 'rgba(190,220,255,.7)'; ctx.lineWidth = 1.5; ctx.beginPath();
  for (let x = v.x; x <= v.x + v.w; x += 6) ctx.lineTo(x, G.liqY + Math.sin(x * 0.06 + st.time * 1.3) * 1.1 * (1 - hard)); ctx.stroke(); ctx.restore();
  rr(ctx, v.x, v.y, v.w, v.h, [4, 4, 16, 16]); ctx.strokeStyle = 'rgba(205,222,245,.65)'; ctx.lineWidth = 2; ctx.stroke();
  if (M.sep) fade(ctx, 1 - hard, () => { ctx.fillStyle = 'rgba(255,255,255,.35)'; const x = v.x + v.w / 2; for (let y = G.liqY + 6; y < v.y + v.h - 8; y += 9) ctx.fillRect(x - 2, y, 4, 5); });

  // חוט
  const gapW = 26 * (1 - st.wire), cutX = mix(lx, dev.x - dev.r, 0.5);
  const hasDev = st.dev && st.dev !== 'none';
  fade(ctx, sw * dim('out'), () => {
    ctx.strokeStyle = '#c9d6ea'; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(lx, L.y - G.tab); ctx.lineTo(lx, wy); ctx.lineTo(cutX - gapW / 2, wy);
    if (gapW > 0.5) { ctx.stroke(); ctx.beginPath(); ctx.moveTo(cutX + gapW / 2, wy); } if (hasDev) { ctx.lineTo(dev.x - dev.r, wy); ctx.moveTo(dev.x + dev.r, wy); } ctx.lineTo(rx, wy); ctx.lineTo(rx, R.y - G.tab); ctx.stroke();
    if (st.wire < 0.5) { ctx.strokeStyle = '#ff8b7a'; ctx.lineWidth = 3; for (const s of [-1, 1]) { const x = cutX + s * gapW / 2; ctx.beginPath(); ctx.moveTo(x, wy - 6); ctx.lineTo(x, wy + 6); ctx.stroke(); } }
  });

  // אלקטרודות
  const tab = (S, m, a) => fade(ctx, a, () => {
    rr(ctx, S.x + S.w * 0.14, S.y - G.tab, S.w * 0.72, G.tab + 3, [4, 4, 0, 0]); ctx.fillStyle = m.host ? '#d6deea' : m.fill; ctx.fill();
    if (!m.host) return;
    rr(ctx, S.x - 3, S.y - 2, S.w + 6, S.h + 5, 5); ctx.fillStyle = 'rgba(8,18,38,.55)'; ctx.fill(); ctx.strokeStyle = m.layers ?? m.fill; ctx.lineWidth = 2; ctx.stroke();
    if (m.layers) { ctx.lineWidth = clamp(r * 0.22, 1.6, 3.4); for (let k = 0; k <= ROWS; k++) { const y = S.y + k * 2 * r; ctx.beginPath(); for (let x = 0; x <= S.w; x += 4) ctx.lineTo(S.x + x, clamp(y + (m.messy ? Math.sin(x * 0.21 + k * 2.4) * r * 0.34 + (k % 2 ? 1 : -1) * x / S.w * r * 0.3 : 0), S.y, S.y + S.h)); ctx.stroke(); } }
  });
  tab(L, M.left, vL); tab(R, M.right, vR);
  const atom = (x, y, m) => { const k = m.sym && m.layers ? 0.74 : 0.95; ctx.beginPath(); ctx.arc(x, y, r * k, 0, 7); ctx.fillStyle = m.fill; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.stroke(); if (m.sym && r > 7) text(ctx, m.sym, x, y + r * 0.32 * k, r * 0.9 * k, { w: 700, fill: m.ink, dir: 'ltr' }); };
  const hole = (x, y, m) => { if (!m.layers) fade(ctx, 0.5, () => { ctx.beginPath(); ctx.arc(x, y, r * 0.5, 0, 7); ctx.strokeStyle = m.fill; ctx.lineWidth = 1.2; ctx.stroke(); }); };
  for (let j = 0; j < SITES; j++) {
    const [x, y] = pos(G, false, j), away = q > j;
    fade(ctx, vL, () => { if (!away) atom(x, y, M.left); else if (M.left.after) atom(x, y, M.left.after); else if (M.left.host) hole(x, y, M.left); });
    const [x2, y2] = pos(G, true, j);
    fade(ctx, vR, () => { if (!M.rock) atom(x2, y2, M.right.after && q >= j + FLIGHT ? M.right.after : M.right); else if (q >= j + FLIGHT) atom(x2, y2, M.right); else hole(x2, y2, M.right); });
  }

  // מה שנמצא בדרך
  const er = clamp(r * 0.42, 3.4, 6), ir = clamp(r * 1.0, 8, 15);
  for (let j = Math.max(0, Math.ceil(q - FLIGHT * 1.7)); j < q && j < SITES; j++) {
    const f = (q - j) / FLIGHT, [x0, y0] = pos(G, false, j), [x1, y1] = pos(G, true, j), sag = (k) => Math.sin(k * Math.PI) * 8 * (hash(j, 3) - 0.5) * 2;
    if (st.showI !== 0 && M.flow === 'both') { if (f < 1) fade(ctx, dim('in') * ease((1 - f) * 5), () => { const xm = v.x + v.w * mix(0.42, 0.58, hash(j, 1)), ym = mix(G.liqY + ir + 8, v.y + v.h - ir - 8, hash(j, 2)), k = ease(f), w = clamp(ir * 1.25, 11, 19); if (j % 2) ion(ctx, mix(xm, R.x, k), mix(ym, y1, k), w, M.ion); else ion(ctx, mix(xm, L.x + L.w, k), mix(ym, y0, k), w, M.ion); }); }
    else if (st.showI !== 0 && M.flow === 'swap') { if (f < 1) fade(ctx, dim('in'), () => { const k = ease(f); ctx.beginPath(); ctx.arc(mix(x0, x1, k), mix(y0, y1, k) - sag(k) - 5, ir, 0, 7); ctx.fillStyle = '#7cc4ff'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = '#fff'; ctx.stroke(); text(ctx, 'H₂O', mix(x0, x1, k), mix(y0, y1, k) - sag(k) - 5 + ir * 0.32, ir * 0.8, { w: 700, fill: INK, dir: 'ltr', max: ir * 1.8 }); ion(ctx, mix(x1, x0, k), mix(y1, y0, k) + sag(k) + 7, ir, M.ion); }); }
    // היון: בפנים
    else if (st.showI !== 0 && (M.rock ? f < 1 : f < 1.7)) fade(ctx, (st.showI ?? 1) * dim('in') * (M.rock ? 1 : 1 - ease((f - 1.05) / 0.6)), () => {
      const ex = M.rock ? x1 : mix(v.x + v.w * 0.52, R.x - ir - 6, hash(j, 1)), ey = M.rock ? y1 : mix(G.liqY + ir + 8, v.y + v.h - ir - 8, hash(j, 2)), k = M.rock ? ease(f) : ease(Math.min(1, f));
      ion(ctx, mix(x0, ex, k), mix(y0, ey, k) - sag(k), ir, M.ion);
    });
    // האלקטרונים: בחוץ
    if (st.showE !== 0 && f < 1) fade(ctx, (st.showE ?? 1) * dim('out'), () => {
      const P = [[x0, y0], [lx, L.y - 2], [lx, wy], [rx, wy], [rx, R.y - 2], [x1, y1]];
      for (let n = 0; n < M.per; n++) { const [x, y] = along(P, f + (n - (M.per - 1) / 2) * 0.024); if (hasDev && Math.abs(x - dev.x) < dev.r * (st.dev === 'motor' ? 2.4 : 1) && Math.abs(y - wy) < 3) continue; electron(ctx, x, y, er); }
    });
  }
  // גז בצד המקבל: בועה אחת על כל זוג אלקטרונים
  if (M.gas) for (let j = Math.max(0, Math.ceil(q - FLIGHT - 3)); j <= q - FLIGHT && j < SITES + 9; j++) {
    const a = (q - FLIGHT - j) / 2.6; if (a < 0 || a > 1) continue;
    const y0 = pos(G, true, j)[1], br = clamp(r * 0.95, 8, 14) * ease(0.35 + a * 2), x = R.x - br - 1 - 7 * ease(a) + Math.sin(a * 9 + j) * 2, y = mix(y0, G.liqY + br * 0.4, a * a);
    fade(ctx, 1 - ease((a - 0.9) / 0.1), () => { ctx.beginPath(); ctx.arc(x, y, br, 0, 7); ctx.fillStyle = 'rgba(225,240,255,.25)'; ctx.fill(); ctx.strokeStyle = '#e8f3ff'; ctx.lineWidth = 1.5; ctx.stroke(); if (br > 7) text(ctx, M.gas, x, y + br * 0.33, br * 0.9, { w: 700, dir: 'ltr' }); });
  }
  // אלקטרון שמנסה להיכנס לנוזל וחוזר
  if (st.bounce > 0 && st.bounce < 1) {
    const u = (st.bounce * 2) % 1, x = L.x + L.w + er + Math.sin(u * Math.PI) * 20, y = L.y + L.h * 0.45;
    electron(ctx, x, y, er + 1); if (u > 0.35 && u < 0.85) { ctx.strokeStyle = '#ff8b7a'; ctx.lineWidth = 3; const X = L.x + L.w + 40; ctx.beginPath(); ctx.moveTo(X - 6, y - 6); ctx.lineTo(X + 6, y + 6); ctx.moveTo(X + 6, y - 6); ctx.lineTo(X - 6, y + 6); ctx.stroke(); }
  }
  // מה שיש באמצע החוט
  if (hasDev) fade(ctx, sw * dim('out'), () => device(ctx, dev, st));
  // שמות
  const fs = clamp(G.foot * 0.68, 13, 19), ny = v.y + v.h + fs * 1.15;
  if (st.names !== 0) fade(ctx, st.names ?? 1, () => {
    const far = M.rock || M.flow, half = v.w * (far ? 0.47 : 0.4), col = (m) => m.layers ?? m.fill;
    fade(ctx, vL, () => text(ctx, `${M.left.name} (${M.left.sign})`, far ? v.x + v.w * 0.24 : lx, ny, fs, { w: 700, fill: M.right.layers ? '#fff' : col(M.left), max: half }));
    fade(ctx, vR, () => text(ctx, `${M.right.name} (${M.right.sign})`, far ? v.x + v.w * 0.76 : rx, ny, fs, { w: 700, fill: M.right.layers ? '#fff' : M.flow === 'both' ? '#e39a72' : col(M.right), max: half }));
  });
  if (st.liquidName) fade(ctx, st.liquidName, () => pill(ctx, st.liquidText ?? M.liquid.name, v.x + v.w / 2, v.y + v.h - fs * 0.9, fs, { bg: 'rgba(13,28,54,.6)', max: Math.max(70, R.x - L.x - L.w - 8) }));
}

function device(ctx, d, st) {
  const { x, y, r } = d;
  if (st.dev === 'lamp') {
    const l = st.light ?? 0;
    if (l > 0.02) { const g = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 2.6); g.addColorStop(0, `rgba(255,232,150,${0.75 * l})`); g.addColorStop(1, 'rgba(255,232,150,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.6, 0, 7); ctx.fill(); }
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = l > 0.02 ? `rgb(${mix(60, 255, l)},${mix(76, 236, l)},${mix(104, 160, l)})` : '#3c4c68'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#e6eefb'; ctx.stroke();
    ctx.strokeStyle = l > 0.4 ? '#a85b00' : '#c9d6ea'; ctx.lineWidth = 2; const k = r * 0.707; ctx.beginPath(); ctx.moveTo(x - k, y - k); ctx.lineTo(x + k, y + k); ctx.moveTo(x + k, y - k); ctx.lineTo(x - k, y + k); ctx.stroke();
  } else if (st.dev === 'charger') {
    const w = r * 2, h = r * 1.5; rr(ctx, x - w / 2 - 4, y - h / 2, w + 8, h, 6); ctx.fillStyle = '#2f7df0'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#e6eefb'; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); const s = r * 0.5; ctx.moveTo(x + s * 0.25, y - s); ctx.lineTo(x - s * 0.7, y + s * 0.2); ctx.lineTo(x - s * 0.05, y + s * 0.2); ctx.lineTo(x - s * 0.25, y + s); ctx.lineTo(x + s * 0.7, y - s * 0.2); ctx.lineTo(x + s * 0.05, y - s * 0.2); ctx.closePath(); ctx.fill();
  } else if (st.dev === 'motor') {                          // ממיר (~) ואחריו מנוע שמסתובב
    const w = r * 1.7, h = r * 1.5, mx = x + r * 1.15, ix = x - r * 1.25; ctx.strokeStyle = '#ffb24d'; ctx.lineWidth = 3; for (const o of [-0.4, 0, 0.4]) { ctx.beginPath(); ctx.moveTo(ix, y + o * r); ctx.lineTo(mx, y + o * r); ctx.stroke(); }
    rr(ctx, ix - w / 2, y - h / 2, w, h, 5); ctx.fillStyle = '#e6eefb'; ctx.fill(); text(ctx, '= ~', ix, y + r * 0.27, r * 0.78, { w: 700, fill: INK, dir: 'ltr' });
    ctx.beginPath(); ctx.arc(mx, y, r, 0, 7); ctx.fillStyle = '#e6eefb'; ctx.fill(); ctx.strokeStyle = '#5d7195'; ctx.lineWidth = 3; for (let k = 0; k < 3; k++) { const a = (st.spin ?? 0) + k * Math.PI / 3; ctx.beginPath(); ctx.moveTo(mx - Math.cos(a) * r * 0.78, y - Math.sin(a) * r * 0.78); ctx.lineTo(mx + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78); ctx.stroke(); } ctx.beginPath(); ctx.arc(mx, y, r * 0.26, 0, 7); ctx.fillStyle = INK; ctx.fill();
  } else if (st.dev === 'ask') {
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = E_COL; ctx.fill(); text(ctx, '?', x, y + r * 0.48, r * 1.4, { w: 700, fill: INK, dir: 'ltr' });
  }
}
// חיצים מתחת לחוט: dir 1 = מהמוסר למקבל, -1 = חזרה, 0 = שניהם מקווקווים
export function flowArrow(ctx, G, dir, a = 1, label) {
  const y = G.wy + G.dev.r + 13, m = G.dev.x, s = G.b.w * 0.2, fs = clamp(G.foot * 0.66, 12.5, 18);
  fade(ctx, a, () => {
    if (!dir) { arrow(ctx, m + 9, y, m + s, y, E_COL, 2.5, 9, [6, 5]); arrow(ctx, m - 9, y, m - s, y, E_COL, 2.5, 9, [6, 5]); return; }
    arrow(ctx, m - s * dir, y, m + s * dir, y, E_COL, 3, 10); if (label) pill(ctx, label, m, y + fs * 1.55, fs, { fill: E_COL, bg: 'rgba(13,28,54,.7)' });
  });
}
export { I_COL };
