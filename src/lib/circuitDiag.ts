// מודל חשמלי למעבדת "אבחון במעגל חשמלי" (CircuitDiagLab): פתרון צמתים (חוק קירכהוף)
// ומעגלים ד–ו: מאוורר בשתי מהירויות, חלון חשמלי עם שני ממסרים מחליפים, ופנסי בלם עם הזנה חוזרת.
// כל ההתנגדויות להמחשה בלבד (המנוע מיוצג כנגד קבוע, חוטי הלהט בהתנגדות של נורה חמה).

export type R = [string, string, number];
export const OPEN = 1e9;
export const EMF = 12.6;

// מטריצת מוליכויות, צמתים קבועים (מקורות מתח) וחילוץ גאוס עם בחירת ציר
export function solve(fixed: Record<string, number>, rs: R[]): Record<string, number> {
  const names = [...new Set(rs.flatMap(([a, b]) => [a, b]))].filter((n) => !(n in fixed));
  const ix = new Map(names.map((n, i) => [n, i]));
  const n = names.length;
  const G = Array.from({ length: n }, () => new Array(n + 1).fill(0));
  for (const [a, b, r] of rs) {
    const g = 1 / r;
    const ia = ix.get(a), ib = ix.get(b);
    if (ia !== undefined) { G[ia][ia] += g; if (ib !== undefined) G[ia][ib] -= g; else G[ia][n] += g * fixed[b]; }
    if (ib !== undefined) { G[ib][ib] += g; if (ia !== undefined) G[ib][ia] -= g; else G[ib][n] += g * fixed[a]; }
  }
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(G[r][c]) > Math.abs(G[p][c])) p = r;
    [G[c], G[p]] = [G[p], G[c]];
    for (let r = 0; r < n; r++) {
      if (r === c || !G[r][c]) continue;
      const f = G[r][c] / G[c][c];
      for (let k = c; k <= n; k++) G[r][k] -= f * G[c][k];
    }
  }
  const v: Record<string, number> = { ...fixed };
  names.forEach((nm, i) => (v[nm] = G[i][n] / G[i][i]));
  return v;
}

const COIL = 80; // סליל ממסר (עשרות עד מאות אוהם)
const ECU_ON = 0.2; // טרנזיסטור במחשב שמאריק את 85

// ---- ד. מאוורר רדיאטור בשתי מהירויות ----
// K1 → נגד טורי R1 → מאוורר (מהירות נמוכה). K2 עוקף את R1 (מהירות גבוהה). המחשב מאריק את 85 של כל ממסר.
export type FanFault = '' | 'rs' | 'k1' | 'k2' | 'k2w' | 'gnd';
export type FanIn = { speed: 0 | 1 | 2; fault: FanFault; rs: number; rm: number };
export const FAN_DEF = { rs: 0.4, rm: 0.6 };
export const fanCoils = (i: Pick<FanIn, 'speed' | 'fault'>) => ({
  k1: i.speed === 1, // הסליל נמשך (קליק)
  k2: i.speed === 2 || i.fault === 'k2w',
});
export function solveFan(i: FanIn) {
  const c = fanCoils(i);
  const k2closed = c.k2 || i.fault === 'k2';
  return solve({ EMF, GND: 0 }, [
    ['EMF', 'Bp', 0.01], ['Bp', 'F2b', 0.004],
    ['F2b', 'K1_86', 0.02], ['K1_86', 'K1_85', COIL], ['K1_85', 'E1', 0.05], ['E1', 'GND', i.speed === 1 ? ECU_ON : OPEN],
    ['F2b', 'K2_86', 0.02], ['K2_86', 'K2_85', COIL], ['K2_85', 'E2', 0.05],
    ['E2', 'GND', i.fault === 'k2w' ? 0.3 : i.speed === 2 ? ECU_ON : OPEN],
    ['F2b', 'K1_30', 0.003], ['K1_30', 'K1_87', c.k1 && i.fault !== 'k1' ? 0.005 : OPEN],
    ['K1_87', 'Ra', 0.003], ['Ra', 'Rb', i.fault === 'rs' ? OPEN : i.rs], ['Rb', 'Mp', 0.006],
    ['F2b', 'K2_30', 0.003], ['K2_30', 'K2_87', k2closed ? 0.005 : OPEN], ['K2_87', 'Mp', 0.006],
    ['Mp', 'Mn', i.rm], ['Mn', 'G2', 0.005], ['G2', 'GND', i.fault === 'gnd' ? 0.3 : 0.004],
  ]);
}
// מחלק מתח אידאלי (בלי חוטים): המתח על המאוורר במהירות נמוכה
export const fanLowIdeal = (rs: number, rm: number) => (EMF * rm) / (rs + rm);
export const fanSpeed = (u: number): 'stop' | 'slow' | 'fast' => (u > 10.5 ? 'fast' : u > 3 ? 'slow' : 'stop');

