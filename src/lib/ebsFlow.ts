// מודל למעבדה ebs-flow: EBS במשאית, מצב רגיל מול גיבוי פנאומטי. בלי DOM.
// עובדות מהשיעור 737911/air-brakes-ebs: הפקודה בחשמל והאנרגיה באוויר; בתקלה חשמלית (נתיך, יחידה) גיבוי פנאומטי:
// בלימה באוויר בלבד, בלי ABS, בלי חלוקה לפי עומס, תגובה איטית יותר, נורית תקלה. שסתום גיבוי חוסם את מעגל
// הגיבוי לסרן האחורי כל זמן שה־EBS תקין. דחיפת לחץ של כ־2 bar לקו הצהוב בתחילת הבלימה. השוואת בלאי עד 0.5 bar.
// קו אספקה (אדום) שנקרע: הנגרר נבלם אוטומטית. לחץ עבודה במכלים כ־8 bar.
// להמחשה בלבד (לא מהשיעור): לחצי הבלימה המרביים בכל מעגל, משך דחיפת הלחץ, קבועי הזמן, והפקטור של תקלת מודולטור.

export type Circuit = 'f' | 'r' | 't';
export type Fault = 'none' | 'fuse' | 'ecu' | 'supply' | `mod-${Circuit}` | `sens-${Circuit}`;
export type Load = 'empty' | 'loaded';

export const P_TANK = 8; // bar, לחץ עבודה (השיעור: ניתוק הווסת בערך 8 bar)
export const PRE_BAR = 2; // bar, דחיפת הלחץ לקו הצהוב (השיעור)
export const WEAR_MAX = 0.5; // bar, הפרש מרבי בהשוואת בלאי (השיעור)
// להמחשה:
export const P_MAX = { f: 6, rLoaded: 6.5, rEmpty: 3, t: 6 };
export const PRE_S = 0.4; // שניות של דחיפת הלחץ
export const GENTLE = 0.6; // עד כאן "בלימה רגילה" שבה עובדת השוואת הבלאי
export const TAU = { ebs: 0.12, backup: 0.6 }; // שניות, קצב עליית הלחץ בתאים
export const MOD_FAULT = 0.35; // מודולטור תקול מגיע רק לחלק מהלחץ הרצוי

export type In = { pedal: number; load: Load; fault: Fault; worn?: 'none' | 'f' | 'r'; t?: number };
export type P3 = Record<Circuit, number>;
export type Out = {
  mode: 'ebs' | 'backup';
  lamp: boolean;
  abs: boolean;
  loadSplit: boolean;
  backupValveOpen: boolean;
  desired: P3 | null; // מה שהיחידה מבקשת (בסורק). null = אין יחידה פעילה
  actual: P3; // הלחץ האמיתי בתאים (מד לחץ בנקודת הבדיקה)
  scanner: P3 | null; // מה שחיישני הלחץ מדווחים לסורק
  pre: boolean; // דחיפת הלחץ לנגרר פעילה
  trailerAuto: boolean; // הנגרר נבלם לבד מהמכל שלו
  wear: number; // הפרש השוואת הבלאי שהוחל (bar)
  tau: number;
};

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const r2 = (x: number) => Math.round(x * 100) / 100;

export function ebs(i: In): Out {
  const pedal = clamp(i.pedal);
  const t = i.t ?? 10;
  const f = i.fault;
  const backup = f === 'fuse' || f === 'ecu';
  if (backup) {
    // אוויר בלבד מהדוושה: אין וסת לפי עומס, אז הסרן האחורי מקבל לחץ כמו במשאית עמוסה גם כשהיא ריקה
    const p: P3 = { f: r2(pedal * P_MAX.f), r: r2(pedal * P_MAX.rLoaded), t: r2(pedal * P_MAX.t) };
    return { mode: 'backup', lamp: true, abs: false, loadSplit: false, backupValveOpen: true, desired: null, actual: p, scanner: null, pre: false, trailerAuto: false, wear: 0, tau: TAU.backup };
  }
  const rMax = i.load === 'loaded' ? P_MAX.rLoaded : P_MAX.rEmpty;
  const d: P3 = { f: pedal * P_MAX.f, r: pedal * rMax, t: pedal * P_MAX.t };
  const pre = pedal > 0 && t < PRE_S;
  if (pre) d.t = Math.max(d.t, PRE_BAR);
  // השוואת בלאי: רק בבלימה רגילה. הבלם השחוק מקבל פחות, השני יותר, הפרש עד 0.5 bar
  let wear = 0;
  if (i.worn && i.worn !== 'none' && pedal > 0 && pedal <= GENTLE) {
    const h = WEAR_MAX / 2;
    const worn = i.worn, other: Circuit = worn === 'f' ? 'r' : 'f';
    const cut = Math.min(h, d[worn]);
    d[worn] -= cut; d[other] += cut;
    wear = 2 * cut;
  }
  const desired: P3 = { f: r2(d.f), r: r2(d.r), t: r2(d.t) };
  const actual: P3 = { ...desired };
  const scanner: P3 = { ...desired };
  if (f.startsWith('mod-')) {
    const c = f.slice(4) as Circuit;
    actual[c] = r2(desired[c] * MOD_FAULT);
    scanner[c] = actual[c];
  } else if (f.startsWith('sens-')) {
    const c = f.slice(5) as Circuit;
    scanner[c] = r2(desired[c] * MOD_FAULT); // החיישן מדווח פחות ממה שיש באמת
  }
  return {
    mode: 'ebs', lamp: false, abs: true, loadSplit: true, backupValveOpen: false,
    desired, actual, scanner, pre, trailerAuto: f === 'supply', wear, tau: TAU.ebs,
  };
}

/** עליית לחץ הדרגתית לקראת היעד (קבוע זמן tau). */
export const approach = (p: number, target: number, dt: number, tau: number) => target + (p - target) * Math.exp(-dt / Math.max(tau, 1e-6));

/** ההפרש בין הרצוי לבפועל בסורק, לכל מעגל. מעגל עם הפרש גדול מ־0.3 bar נחשב חשוד (להמחשה). */
export function suspect(o: Out): Circuit[] {
  if (!o.desired) return [];
  const out: Circuit[] = [];
  (['f', 'r', 't'] as Circuit[]).forEach((c) => {
    const gauge = o.actual[c], scan = o.scanner![c], want = o.desired![c];
    if (Math.abs(want - scan) > 0.3 || Math.abs(gauge - scan) > 0.3) out.push(c);
  });
  return out;
}
