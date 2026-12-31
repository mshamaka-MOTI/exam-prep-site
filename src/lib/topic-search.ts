// חיפוש באינדקס הנושאים. בלי DOM ובלי Astro, כדי שאפשר יהיה לבדוק אותו (tests/topic-index.test.ts).
//
// איך מתאימים מילה: הכתיב מנורמל (גרשיים, מקף, אותיות סופיות, וו/יי), אות שימוש בתחילת מילה לא מפריעה
// ("הבלמים" = "בלמים"), וגם לא רבים ונסמך ("חיישני" = "חיישן"). אם אין תוצאה: שגיאת הקלדה אחת,
// הקלדה במקלדת אנגלית בטעות, ובסוף נושאים שמתאימים רק לחלק מהמילים.
import type { DBranch, DTopic, TopicData } from './topic-tree.ts';

const FINALS: Record<string, string> = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' };
export const normalize = (s: string) =>
  s.toLowerCase()
    .replace(/[\u0591-\u05bd\u05bf-\u05c7]/g, '') // ניקוד
    .replace(/["'׳״’`]/g, '')
    .replace(/[ךםןףץ]/g, (c) => FINALS[c])
    .replace(/וו/g, 'ו').replace(/יי/g, 'י')
    .replace(/[^\p{L}\p{N}.]+|\.(?!\d)/gu, ' ')
    .trim();

const STOP = new Set(['של', 'את', 'על', 'עמ', 'מה', 'זה', 'איכ', 'או', 'אני', 'כל', 'לי', 'עובד', 'עובדת', 'פועל', 'פועלת', 'ברכב', 'the', 'of', 'a', 'and', 'in'].map(normalize));
const words = (s: string) => normalize(s).split(/\s+/).filter(Boolean);
/** מילות החיפוש, בלי מילות קישור (אלא אם זה כל מה שהוקלד). */
export function queryWords(q: string): string[] {
  const all = words(q);
  const main = all.filter((w) => !STOP.has(w));
  return main.length ? main : all;
}

// מילים כלליות בשם של נושא: "מערכת ההצתה" היא התשובה המלאה ל"הצתה"
const GENERIC = new Set(['מערכת', 'מערכות', 'סוגי'].map(normalize));

const HE = /^[א-ת]/;
const unprefix = (w: string) => (w.length >= 4 && /^[הבלומשכ]/.test(w) ? w.slice(1) : '');
// חיישן, חיישנים, חיישני, חיישנית ← אותו גזע. רק למילים בעברית שנשארות עם 3 אותיות לפחות
const stem = (w: string) => {
  if (!HE.test(w)) return w.length > 3 ? w.replace(/s$/, '') : w;
  const m = w.replace(/(ימ|יות|ות|ית)$/, '');
  return m.length >= 3 ? m : w;
};
const root = (w: string) => { const s = stem(w); return HE.test(s) && s.length >= 4 ? s.replace(/[יהת]$/, '') : s; };

/** האם שתי מילים במרחק של עד max שינויים (אות חסרה, מיותרת, מוחלפת, או שתי אותיות שהתחלפו). */
export function near(a: string, b: string, max: number): boolean {
  if (Math.abs(a.length - b.length) > max) return false;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], prev2[j - 2] + 1);
    }
    prev2 = prev;
    prev = row;
  }
  return prev[b.length] <= max;
}

/** כמה המילה שהוקלדה (q) מתאימה למילה באינדקס (w): 0 עד 1. */
function hit(q: string, w: string, fuzzy: boolean): number {
  if (q === w) return 1;
  const qs = [q, unprefix(q)].filter(Boolean);
  const ws = [w, unprefix(w)].filter(Boolean);
  for (const a of qs) for (const b of ws) if (a === b) return 0.95;
  for (const a of qs) for (const b of ws) if (stem(a) === stem(b) && stem(a).length >= 3) return 0.9;
  for (const a of qs) for (const b of ws) if (root(a) === root(b) && root(a).length >= 3) return 0.8;
  if (q.length >= 2 && ws.some((b) => b.startsWith(q))) return 0.75; // באמצע הקלדה
  if (q.length >= 4 && w.includes(q)) return 0.45;
  if (fuzzy && q.length >= 4 && /\p{L}/u.test(q) && !/\d/.test(q)) {
    const max = q.length >= 8 ? 2 : 1;
    if (qs.some((a) => a.length >= 4 && ws.some((b) => b.length >= 3 && near(a, b, max)))) return 0.4;
  }
  return 0;
}

type Phrase = { w: string[]; weight: number; size: number };
type Doc = { topic: DTopic; branch: DBranch; phrases: Phrase[] };
export type Hit = { topic: DTopic; branch: DBranch; score: number; exact: boolean };
export type Result = {
  topics: Hit[]; // מחוץ לענפים שב־branches
  branches: DBranch[]; // ענפים ששמם הוא מה שהוקלד, למשל "היגוי"
  mode: 'match' | 'near' | 'some' | 'none'; // near: שגיאת הקלדה, some: רק חלק מהמילים
  asked: string; // מה שחיפשנו בפועל (אחרי תיקון מקלדת)
};

