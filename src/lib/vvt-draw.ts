// ציור מסובב הפאזה (VvtLab): בית, רוטור עם כנפות, תאי הקדמה (A) ותאי איחור (B), ושסתום השמן (OCV) שמחלק את הלחץ.
// פונקציה טהורה שמחזירה SVG כטקסט: אותו קוד מצייר את מצב הבסיס בשרת (בלי JavaScript ובהדפסה) ואת התנועה בדפדפן.
// הזווית באיור אמיתית: הרוטור מסתובב בחצי מזוויות גל הארכובה, כי גל הזיזים מסתובב בחצי המהירות.
export type Phaser = {
  si: number; // זווית היניקה בפועל, במעלות גל ארכובה (הקדמה = +)
  duty: number; // PWM: 50% מחזיק, יותר מקדים, פחות מאחר
  oil: boolean; // יש לחץ שמן (בהתנעה עדיין אין)
  t: number; // זמן, להזזת הנקודות לאורך הצינורות
};
export type Flow = 'adv' | 'ret' | 'hold' | 'lock';
export const flowOf = (p: Phaser): Flow => (!p.oil ? 'lock' : p.duty > 54 ? 'adv' : p.duty < 46 ? 'ret' : 'hold');
export const FLOW_TEXT: Record<Flow, string> = {
  adv: 'הקדמה: הלחץ בתאי A מסובב את הרוטור קדימה',
  ret: 'איחור: הלחץ בתאי B מסובב את הרוטור אחורה',
  hold: 'החזקה: השסתום סוגר את A ואת B, והשמן כלוא',
  lock: 'אין עדיין לחץ שמן: פין הנעילה מחזיק את הרוטור',
};

const CX = 112, CY = 140, HUB = 33, VANE = 64, RING = 66, OUT = 84;
const n = (v: number) => v.toFixed(1);
const P = (r: number, a: number): [number, number] => [CX + r * Math.sin((a * Math.PI) / 180), CY - r * Math.cos((a * Math.PI) / 180)];
const pt = (r: number, a: number) => P(r, a).map(n).join(' ');
// גזרה של טבעת בין שתי זוויות (עם כיוון השעון, 0 = למעלה)
const sector = (r1: number, r2: number, a: number, b: number) =>
  `M${pt(r1, a)} L${pt(r2, a)} A${r2} ${r2} 0 0 1 ${pt(r2, b)} L${pt(r1, b)} A${r1} ${r1} 0 0 0 ${pt(r1, a)} Z`;
const head = (x: number, y: number, dir: 'l' | 'r' | 'u' | 'd', cls: string) => {
  const d = { l: 'M-6 0L5 -6V6Z', r: 'M6 0L-5 -6V6Z', u: 'M0 -6L-6 5H6Z', d: 'M0 6L-6 -5H6Z' }[dir];
  return `<path d="${d}" transform="translate(${n(x)} ${n(y)})" class="ph-head ${cls}"/>`;
};
const LOBE = 17, HALF = 14; // חצי רוחב של בליטת הבית ושל הכנף, במעלות