// ---- ה. חלון חשמלי: שני ממסרים מחליפים ----
// במנוחה ה־30 (המשותף) של שני הממסרים על 87a = הארקה. K3 מופעל: MA מקבל +, החלון עולה. K4 מופעל: MB מקבל +, החלון יורד.
export type WinFault = '' | 'k3w' | 'k4nc' | 'k3coil' | 'mopen' | 'gnd';
export type WinDir = '' | 'up' | 'down';
export const WIN_RM = 1.5;
export const winCoils = (dir: WinDir, fault: WinFault) => ({ k3: dir === 'up' && fault !== 'k3coil', k4: dir === 'down' });
export function solveWin(dir: WinDir, fault: WinFault) {
  const c = winCoils(dir, fault);
  const R = 0.005;
  return solve({ EMF, GND: 0 }, [
    ['EMF', 'Bp', 0.01], ['Bp', 'FEED', 0.008], ['FEED', 'K3_87', 0.005], ['FEED', 'K4_87', 0.005],
    ['K3c', 'K3_87', c.k3 ? (fault === 'k3w' ? OPEN : R) : OPEN], ['K3c', 'K3_87a', c.k3 ? OPEN : R],
    ['K4c', 'K4_87', c.k4 ? R : OPEN], ['K4c', 'K4_87a', c.k4 ? OPEN : fault === 'k4nc' ? OPEN : R],
    ['K3c', 'MA', 0.008], ['MA', 'MB', fault === 'mopen' ? OPEN : WIN_RM], ['MB', 'K4c', 0.008],
    ['K3_87a', 'GJ', 0.006], ['K4_87a', 'GJ', 0.006], ['GJ', 'G3', 0.004], ['G3', 'GND', fault === 'gnd' ? 1 : 0.004],
  ]);
}
// המתח שמניע את המנוע (מנוע פתוח: יש מתח על ההדקים, אבל אין זרם ואין תנועה)
export const winDrive = (v: Record<string, number>, fault: WinFault) => (fault === 'mopen' ? 0 : v.MA - v.MB);
// תנועת החלון לפי המתח על המנוע: חיובי = עולה
export const winMove = (u: number): 'up' | 'down' | 'slowup' | 'slowdown' | 'stop' =>
  u > 10 ? 'up' : u < -10 ? 'down' : u > 3 ? 'slowup' : u < -3 ? 'slowdown' : 'stop';

// ---- ו. פנסים אחוריים: נורה כפולה (בלם 21W + אורות 5W) עם הארקה משותפת ----
export type LampFault = '' | 'gl' | 'gr' | 'bl';
export const BRAKE_R = (12 * 12) / 21; // ≈ 6.86 Ω, חוט בלם חם
export const TAIL_R = (12 * 12) / 5; // 28.8 Ω, חוט אורות חם
export const RG_BAD = 20; // הארקה חלודה (להמחשה)
export function solveLamps(brake: boolean, lights: boolean, fault: LampFault) {
  return solve({ EMF, GND: 0 }, [
    ['EMF', 'Bp', 0.01], ['Bp', 'F4b', 0.008],
    ['F4b', 'S2a', 0.004], ['S2a', 'S2b', brake ? 0.006 : OPEN], ['S2b', 'BJ', 0.01], ['BJ', 'BL', 0.01], ['BJ', 'BR', 0.01],
    ['F4b', 'S3a', 0.004], ['S3a', 'S3b', lights ? 0.006 : OPEN], ['S3b', 'TJ', 0.02], ['TJ', 'TL', 0.01], ['TJ', 'TR', 0.01],
    ['BL', 'NL', fault === 'bl' ? OPEN : BRAKE_R], ['TL', 'NL', TAIL_R], ['BR', 'NR', BRAKE_R], ['TR', 'NR', TAIL_R],
    ['NL', 'GL', 0.005], ['GL', 'GND', fault === 'gl' ? RG_BAD : 0.004],
    ['NR', 'GR', 0.005], ['GR', 'GND', fault === 'gr' ? RG_BAD : 0.004],
  ]);
}
// הספק בכל חוט להט (W) וזרם (A, חיובי = מהפלוס אל הנקודה המשותפת)
export function lampPower(v: Record<string, number>, fault: LampFault) {
  const p = (a: string, b: string, r: number) => ((v[a] - v[b]) ** 2) / r;
  return {
    bl: fault === 'bl' ? 0 : p('BL', 'NL', BRAKE_R), tl: p('TL', 'NL', TAIL_R),
    br: p('BR', 'NR', BRAKE_R), tr: p('TR', 'NR', TAIL_R),
    iTL: (v.TL - v.NL) / TAIL_R, iTR: (v.TR - v.NR) / TAIL_R,
  };
}
