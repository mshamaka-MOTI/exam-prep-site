// התרשים השטוח של הממסרה הפלנטרית (Planetary3dLab.astro): מצב אחד ⟵ מהירויות, תפקידים, משוואת ויליס ומשפט הסבר.
// החשבון עצמו מגיע מהמודל (planetary-math.js), כדי שהתרשים והמודל יראו תמיד אותם מספרים.
import { Z, MEMBERS, stateOf, ths } from '../../public/labs/planetary-3d/js/planetary-math.js';

export type Member = 's' | 'c' | 'r';
export type Third = 'held' | 'free' | 'locked';
export type Pick = { mode: 'gear'; input: Member; output: Member; third: Third; rpm: number } | { mode: 'ths'; mg1: number; off: boolean; rpm: number };
type Role = { t: string; c: 'in' | 'out' | 'held' | 'free' | 'lock' | 'mg' };
/** n: סל"ד. spin: סיבוב המזל סביב הפין. flow: ההספק נכנס לממסרה (in) או יוצא ממנה (out). eq / i: המשוואה והיחס (HTML ממספרים בלבד). */
export type View = { n: Record<Member, number>; spin: number; held: Member | ''; lock: boolean; role: Record<Member, Role>; flow: Record<Member, 'in' | 'out' | ''>; eq: string; i: string; text: string };

/** שש הבחירות של הכפתורים, כמו PRESETS ב־planetary3d.js */
export const MODES: { b: string; p: Pick }[] = [
  { b: 'הפחתה גדולה', p: { mode: 'gear', input: 's', output: 'c', third: 'held', rpm: 1000 } },
  { b: 'הילוך מהיר', p: { mode: 'gear', input: 'c', output: 'r', third: 'held', rpm: 1000 } },
  { b: 'אחורי', p: { mode: 'gear', input: 's', output: 'r', third: 'held', rpm: 1000 } },
  { b: 'ישיר', p: { mode: 'gear', input: 's', output: 'c', third: 'locked', rpm: 1000 } },
  { b: 'סרק', p: { mode: 'gear', input: 's', output: 'c', third: 'free', rpm: 1000 } },
  { b: 'היברידי (THS)', p: { mode: 'ths', mg1: 1000, off: false, rpm: 2000 } },
];

const L = (x: string) => `\u2066${x}\u2069`; // מספר בתוך טקסט עברי
const num = (x: number, d = 0) => { const v = Math.abs(x) < 0.5 * 10 ** -d ? 0 : x; return (v < 0 ? '−' : '') + Math.abs(v).toLocaleString('en-US', { maximumFractionDigits: d }); };
export const rpm = (x: number) => `${L(num(x))} סל"ד`;
const par = (x: number) => (Math.round(x) < 0 ? `(${num(x)})` : num(x)); // שלילי בתוך משוואה: בסוגריים
const eqs = (exact: boolean) => (exact ? '=' : '≈');
const whole = (x: number) => Math.abs(x - Math.round(x)) < 1e-6;

const NAME = { s: 'השמש', c: 'הנושא', r: 'הטבעת' };
const g = (k: Member, male: string, female: string) => (k === 'c' ? male : female); // הנושא זכר, השמש והטבעת נקבה
/** היחס ממספרי השיניים, כמו שכותבים בבחינה. המפתח: בלום:כניסה */
const BY_TEETH: Record<string, string> = {
  'r:s': `1 + ${Z.r}/${Z.s}`, 's:r': `1 + ${Z.s}/${Z.r}`, 's:c': `${Z.r}/${Z.s + Z.r}`, 'r:c': `${Z.s}/${Z.s + Z.r}`, 'c:s': `−${Z.r}/${Z.s}`, 'c:r': `−${Z.s}/${Z.r}`,
};

