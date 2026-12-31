// בונה את אינדקס הנושאים מהעץ (src/data/topic-index.ts) ומהתוכן של האתר: לכל נושא, לאן הולכים ומה מתרגלים.
// בלי Astro, כדי שאפשר יהיה לבדוק אותו. הדף /topics/ והקובץ /topics/index.json מעבירים לכאן את האוספים.
import { parseCur, OTHER_BRANCH, type IndexBranch, type IndexTopic } from '../data/topic-index.ts';

export type LessonIn = { id: string; title: string; exam: string; headings: { slug: string; text: string }[] };
export type LabIn = { id: string; title: string; topics: string[] }; // topics: השיעורים שבהם המעבדה מופיעה, לפי סדר השאלונים
export type QuestionIn = { id: string; topic: string; exam: string; title: string; stem: string }; // stem: נוסח השאלה, בלי הפתרון

export type DAt = { id: string; slug?: string; text?: string }; // שיעור, או כותרת בתוך שיעור
export type DTopic = {
  id: string; title: string; syn?: string[]; exams: string[]; cur?: string[];
  at: DAt[]; labs?: { id: string; in: string[] }[];
  q?: number[]; // מקומות ב־questions: שאלות על הנושא עצמו
  all?: [lesson: string, n: number][]; // התרגול של שיעורים שלמים
};
export type DBranch = { id: string; title: string; blurb: string; topics: DTopic[] };
export type TopicData = {
  exams: Record<string, string>;
  lessons: Record<string, { title: string; exam: string }>;
  labs: Record<string, string>;
  questions: [id: string, title: string, lesson: string][];
  branches: DBranch[];
};