// מקלדת אנגלית במקום עברית: "ch,nho" ← "בלמים" כשהאותיות על אותו מקש
const KEYS: Record<string, string> = { t: 'א', c: 'ב', d: 'ג', s: 'ד', v: 'ה', u: 'ו', z: 'ז', j: 'ח', y: 'ט', h: 'י', f: 'כ', k: 'ל', n: 'מ', b: 'נ', x: 'ס', g: 'ע', p: 'פ', m: 'צ', e: 'ק', r: 'ר', a: 'ש', ',': 'ת', l: 'ך', o: 'ם', i: 'ן', ';': 'ף', '.': 'ץ' };
export const swapKeyboard = (q: string) => q.toLowerCase().replace(/[a-z,;.]/g, (c) => KEYS[c] ?? c);

export function makeSearch(data: TopicData) {
  const docs: Doc[] = data.branches.flatMap((branch) => branch.topics.map((topic) => ({
    topic,
    branch,
    phrases: [
      { w: words(topic.title), weight: 10 },
      // "ABS: מניעת נעילה" נמצא במלואו גם לפי החלק שלפני הנקודתיים
      ...topic.title.split(/[:(),]|\sו־/).filter((p) => p.trim() && p !== topic.title).map((p) => ({ w: words(p), weight: 10 })),
      ...(topic.syn ?? []).map((s) => ({ w: words(s), weight: 8 })),
      ...topic.at.map((a) => ({ w: words(a.text || data.lessons[a.id].title), weight: 3 })),
      { w: words(branch.title), weight: 2 },
    ].filter((p) => p.w.length).map((p) => ({ ...p, size: p.w.filter((w) => !GENERIC.has(w)).length || p.w.length })),
  })));

  // need: כמה מהמילים חייבות להימצא. 0 = הכי הרבה שאפשר
  const run = (qw: string[], exam: string, fuzzy: boolean, need: number): Hit[] => {
    let out: (Hit & { n: number })[] = [];
    for (const d of docs) {
      if (exam && !d.topic.exams.includes(exam)) continue;
      const best = qw.map(() => 0);
      let phrase = 0;
      let exact = false;
      for (const p of d.phrases) {
        const hits = qw.map((q) => Math.max(0, ...p.w.map((w) => hit(q, w, fuzzy))));
        hits.forEach((h, i) => (best[i] = Math.max(best[i], h * p.weight)));
        // כל המילים בביטוי אחד: ככל שהביטוי קצר יותר, ההתאמה טובה יותר
        if (hits.every((h) => h > 0)) {
          const tight = Math.min(1, qw.length / p.size);
          phrase = Math.max(phrase, tight * p.weight * Math.min(...hits));
          if (p.weight >= 8 && tight === 1 && Math.min(...hits) >= 0.9) exact = true;
        }
      }
      const n = best.filter((b) => b > 0).length;
      if (!n || n < need) continue;
      const lead = qw.every((q, i) => hit(q, d.phrases[0].w[i] ?? '', false) >= 0.8) ? 2 : 0; // שם הנושא מתחיל במה שהוקלד
      out.push({ topic: d.topic, branch: d.branch, exact, n, score: best.reduce((a, b) => a + b, 0) / qw.length + phrase * 2 + lead + (exact ? 5 : 0) });
    }
    if (!need) { const top = Math.max(0, ...out.map((h) => h.n)); out = out.filter((h) => h.n === top); }
    return out.sort((a, b) => b.score - a.score).map(({ n: _n, ...h }) => h);
  };

  const branchesOf = (qw: string[], exam: string) => {
    const same = (t: string, min: number) => { const w = words(t); return w.length === qw.length && qw.every((q, i) => hit(q, w[i], false) >= min); };
    const open = data.branches.filter((b) => b.topics.some((t) => !exam || t.exams.includes(exam)));
    const whole = open.filter((b) => same(b.title, 0.9));
    return whole.length ? whole : open.filter((b) => b.title.split(/,| ו(?=[א-ת])/).some((t) => same(t, 0.9)));
  };

  return (q: string, exam = ''): Result => {
    const attempt = (text: string): Result | null => {
      const qw = queryWords(text);
      if (!qw.length) return null;
      const branches = branchesOf(qw, exam);
      // הנושאים של הענף עצמו קודם, לפי הסדר שלהם באינדקס: "בלמים" מתחיל במערכת הבלמים ולא ב"נוזל בלמים"
      const hits = run(qw, exam, false, qw.length).filter((h) => !branches.includes(h.branch));
      return hits.length || branches.length ? { topics: hits, branches, mode: 'match', asked: text } : null;
    };
    const none: Result = { topics: [], branches: [], mode: 'none', asked: q };
    if (!queryWords(q).length) return none;
    const direct = attempt(q) ?? (/[a-z]/i.test(q) && !/[א-ת]/.test(q) ? attempt(swapKeyboard(q)) : null);
    if (direct) return direct;
    const qw = queryWords(q);
    const fuzzy = run(qw, exam, true, qw.length);
    if (fuzzy.length) return { ...none, topics: fuzzy, mode: 'near' };
    if (qw.length > 1) {
      const some = run(qw, exam, false, 0);
      if (some.length) return { ...none, topics: some, mode: 'some' };
    }
    return none;
  };
}
