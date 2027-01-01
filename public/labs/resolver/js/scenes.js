// פרק 1: איך הרזולבר עובד. שבע סצנות, לפי קטעי ההסבר הקולי (js/cues.js). ציור מקורי לאתר מוטיטק. החישוב והמקורות: model.js.
import { Story as Base, frame, layout, at, pt, num, resolver, motor, shaft, carrier, meter, scope, dial, clamp, ease, mix, rr, text, pill, fade, arrow, NIGHT, INK, SOFT, EXC, SIN, COS, FIELD, NORTH, SOUTH, STEEL, STEEL2, PINK, TAU, RAD, LOBES, PAIRS, wrap, coils } from './core.js';
import { CUES } from './cues.js';
export const ORDER = ['why', 'where', 'excite', 'ask', 'gap', 'waves', 'torque'];
export const INFO = {
  why: ['למה צריך את הזווית', 'מנוע PMSM', 'המהפך יוצר שדה שרץ לפני המגנטים ומושך אותם. בלי לדעת איפה המגנטים, הוא מושך במקום הלא נכון.'],
  where: ['מה יש בתוך הרזולבר', 'טבעת ופלדה', 'הטבעת עם הסלילים לא זזה. במרכז פלדה אליפטית שמסתובבת עם הציר, בלי מגנט, בלי אלקטרוניקה ובלי חוטים.'],
  excite: ['שלושת הסלילים', 'עירור, סינוס, קוסינוס', 'סליל העירור מקבל זרם חילופין מהיר. שני הסלילים האחרים קולטים את השדה ושולחים אות לבקר.'],
  ask: ['נחשו', 'המנוע עומד', 'הציר לא זז בכלל. האם הרזולבר יודע מה הזווית?'],
  gap: ['איך זווית הופכת לאות', 'המרווח קובע', 'במקום שבו הפלדה קרובה לשן, השדה עובר בקלות והאות חזק. שמינית סיבוב מעבירה את התור מהקוסינוס לסינוס.'],
  waves: ['האותות על המסך', 'הגובה משתנה, הקצב קבוע', 'לכל זווית יש צירוף אחר של סינוס וקוסינוס. הבקר מחשב ממנו את הזווית.'],
  torque: ['הזווית מסובבת את המנוע', 'רבע מחזור לפני', 'המהפך שומר על השדה רבע מחזור לפני המגנטים. בציור, לכל סיבוב של הציר יש שני מחזורים חשמליים.'],
};
const TURN = ['gap', 'waves', 'torque'], deg = (a) => Math.round(wrap(a) / RAD) % 360;
export const UI = {
  ask: { opts: [['כן, גם בעמידה', true], ['לא, רק כשהוא מסתובב', false]], right: 'נכון. זרם החילופין עובד גם כשהציר עומד. לחצו על המשך כדי לראות איך.', wrong: 'לא. זרם החילופין עובד גם כשהציר עומד, ולכן יש אות. לחצו על המשך כדי לראות איך.' },
  buttons: (s) => (TURN.includes(s.mode) ? [['spin', 'סיבוב', s.free && s.spin]] : []),
  slider: (s) => (TURN.includes(s.mode) ? { label: 'סובבו את הציר', value: deg(s.a) } : null),
  note: (s) => { if (!s.free) return ''; const c = coils(s.a); return s.mode === 'torque' ? `הציר בזווית ${deg(s.a)}°. השדה נשאר רבע מחזור חשמלי לפני המגנטים.` : `הציר בזווית ${deg(s.a)}°. סינוס ${num(c.sin)}, קוסינוס ${num(c.cos)}.`; },
  formula: (s) => (s.mode === 'waves' ? 'θ = atan2(SIN, COS)' : s.mode === 'torque' ? 'θ(el) = p · θ(mech)' : ''),
  still: ['gap', 14],
};
const title = (ctx, b, fs, s, col = SOFT) => text(ctx, s, b.x + b.w / 2, b.y + fs * 1.6, fs, { w: 700, fill: col, max: b.w - 20 });