/** מתחת למספר הזה מציעים גם את התרגול של השיעור כולו. */
const FEW = 5;
const plain = (s: string) => s.replace(/[*`$]/g, '').replace(/\s+/g, ' ').trim();
// Astro מחליף מירכאות ומקפים בכותרות ("משור" ← “משור”), ולכן משווים רק אותיות וספרות
const letters = (s: string) => s.replace(/[^\p{L}\p{N}]/gu, '');
/** 'שאלון/שיעור > כותרת' ← השיעור והכותרת */
export const splitAt = (at: string): [lesson: string, heading: string] => {
  const i = at.indexOf(' > ');
  return i < 0 ? [at, ''] : [at.slice(0, i), at.slice(i + 3)];
};

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** מילות השאלה (שדה q) כביטוי אחד: תחילת מילה, אולי אחרי אותיות שימוש. רווח בסוף = סוף מילה. */
export function questionPattern(q: string[]): RegExp {
  const parts = q.map((w) => {
    const latin = /^[\x20-\x7e]+$/.test(w) && /[a-z]/i.test(w);
    const core = esc(w.trimEnd()).replace(/[־\- ]/g, '[־\\- ]');
    // קיצור באנגלית הוא מילה שלמה (LIN ולא LINE). אחרי ספרה מותר המשך: R134a, P0301
    return core + (latin ? (/\d$/.test(w) ? '' : '(?![a-zA-Z])') : w.endsWith(' ') ? '(?![א-ת])' : '');
  });
  return new RegExp(`(?<![א-תa-zA-Z0-9])[והבלמשכ]{0,3}[־\\-]?(?:${parts.join('|')})`);
}

export function buildTopicData(input: {
  index: IndexBranch[];
  exams: { code: string; name: string }[]; // לפי הסדר באתר
  lessons: LessonIn[];
  labs: LabIn[];
  questions: QuestionIn[];
  warn?: (msg: string) => void;
}): TopicData {
  const { index, exams, lessons, labs, questions, warn = () => {} } = input;
  const rank = new Map(exams.map((e, i) => [e.code, i]));
  const byExam = <T extends { exam: string }>(a: T, b: T) => rank.get(a.exam)! - rank.get(b.exam)!;
  const lesson = new Map(lessons.map((l) => [l.id, l]));
  const lab = new Map(labs.map((l) => [l.id, l]));
  const perLesson = new Map<string, number>();
  for (const q of questions) perLesson.set(q.topic, (perLesson.get(q.topic) ?? 0) + 1);
  const known = questions.filter((q) => rank.has(q.exam)).sort(byExam);
  const qIndex = new Map<string, number>();
  const qList: TopicData['questions'] = [];
  const ref = (q: QuestionIn) => {
    if (!qIndex.has(q.id)) { qIndex.set(q.id, qList.length); qList.push([q.id, plain(q.title), q.topic]); }
    return qIndex.get(q.id)!;
  };
  const usedLessons = new Set<string>();
  const usedLabs = new Set<string>();

  const resolve = (t: IndexTopic): DTopic | null => {
    const at: DAt[] = [];
    for (const a of t.at) {
      const [id, heading] = splitAt(a);
      const l = lesson.get(id);
      if (!l) { warn(`${t.id}: אין שיעור ${id}`); continue; }
      usedLessons.add(id);
      const h = heading ? l.headings.find((x) => letters(x.text) === letters(heading)) : undefined;
      // כותרת ששונתה בשיעור: הקישור ממשיך לעבוד ופותח את השיעור מההתחלה
      if (heading && !h) warn(`${t.id}: אין כותרת "${heading}" בשיעור ${id}`);
      at.push(h ? { id, slug: h.slug, text: heading } : { id });
    }
    const here = new Set(at.map((a) => a.id));
    const tl = (t.labs ?? []).flatMap((id) => {
      const l = lab.get(id);
      if (!l) { warn(`${t.id}: אין מעבדה ${id}`); return []; }
      usedLabs.add(id);
      // שיעור אחד לכל שאלון, ומעדיפים שיעור שהנושא נלמד בו
      const best = new Map<string, string>();
      for (const x of [...l.topics].sort((a, b) => Number(here.has(b)) - Number(here.has(a)))) {
        const e = lesson.get(x)?.exam;
        if (e && !best.has(e)) best.set(e, x);
      }
      return [{ id, in: [...best.values()].sort((a, b) => byExam(lesson.get(a)!, lesson.get(b)!)) }];
    });
    if (!at.length && !tl.length) return null;
    let q: QuestionIn[] = [];
    if (t.q) {
      const re = questionPattern(t.q);
      // בכותרת השאלה: בכל השאלונים. בנוסח: רק בשיעורים של הנושא
      q = known.filter((x) => re.test(x.title) || (here.has(x.topic) && re.test(x.stem)));
    }
    // מעט שאלות על הנושא עצמו: מציעים גם את התרגול של השיעורים שלו
    const all = (q.length >= FEW ? [] : [...here]).filter((id) => perLesson.get(id)).map((id): [string, number] => [id, perLesson.get(id)!]);
    const codes = new Set([...at.map((a) => lesson.get(a.id)!.exam), ...tl.flatMap((l) => l.in.map((x) => lesson.get(x)!.exam)), ...q.map((x) => x.exam)]);
    return {
      id: t.id, title: t.title, at,
      ...(t.syn ? { syn: t.syn.split('|') } : {}),
      exams: exams.map((e) => e.code).filter((c) => codes.has(c)),
      ...(t.cur?.length ? { cur: curLines(t.cur) } : {}),
      ...(tl.length ? { labs: tl } : {}),
      ...(q.length ? { q: q.map(ref) } : {}),
      ...(all.length ? { all } : {}),
    };
  };

  const branches = index.map((b): DBranch => ({ id: b.id, title: b.title, blurb: b.blurb, topics: b.topics.map(resolve).filter((t): t is DTopic => !!t) }));
  // מה שנוסף לאתר ועוד לא שובץ בעץ
  const rest: IndexTopic[] = [
    ...lessons.filter((l) => !usedLessons.has(l.id)).map((l) => ({ id: 'l-' + l.id.replace('/', '-'), title: l.title, at: [l.id] })),
    ...labs.filter((l) => !usedLabs.has(l.id) && l.topics.length).map((l) => ({ id: 'lab-' + l.id, title: l.title, at: l.topics.slice(0, 1), labs: [l.id] })),
  ];
  if (rest.length) branches.push({ ...OTHER_BRANCH, topics: rest.map(resolve).filter((t): t is DTopic => !!t) });

  return {
    exams: Object.fromEntries(exams.map((e) => [e.code, e.name])),
    lessons: Object.fromEntries(lessons.map((l) => [l.id, { title: l.title, exam: l.exam }])),
    labs: Object.fromEntries(labs.map((l) => [l.id, l.title.replace(/^התנסות:\s*/, '')])),
    questions: qList,
    branches: branches.filter((b) => b.topics.length),
  };
}

/** ['mE:14', 'mE:20', 'a14e:1.6'] ← שורה לכל קורס: 'מה"ט, הנדסאי רכב: תורת המנוע, פרקים 14, 20' */
export function curLines(cur: string[]): string[] {
  const by = new Map<string, { head: string; unit: string; n: string[] }>();
  for (const c of cur) {
    const s = parseCur(c);
    const g = by.get(s.key) ?? { head: `${s.group}: ${s.course}`, unit: s.unit, n: [] };
    g.n.push(s.n);
    by.set(s.key, g);
  }
  const many = { פרק: 'פרקים', סעיף: 'סעיפים' } as Record<string, string>;
  return [...by.values()].map((g) => `${g.head}, ${g.n.length > 1 || g.n[0].includes('–') ? many[g.unit] : g.unit} ${g.n.join(', ')}`);
}