export function view(p: Pick): View {
  const gear = p.mode === 'gear';
  const st = gear ? stateOf(p.input, p.output, p.third, p.rpm) : null;
  const n = (st ? st.n : ths(p.mode === 'ths' && p.off ? 0 : p.rpm, p.mode === 'ths' ? p.mg1 : 0)) as Record<Member, number>;
  const spin = -(Z.s / Z.p) * (n.s - n.c);
  const exact = (MEMBERS as Member[]).every((k) => whole(n[k]));
  const eq = `${par(n.s)}·${Z.s} + ${par(n.r)}·${Z.r} ${eqs(exact)} ${par(n.c)}·${Z.s + Z.r}`;
  const flow: View['flow'] = { s: '', c: '', r: '' };
  const sub = (k: Member) => `n<sub>${k}</sub>`;

  if (p.mode === 'ths') {
    const on = !p.off, still = (x: number) => Math.abs(x) < 20;
    if (on) { flow.c = 'in'; flow.s = still(n.s) ? '' : n.s > 0 ? 'out' : 'in'; flow.r = still(n.r) ? '' : 'out'; }
    return {
      n, spin, held: '', lock: false, flow, eq,
      role: { s: { t: 'MG1', c: 'mg' }, c: on ? { t: 'מנוע בעירה', c: 'in' } : { t: 'מנוע כבוי', c: 'free' }, r: { t: 'MG2 וגלגלים', c: 'out' } },
      i: `n<sub>r</sub> = (${num(n.c)}·${Z.s + Z.r} − ${par(n.s)}·${Z.s}) / ${Z.r} ${eqs(whole(n.r))} ${num(n.r)}`,
      text: !on ? (still(n.s) ? 'מנוע הבעירה כבוי והרכב עומד. שום אלמנט לא מסתובב.' : 'מנוע הבעירה כבוי והנושא עומד. \u2066MG2\u2069 מניע את הגלגלים ישירות, והשמש מסתובבת הפוך לטבעת.')
        : still(n.r) ? 'הרכב עומד. סיבוב המנוע עובר מהנושא לשמש, ו־\u2066MG1\u2069 מייצר חשמל.'
          : still(n.s) ? 'המנוע מניע את הנושא. \u2066MG1\u2069 מחזיק את השמש במקום, וכל ההספק עובר לטבעת ולגלגלים.'
            : n.s < 0 ? 'המנוע מניע את הנושא, ו־\u2066MG1\u2069 שעל השמש פועל כמנוע ומוסיף הספק. הטבעת מניעה את הגלגלים.'
              : 'המנוע מניע את הנושא, וההספק מתחלק: חלק לטבעת ולגלגלים, וחלק ל־\u2066MG1\u2069 שעל השמש. היחס משתנה לפי המהירות של \u2066MG1\u2069.',
    };
  }
  const { input: a, output: b, third } = p, o = st!.other as Member, ratio = st!.ratio as number | null;
  const role = { [a]: { t: 'כניסה', c: 'in' }, [b]: { t: 'יציאה', c: 'out' } } as View['role'];
  role[o] = third === 'held' ? { t: g(o, 'בלום', 'בלומה'), c: 'held' } : third === 'locked' ? { t: g(o, 'נעול', 'נעולה'), c: 'lock' } : { t: g(o, 'חופשי', 'חופשית'), c: 'free' };
  if (third !== 'free') { flow[a] = 'in'; flow[b] = 'out'; }
  const two = Number((ratio ?? 0).toFixed(2));
  const i = third === 'free' ? 'i: <bdi dir="rtl">אין (לא עובר מומנט)</bdi>'
    : `i = ${sub(a)} / ${sub(b)} = ${third === 'locked' ? '1' : `${BY_TEETH[`${o}:${a}`]} ${eqs(Math.abs(two - ratio!) < 1e-9)} ${num(ratio!, 2)}`}`;
  const r = ratio ?? 0;
  const kind = r < 0 ? 'אחורי' : r > 2 ? 'הפחתה גדולה' : r > 1 ? 'הפחתה קטנה' : 'הילוך מהיר';
  const text = third === 'locked' ? 'מצמד נועל שני אלמנטים זה לזה. הכול מסתובב יחד באותה מהירות: הילוך ישיר.'
    : third === 'free' ? `שום אלמנט לא בלום. ${NAME[b]} ${g(b, 'עומד', 'עומדת')} בגלל העומס, ${NAME[o]} ${g(o, 'מסתובב חופשי', 'מסתובבת חופשי')}, ולא עובר מומנט: סרק.`
      : `${NAME[o]} ${g(o, 'בלום', 'בלומה')} ו${NAME[a]} ${g(a, 'מניע', 'מניעה')}. ${NAME[b]} ${g(b, 'מסתובב', 'מסתובבת')} ${Math.abs(r) > 1 ? 'לאט' : 'מהר'} יותר ו${r < 0 ? 'בכיוון הפוך' : 'באותו כיוון'}: ${kind}.`;
  return { n, spin, held: third === 'held' ? o : '', lock: third === 'locked', role, flow, eq, i, text };
}