function why(ctx, b, s, L, cx) {
  const { s: c } = s.cue(), t = s.t, fs = clamp(b.h * 0.042, 13, 20), R = Math.min(b.w * 0.44, b.h * 0.38), cy = b.y + b.h * 0.5, lost = at(t, c[4]), sh = lost * 0.05 * Math.sin(s.time * 31), a = s.a, fa = mix(a + Math.PI / 4, a + Math.PI / 4 + 1.5 * Math.max(0, t - c[4]), lost), f = at(t, c[2] + 0.8);
  motor(ctx, cx + sh * R * 0.25, cy, R, { a: a + sh, fa, field: f, cur: at(t, c[2]), coil: mix(0.35, 1, at(t, c[2])), mag: at(t, c[1]) * 0.7 + 0.3, arrows: at(t, c[3]) > 0.02 ? 1 : 0 });
  title(ctx, b, fs, 'מנוע סינכרוני עם מגנטים קבועים \u2066(PMSM)\u2069', '#fff');
  const y = b.y + b.h - fs * 1.1; fade(ctx, at(t, c[1]) * (1 - at(t, c[2] - 0.2)), () => pill(ctx, 'הרוטור: מגנטים קבועים', cx, y, fs * 1.05)); fade(ctx, at(t, c[2]) * (1 - at(t, c[3] - 0.2)), () => pill(ctx, 'הסטטור: סלילים ושדה מסתובב', cx, y, fs * 1.05));
  fade(ctx, at(t, c[3]) * (1 - at(t, c[4] - 0.2)), () => { text(ctx, 'חץ כתום: השדה', cx + b.w * 0.24, y, fs * 0.95, { w: 700, fill: FIELD, max: b.w * 0.46 }); text(ctx, 'חץ לבן: המגנטים', cx - b.w * 0.24, y, fs * 0.95, { w: 700, max: b.w * 0.46 }); });
  fade(ctx, lost, () => pill(ctx, 'איפה המגנטים? המהפך לא יודע', cx, y, fs * 1.05, { bg: FIELD, fill: INK, max: b.w - 16 }));
}
function side(ctx, b, s, cx, cy, w, k) {                       // חתך מהצד: מנוע, ציר ורזולבר בקצה
  const h = w * 0.5, x = cx - w * 0.5, mw = w * 0.56, mx = x + w * 0.36, sh = h * 0.13;
  rr(ctx, mx, cy - h / 2, mw, h, 8); ctx.fillStyle = '#54657f'; ctx.fill(); ctx.strokeStyle = '#a9b8cf'; ctx.lineWidth = 1.5; ctx.stroke(); rr(ctx, mx + mw * 0.08, cy - h * 0.43, mw * 0.84, h * 0.86, 4); ctx.fillStyle = NIGHT; ctx.fill();
  for (const q of [-1, 1]) { rr(ctx, mx + mw * 0.14, cy + (q > 0 ? h * 0.27 : -h * 0.41), mw * 0.72, h * 0.14, 3); ctx.fillStyle = '#c98b4a'; ctx.fill(); rr(ctx, mx + mw * 0.2, cy + (q > 0 ? h * 0.1 : -h * 0.235), mw * 0.6, h * 0.135, 2); ctx.fillStyle = q > 0 ? SOUTH : NORTH; ctx.fill(); }
  rr(ctx, mx + mw * 0.2, cy - h * 0.1, mw * 0.6, h * 0.2, 2); ctx.fillStyle = STEEL2; ctx.fill(); rr(ctx, x, cy - sh / 2, w, sh, 4); ctx.fillStyle = STEEL; ctx.fill();
  const rx = x + w * 0.16, rw = w * 0.1; for (const q of [-1, 1]) { rr(ctx, rx, cy + (q > 0 ? h * 0.17 : -h * 0.36), rw, h * 0.19, 3); ctx.fillStyle = mixCol(k); ctx.fill(); } rr(ctx, rx + rw * 0.1, cy - h * 0.14, rw * 0.8, h * 0.28, 2); ctx.fillStyle = '#eef3fb'; ctx.fill();
  return { rx: rx + rw / 2, ry: cy, r: h * 0.4 };
}
const mixCol = (k) => (k > 0.5 ? EXC : '#54657f');
function where(ctx, b, s, L, cx) {
  const { s: c } = s.cue(), t = s.t, fs = clamp(b.h * 0.042, 13, 20), z = at(t, c[1] - 0.6, 0.8), R = Math.min(b.w * 0.42, b.h * 0.36), cy = b.y + b.h * 0.47;
  fade(ctx, 1 - z * 2, () => { const w = Math.min(b.w * 0.92, b.h * 1.3), p = side(ctx, b, s, cx, cy, w, at(t, 0.9)); fade(ctx, at(t, 0.9), () => { ctx.strokeStyle = EXC; ctx.lineWidth = 2.5; ctx.setLineDash([6, 5]); rr(ctx, p.rx - w * 0.085, cy - p.r * 1.1, w * 0.17, p.r * 2.2, 8); ctx.stroke(); ctx.setLineDash([]); text(ctx, 'רזולבר', p.rx, cy - p.r * 1.1 - fs * 0.6, fs * 1.25, { w: 700, fill: EXC }); }); text(ctx, 'המנוע', cx + w * 0.14, cy + w * 0.25 + fs * 1.5, fs * 1.1, { w: 700 }); });
  fade(ctx, z * 2 - 1, () => {
    const rot = at(t, c[2]), nolab = at(t, c[3]); resolver(ctx, cx, cy, R, { a: s.a, flux: 0, hi: { ring: mix(1, 0.45, rot), exc: mix(1, 0.3, rot), sin: mix(1, 0.3, rot), cos: mix(1, 0.3, rot), rotor: mix(0.35, 1, rot) } });
    const y = b.y + b.h - fs * 1.2; fade(ctx, 1 - at(t, c[2] - 0.2), () => pill(ctx, 'הטבעת: לא זזה', cx, y, fs * 1.1, { bg: '#54657f' })); fade(ctx, rot * (1 - nolab), () => pill(ctx, 'פלדה אליפטית, על הציר', cx, y, fs * 1.1, { bg: STEEL, fill: INK }));
    ['בלי מגנט', 'בלי אלקטרוניקה', 'בלי חוט'].forEach((n, i) => fade(ctx, at(t, s.cue().s[3] + 0.1 + i * 1.2), () => pill(ctx, n, cx + (1 - i) * Math.min(b.w * 0.325, 170), y, fs * 0.98, { bg: '#fff', fill: INK, max: b.w * 0.34 })));
    title(ctx, b, fs * 1.1, 'הרזולבר מלפנים', '#fff');
  });
}
function wound(ctx, cx, cy, R, a) {                            // הסוג השני: סליל העירור על הרוטור
  ctx.fillStyle = '#54657f'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.arc(cx, cy, R * 0.83, 0, TAU, true); ctx.fill();
  for (let k = 0; k < 8; k++) { const p = k * TAU / 8; ctx.save(); ctx.translate(cx, cy); ctx.rotate(-p); rr(ctx, R * 0.56, -R * 0.055, R * 0.28, R * 0.11, 2); ctx.fillStyle = '#54657f'; ctx.fill(); for (const q of [-1, 1]) { rr(ctx, R * 0.6, q > 0 ? R * 0.065 : -R * 0.14, R * 0.19, R * 0.075, 2); ctx.fillStyle = k % 4 === 0 || k % 4 === 1 && 0 ? COS : k % 4 === 2 ? SIN : k % 2 ? '#3b4b68' : SIN; ctx.fill(); } ctx.restore(); }
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-a); rr(ctx, -R * 0.48, -R * 0.13, R * 0.96, R * 0.26, 4); ctx.fillStyle = STEEL; ctx.fill(); for (const q of [-1, 1]) { rr(ctx, q > 0 ? R * 0.2 : -R * 0.38, -R * 0.2, R * 0.18, R * 0.4, 3); ctx.fillStyle = EXC; ctx.fill(); } ctx.restore(); shaft(ctx, cx, cy, R * 0.13, a);
}
function excite(ctx, b, s, L, cx) {
  const { s: c, c: k } = s.cue(), t = s.t, fs = clamp(b.h * 0.042, 13, 20), e = at(t, c[1]), q = at(t, c[2]), o = at(t, c[3] - 0.2), R = Math.min(b.w * 0.4, b.h * 0.33), cy = b.y + b.h * 0.42, car = Math.sin(s.time * 9);
  const sv = at(t, k[3]), y = b.y + b.h - fs * 1.1;
  fade(ctx, 1 - o * 2, () => {
    resolver(ctx, cx, cy, R, { a: s.a, car, flux: e, hi: { exc: e > 0 ? 1 : 1, sin: mix(mix(1, 0.15, e), 1, q), cos: mix(mix(1, 0.15, e), 1, q), rotor: 0.8 } });
    fade(ctx, e * (1 - q), () => { const x0 = b.x + b.w * 0.14, w = b.w * 0.72, yy = b.y + b.h * 0.845, A = b.h * 0.03; ctx.strokeStyle = EXC; ctx.lineWidth = 2.5; ctx.beginPath(); for (let i = 0; i <= 200; i++) { const X = x0 + w * i / 200, Y = yy - A * Math.sin(i * 0.25 - s.time * 9); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); } ctx.stroke(); text(ctx, 'עירור: בערך 10,000 מחזורים בשנייה', cx, y, fs, { w: 700, fill: EXC, max: b.w - 16 }); });
    fade(ctx, q, () => { text(ctx, 'סינוס', cx + b.w * 0.2, y - fs * 0.6, fs * mix(1, 1.35, sv), { w: 700, fill: SIN }); text(ctx, 'קוסינוס', cx - b.w * 0.2, y - fs * 0.6, fs * mix(1, 1.35, sv), { w: 700, fill: COS }); });
    title(ctx, b, fs * 1.1, 'שלושה סלילים', '#fff');
  });
  fade(ctx, o * 2 - 1, () => {
    const two = b.w > b.h * 0.9, r = two ? Math.min(b.w * 0.2, b.h * 0.3) : Math.min(b.w * 0.34, b.h * 0.19), P = two ? [[b.x + b.w * 0.73, b.y + b.h * 0.45], [b.x + b.w * 0.27, b.y + b.h * 0.45]] : [[cx, b.y + b.h * 0.27], [cx, b.y + b.h * 0.73]], hot = at(t, c[3] + (s.cue().dur - c[3]) * 0.5);
    fade(ctx, mix(1, 0.55, hot), () => wound(ctx, ...P[0], r, s.a)); text(ctx, 'סליל העירור מסתובב עם הציר', P[0][0], P[0][1] + r + fs * 1.4, fs * 0.95, { w: 700, fill: SOFT, max: two ? b.w * 0.44 : b.w - 16 });
    resolver(ctx, ...P[1], r, { a: s.a, car, flux: 1 }); text(ctx, 'נפוץ במנועי הנעה ברכב', P[1][0], P[1][1] + r + fs * 1.4, fs * 0.95, { w: 700, fill: hot > 0.5 ? EXC : '#fff', max: two ? b.w * 0.44 : b.w - 16 });
    title(ctx, b, fs * 1.1, 'שני סוגים', '#fff');
  });
}
function ask(ctx, b, s, L, cx) {
  const { s: c } = s.cue(), t = s.t, fs = clamp(b.h * 0.042, 13, 20), R = Math.min(b.w * 0.4, b.h * 0.34), cy = b.y + b.h * 0.47;
  resolver(ctx, cx, cy, R, { a: s.a, flux: 0 }); fade(ctx, at(t, 0.3), () => text(ctx, '0 סל״ד', cx, b.y + b.h - fs * 1.1, fs * 1.9, { w: 700, fill: '#fff' })); fade(ctx, at(t, c[1]), () => { const r = fs * 1.9; ctx.fillStyle = EXC; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill(); text(ctx, '?', cx, cy + r * 0.42, r * 1.35, { w: 700, fill: INK }); }); title(ctx, b, fs * 1.1, 'המנוע עומד', '#fff');
}
// מקום לרזולבר ולמדים: במסך צר אחד מעל השני, ובמסך רחב זה ליד זה
function split(b, L, top = 0.66) { const wide = b.w > b.h * 1.15; return wide ? { R: Math.min(b.w * 0.25, b.h * 0.38), cx: b.x + b.w * 0.71, cy: b.y + b.h * 0.53, box: { x: b.x + 14, y: b.y + b.h * 0.16, w: b.w * 0.41, h: b.h * 0.74 } } : { R: Math.min(b.w * 0.36, b.h * (top - 0.1) / 2), cx: b.x + b.w / 2, cy: b.y + b.h * (0.075 + (top - 0.075) / 2), box: { x: b.x + 12, y: b.y + b.h * top + 4, w: b.w - 24, h: b.h * (1 - top) - 10 } }; }
function gap(ctx, b, s, L) {
  const { s: c } = s.cue(), t = s.t, fs = clamp(b.h * 0.042, 13, 20), P = split(b, L, 0.7), v = coils(s.a), car = Math.sin(s.time * 9), hc = s.free ? 0 : at(t, c[3]) * (1 - at(t, c[4])), hs = s.free ? 0 : at(t, c[4]);
  resolver(ctx, P.cx, P.cy, P.R, { a: s.a, car, flux: 1, hi: { exc: 0.55, sin: mix(1, 0.25, hc), cos: mix(1, 0.25, hs) } });
  title(ctx, b, fs * 1.05, s.free ? `הציר: \u2066${deg(s.a)}°\u2069` : t < c[1] ? 'עומד, ויש אות' : 'הציר מסתובב לאט', '#fff');
  const near = s.free ? 0 : at(t, c[2]) * (1 - at(t, c[3] - 0.1)); fade(ctx, near, () => { const k = Math.round(wrap(s.a) / (TAU / 8)) % 8, [x, y] = pt(P.cx, P.cy, P.R * 0.53, k * TAU / 8); ctx.strokeStyle = PINK; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, P.R * 0.17, 0, TAU); ctx.stroke(); pill(ctx, 'מרווח קטן: השדה עובר', P.cx, P.cy + P.R + fs * 0.9, fs, { bg: PINK, fill: INK }); });
  const B = P.box, wide = b.w > b.h * 1.15, mw = wide ? B.w : (B.w - 22) / 2, f2 = wide ? fs * 1.25 : fs * 1.1; meter(ctx, wide ? B.x : B.x + mw + 22, wide ? B.y + B.h * 0.3 : B.y + B.h * 0.5, mw, f2, 'סינוס', v.sin, SIN); meter(ctx, B.x, wide ? B.y + B.h * 0.62 : B.y + B.h * 0.5, mw, f2, 'קוסינוס', v.cos, COS);
}
function waves(ctx, b, s, L) {
  const { s: c } = s.cue(), t = s.t, fs = clamp(b.h * 0.038, 12, 18), wide = b.w > b.h * 1.15, e = wrap(LOBES * s.a), weak = s.free ? 1 : mix(1, 0.45, at(t, c[4], 0.9)), t0 = s.time - (t - c[4]), amp = (tm) => (s.free || s.still ? weak : mix(1, 0.45, ease((tm - t0) / 0.9)));
  const sc = wide ? { x: b.x + 12, y: b.y + b.h * 0.14, w: b.w * 0.6, h: b.h * 0.8 } : { x: b.x + 8, y: b.y + b.h * 0.46, w: b.w - 16, h: b.h * 0.52 }, r = wide ? Math.min(b.w * 0.15, b.h * 0.18) : Math.min(b.w * 0.21, b.h * 0.17), A = wide ? [b.x + b.w * 0.81, b.y + b.h * 0.33] : [b.x + b.w * 0.74, b.y + b.h * 0.27], D = wide ? [b.x + b.w * 0.81, b.y + b.h * 0.76] : [b.x + b.w * 0.26, b.y + b.h * 0.27], dk = s.free ? 1 : at(t, c[3]);
  title(ctx, b, fs * 1.15, s.free ? `הציר: \u2066${deg(s.a)}°\u2069` : dk > 0.5 ? 'שני אותות, זווית אחת' : 'מה הבקר רואה', '#fff');
  resolver(ctx, ...A, r, { a: s.a, car: Math.sin(s.time * 9), flux: weak });
  scope(ctx, sc.x, sc.y, sc.w, sc.h, s, { fs, env: s.free ? 1 : at(t, c[1] + 1.2), amp: { exc: amp, sin: amp, cos: amp } });
  fade(ctx, dk, () => { dial(ctx, ...D, r * 0.92, e, weak, fs); });
}
const CH = ['רזולבר', 'בקר', 'מהפך', 'מנוע'];
function torqueS(ctx, b, s, L, cx) {
  const { s: c, c: k, dur } = s.cue(), t = s.t, fs = clamp(b.h * 0.038, 12, 18), wide = b.w > b.h * 1.15, on = (i) => (s.free ? 1 : at(t, 0.3 + i * 0.5)), bw = Math.min((b.w - 16) / 4.9, 120), g = bw * 0.24, x0 = cx + (4 * bw + 3 * g) / 2, y0 = b.y + fs * 0.9, bh = fs * 2;
  CH.forEach((n, i) => { const x = x0 - (i + 1) * bw - i * g; rr(ctx, x, y0, bw, bh, 7); ctx.fillStyle = on(i) > 0.5 ? '#fff' : '#26364f'; ctx.fill(); text(ctx, n, x + bw / 2, y0 + bh * 0.66, fs, { w: 700, fill: on(i) > 0.5 ? INK : SOFT, max: bw - 6 }); if (i) arrow(ctx, x + bw + g - 2, y0 + bh / 2, x + bw + 2, y0 + bh / 2, EXC, 2.5, 7); });
  const R = wide ? Math.min(b.w * 0.24, b.h * 0.37) : Math.min(b.w * 0.37, b.h * 0.29), M = wide ? [b.x + b.w * 0.68, b.y + b.h * 0.57] : [cx, b.y + fs * 4.3 + R], q = s.free ? 1 : at(t, c[1]), pp = s.free ? 0 : at(t, c[2]), A = s.a;
  motor(ctx, ...M, R, { a: A, field: s.free ? 1 : at(t, 1.8), cur: s.free ? 1 : at(t, 1.8) });
  fade(ctx, q * (1 - pp), () => { ctx.strokeStyle = PINK; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(...M, R * 0.3, -A, -(A + Math.PI / 4), true); ctx.stroke(); });
  fade(ctx, pp, () => [0, 1].forEach((i) => { const p = A + i * Math.PI + Math.PI / 4, d = Math.PI / 2 * 0.96, on2 = at(t, c[2] + 0.6 + i * 0.6); fade(ctx, on2, () => { ctx.strokeStyle = i ? SIN : EXC; ctx.lineWidth = R * 0.05; ctx.beginPath(); ctx.arc(...M, R * 1.06, -p - d, -p + d); ctx.stroke(); const [x, y] = pt(...M, R * 1.06, p); ctx.fillStyle = i ? SIN : EXC; ctx.beginPath(); ctx.arc(x, y, fs * 0.8, 0, TAU); ctx.fill(); text(ctx, String(i + 1), x, y + fs * 0.35, fs, { w: 700, fill: INK, dir: 'ltr' }); }); }));
  // מד סיבובים: מכני מול חשמלי
  const r = wide ? Math.min(b.w * 0.1, b.h * 0.15) : Math.min(b.w * 0.13, b.h * 0.1), y = wide ? b.y + b.h * 0.36 : b.y + b.h - r - fs * 2.2, X = wide ? [b.x + b.w * 0.33, b.x + b.w * 0.12] : [b.x + b.w * 0.82, b.x + b.w * 0.5], show = s.free ? 1 : at(t, k[3]), rv = s.free ? 1 : at(t, 0.3);
  const ring = (x, v, col, nm, n) => { ctx.strokeStyle = '#33476b'; ctx.lineWidth = r * 0.24; ctx.beginPath(); ctx.arc(x, y, r * 0.86, 0, TAU); ctx.stroke(); ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(x, y, r * 0.86, -Math.PI / 2, -Math.PI / 2 + wrap(v)); ctx.stroke(); text(ctx, n, x, y + fs * 0.45, fs * 1.25, { w: 700, dir: 'ltr' }); text(ctx, nm, x, y + r + fs * 1.35, fs * 0.92, { w: 700, fill: col, max: b.w * 0.31 }); };
  fade(ctx, show, () => { ring(X[0], A, '#fff', 'סיבוב הציר', '×1'); ring(X[1], PAIRS * A, FIELD, 'מחזור חשמלי', '×2'); });
  const Q = wide ? [b.x + b.w * 0.225, b.y + b.h * 0.76] : [b.x + b.w * 0.17, y]; fade(ctx, rv, () => { resolver(ctx, ...Q, r * 1.1, { a: A, car: Math.sin(s.time * 9) }); text(ctx, 'הרזולבר', Q[0], Q[1] + (wide ? r * 1.1 + fs * 1.4 : r + fs * 1.35), fs * 0.92, { w: 700, fill: s.free || t < c[3] ? SOFT : EXC }); });
  fade(ctx, s.free ? 0 : at(t, c[3]) * (1 - at(t, k[5])), () => { for (const z of [0, Math.PI]) { const [x1, y1] = pt(...Q, r * 1.42, A + z), [x2, y2] = pt(...Q, r * 0.66, A + z); arrow(ctx, x1, y1, x2, y2, PINK, 3, 8); } });
  fade(ctx, s.free ? 0 : at(t, k[5]), () => pill(ctx, 'בפרק הבא: הרזולבר במוסך', M[0], M[1] + fs * 0.35, fs * 1.25, { bg: EXC, fill: INK, max: b.w - 20 }));
}
const A0 = 0.6, DEF = {
  order: ORDER, cues: CUES, hold: { ask: 0.5, torque: 2 }, stillAt: { why: 0.75, excite: 0.5, gap: 0.8, torque: 0.6 },
  angle: {
    why: (t, s) => { const c = s.cue().s[4]; return 0.6 * Math.min(t, c) + 0.12 * Math.max(0, t - c); }, where: (t) => 0.8 * t, excite: (t) => 0.35 * t, ask: () => A0,
    gap: (t, s) => { const c = s.cue().s, h = c[4] + 0.2; return t < c[1] ? A0 : t < h - 1 ? mix(A0, Math.PI, ease((t - c[1]) / (c[3] + 0.6 - c[1]))) : Math.PI + Math.PI / 4 * ease((t - h) / 1.3); },
    waves: (t) => A0 + 0.85 * t, torque: (t) => 0.75 * t,
  },
  scenes: { why, where, excite, ask, gap, waves, torque: torqueS },
};
export class Battery extends Base { constructor(still) { super(DEF, still); } }
export const draw = (ctx, W, H, s) => frame(DEF, ctx, W, H, s);
export const sceneLen = (m) => CUES[m].dur + (DEF.hold[m] ?? 1.2);
export { layout };