export function phaser(p: Phaser): string {
  const f = flowOf(p), va = 32.5 + (p.si + 15) / 2; // מרכז הכנף בכל רבע
  const A = f === 'adv' ? 'ph-press' : f === 'ret' ? 'ph-drain' : f === 'hold' ? 'ph-held' : 'ph-dry';
  const B = f === 'ret' ? 'ph-press' : f === 'adv' ? 'ph-drain' : f === 'hold' ? 'ph-held' : 'ph-dry';
  let o = '';
  // ---- הבית עם גלגל השרשרת ----
  const teeth = Array.from({ length: 28 }, (_, i) => { const a = (i * 360) / 28; return `${i ? 'L' : 'M'}${pt(OUT, a - 4.2)} L${pt(OUT + 9, a - 2)} L${pt(OUT + 9, a + 2)} L${pt(OUT, a + 4.2)}`; }).join(' ');
  o += `<path d="${teeth} Z" class="ph-house"/><circle cx="${CX}" cy="${CY}" r="${RING}" class="ph-in"/>`;
  for (const q of [0, 90, 180, 270]) {
    const a1 = q + LOBE, v1 = q + va - HALF, v2 = q + va + HALF, b2 = q + 90 - LOBE;
    o += `<path d="${sector(HUB, RING, a1, v1)}" class="ph-ch ${A}"/><path d="${sector(HUB, RING, v2, b2)}" class="ph-ch ${B}"/>`;
  }
  for (const q of [0, 90, 180, 270]) o += `<path d="${sector(HUB, RING + 1, q - LOBE, q + LOBE)}" class="ph-lobe"/>`;
  // ---- הרוטור ----
  for (const q of [0, 90, 180, 270]) o += `<path d="${sector(HUB - 4, VANE, q + va - HALF, q + va + HALF)}" class="ph-rotor"/>`;
  o += `<circle cx="${CX}" cy="${CY}" r="${HUB}" class="ph-rotor"/>`;
  // תעלות השמן בתוך הרוטור: מגל הזיזים לשני צידי כל כנף
  for (const q of [0, 90, 180, 270]) o += `<path d="M${pt(13, q + va - 22)} L${pt(HUB + 1, q + va - HALF - 1)}" class="ph-duct ${A}"/><path d="M${pt(13, q + va + 22)} L${pt(HUB + 1, q + va + HALF + 1)}" class="ph-duct ${B}"/>`;
  for (const q of [0, 90, 180, 270]) {
    const lbl = (a: number, b: number, s: string) => { if (b - a < 15) return ''; const [x, y] = P(50, (a + b) / 2); return `<text x="${n(x)}" y="${n(y + 5)}" text-anchor="middle" class="ph-l">${s}</text>`; };
    o += lbl(q + LOBE, q + va - HALF, 'A') + lbl(q + va + HALF, q + 90 - LOBE, 'B');
  }
  // פין הנעילה, בכנף השמאלית העליונה
  const [lx, ly] = P(49, 270 + va);
  o += `<circle cx="${n(lx)}" cy="${n(ly)}" r="6" class="ph-pin${f === 'lock' ? ' on' : ''}"/>`;
  // ---- צינורות: A ו־B נכנסים דרך גל הזיזים ----
  const pipe = (d: string, c: string, halo = true) => `${halo ? `<path d="${d}" class="ph-halo"/>` : ''}<path d="${d}" class="ph-pipe ${c}"/>${c === 'ph-press' || c === 'ph-drain' ? `<path d="${d}" class="ph-dots" stroke-dashoffset="${n(c === 'ph-press' ? -((p.t * 26) % 16) : (p.t * 26) % 16)}"/>` : ''}`;
  o += pipe(`M330 190 V134 H${CX}`, B, false) + pipe(`M278 190 V147 H${CX}`, A, false);
  o += `<circle cx="${CX}" cy="${CY}" r="14" class="ph-shaft"/>`;
  if (f === 'adv' || f === 'ret') {
    const d = (c: string, toPh: boolean, y: number, x: number) => head(x, y, toPh ? 'l' : 'r', c);
    o += d(A, f === 'adv', 147, 234) + d(B, f === 'ret', 134, 234);
  }
  // ---- שסתום השמן (OCV) ----
  const s = !p.oil ? 13 : f === 'hold' ? 0 : Math.max(-13, Math.min(13, -(p.duty - 50) * 0.45)); // הסולנואיד דוחף שמאלה, הקפיץ ימינה
  const x0 = 238, x1 = 370, yt = 190, yb = 222, L1 = 278 + s, L2 = 330 + s;
  const pr = p.oil ? 'ph-press' : 'ph-dry';
  o += pipe('M304 262 V222', pr) + (p.oil ? head(304, 246, 'u', 'ph-press') : '');
  const t1 = f === 'ret', t2 = f === 'adv';
  o += pipe('M248 252 V222', t1 ? 'ph-drain' : 'ph-dry') + pipe('M360 252 V222', t2 ? 'ph-drain' : 'ph-dry');
  if (t1) o += head(248, 250, 'd', 'ph-drain'); if (t2) o += head(360, 250, 'd', 'ph-drain');
  o += `<rect x="${x0}" y="${yt}" width="${x1 - x0}" height="${yb - yt}" class="ph-body"/>`;
  o += `<rect x="${n(L1)}" y="${yt + 2}" width="${L2 - L1}" height="${yb - yt - 4}" class="ph-fill ${pr}"/>`;
  o += `<rect x="${x0 + 1}" y="${yt + 2}" width="${n(L1 - x0 - 1)}" height="${yb - yt - 4}" class="ph-fill ${t1 ? 'ph-drain' : 'ph-dry'}"/><rect x="${n(L2)}" y="${yt + 2}" width="${n(x1 - 1 - L2)}" height="${yb - yt - 4}" class="ph-fill ${t2 ? 'ph-drain' : 'ph-dry'}"/>`;
  const sx = L1 - 9 - (x0 + 1); // הקפיץ, משמאל
  o += `<path d="M${x0 + 1} 206 ${Array.from({ length: 6 }, (_, i) => `L${n(x0 + 1 + (sx * (i + 0.5)) / 6)} ${i % 2 ? 214 : 198}`).join(' ')} L${n(L1 - 9)} 206" class="ph-spring"/>`;
  o += `<line x1="${n(L1)}" x2="${n(L2 + 42)}" y1="206" y2="206" class="ph-stem"/><rect x="${n(L1 - 9)}" y="${yt + 1}" width="18" height="${yb - yt - 2}" class="ph-land"/><rect x="${n(L2 - 9)}" y="${yt + 1}" width="18" height="${yb - yt - 2}" class="ph-land"/>`;
  // ---- הסולנואיד, והאות מהמחשב ----
  o += `<rect x="${x1}" y="184" width="42" height="44" rx="4" class="ph-sol${p.oil && p.duty > 0 ? ' on' : ''}"/><path d="M378 192V220M385 192V220M392 192V220M399 192V220M406 192V220" class="ph-coil"/>`;
  const du = p.oil ? p.duty : 0, w = 44;
  let d = 'M248 88'; for (let i = 0; i < 3; i++) { const a = 248 + i * w; d += du > 0 ? ` V64 H${n(a + (w * du) / 100)}${du < 100 ? ' V88' : ''} H${a + w}` : ` H${a + w}`; }
  o += `<rect x="236" y="26" width="176" height="72" rx="6" class="ph-ecu"/><text x="404" y="48" text-anchor="start" class="ph-t">מחשב: \u2066PWM ${du}%\u2069</text><path d="${d}" class="ph-wave"/><path d="M391 98V184" class="ph-wire"/>`;
  // ---- כיתובים ----
  o += `<text x="268" y="128" text-anchor="middle" class="ph-t">B איחור</text><text x="240" y="168" text-anchor="middle" class="ph-t">A הקדמה</text>`;
  o += `<text x="248" y="278" text-anchor="middle" class="ph-t">לאגן</text><text x="304" y="278" text-anchor="middle" class="ph-t ph-b">לחץ שמן</text><text x="360" y="278" text-anchor="middle" class="ph-t">לאגן</text>`;
  o += `<path d="M${pt(103, -32)} A103 103 0 0 1 ${pt(103, 14)}" class="ph-rot"/><path d="M0 -6L12 0L0 6Z" transform="translate(${pt(103, 14)}) rotate(16)" class="ph-rot-h"/><text x="112" y="22" text-anchor="middle" class="ph-t">כיוון הסיבוב</text>`;
  o += `<rect x="186" y="254" width="12" height="12" class="ph-house"/><text x="180" y="265" text-anchor="start" class="ph-t">בית, על השרשרת</text><rect x="186" y="275" width="12" height="12" class="ph-rotor"/><text x="180" y="286" text-anchor="start" class="ph-t">רוטור, על גל הזיזים</text>`;
  const sg = (v: number) => `\u2066${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}°\u2069`;
  o += `<text x="412" y="314" text-anchor="start" class="ph-t ph-state">${FLOW_TEXT[f]}</text>`;
  o += `<text x="412" y="336" text-anchor="start" class="ph-t">היניקה ${sg(Math.round(p.si))} בגל הארכובה, ${sg(Math.round(p.si * 5) / 10)} בגל הזיזים</text>`;
  return o;
}
