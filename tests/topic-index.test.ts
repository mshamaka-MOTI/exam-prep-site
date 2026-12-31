// אינדקס הנושאים (/topics/): כל הפניה קיימת, כל שיעור ומעבדה משובצים, והחיפוש מוצא מה שסטודנט מקליד
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { TOPIC_INDEX, SOURCES } from '../src/data/topic-index.ts';
import { buildTopicData, questionPattern, splitAt, curLines, type LessonIn, type LabIn, type QuestionIn } from '../src/lib/topic-tree.ts';
import { makeSearch, normalize, near, swapKeyboard } from '../src/lib/topic-search.ts';
import { exams as all } from '../src/data/exams.ts';
import { HELD_QUESTIONS } from '../src/data/held-questions.ts';

const exams = all.filter((e) => e.active);
const dir = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? dir(path.join(d, e.name)) : e.name.endsWith('.md') ? [path.join(d, e.name)] : []));
const str = (s = '') => (s.trim().startsWith('"') ? JSON.parse(s) : s.trim());
const field = (fm: string, k: string) => str(fm.match(new RegExp(`^${k}:\\s*(.*)$`, 'm'))?.[1]);
const read = (root: string) => dir(root).map((f) => {
  const s = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
  const fm = s.match(/^---\n([\s\S]*?)\n---/)![1];
  return { id: path.relative(root, f).split(path.sep).join('/').replace(/\.md$/, ''), fm, body: s.slice(fm.length + 8) };
});
const plain = (s: string) => s.replace(/[*`$]/g, '').replace(/\s+/g, ' ').trim();
const topics = read('src/content/topics').filter((t) => !/^draft:\s*true/m.test(t.fm));
const lessons: LessonIn[] = topics.map((t) => ({
  id: t.id, title: field(t.fm, 'title'), exam: field(t.fm, 'exam'),
  headings: [...t.body.matchAll(/^#{2,4} (.+)$/gm)].map((m, i) => ({ text: plain(m[1]), slug: 'h' + i })),
}));
const labsOf = (fm: string) => [...(fm.match(/^labs:\s*\[([^\]]*)\]/m)?.[1] ?? fm.match(/^labs:\s*\n((?:\s+-.*\n?)+)/m)?.[1] ?? '').matchAll(/[\w-]*\w/g)].map((m) => m[0]);
const labs: LabIn[] = [...new Set(topics.flatMap((t) => labsOf(t.fm)))].map((id) => ({ id, title: id, topics: topics.filter((t) => labsOf(t.fm).includes(id)).map((t) => t.id) }));
const questions: QuestionIn[] = read('src/content/questions').filter((q) => !(HELD_QUESTIONS as readonly string[]).includes(q.id)).map((q) => ({
  id: q.id, topic: field(q.fm, 'topic'), exam: field(q.fm, 'exam'), title: field(q.fm, 'title'), stem: q.body.split('<!-- solution -->')[0],
}));
const warnings: string[] = [];
const data = buildTopicData({ index: TOPIC_INDEX, exams, lessons, labs, questions, warn: (m) => warnings.push(m) });
const nodes = data.branches.flatMap((b) => b.topics);
const search = makeSearch(data);
const top = (q: string, exam = '') => { const r = search(q, exam); return r.branches[0]?.id ?? r.topics[0]?.topic.id; };

test('כל שיעור, כותרת ומעבדה שהאינדקס מפנה אליהם קיימים', () => {
  assert.ok(lessons.length > 100 && labs.length > 50 && questions.length > 1000);
  assert.deepEqual(warnings, []);
});
test('כל שיעור וכל מעבדה משובצים באינדקס', () => {
  assert.equal(data.branches.find((b) => b.id === 'other'), undefined, 'שיעור או מעבדה חדשים: להוסיף ל־src/data/topic-index');
});
test('שיעור ומעבדה שלא שובצו מופיעים לבד בענף "עוד"', () => {
  const d = buildTopicData({
    index: TOPIC_INDEX, exams, questions,
    lessons: [...lessons, { id: '97006/brand-new', title: 'שיעור חדש', exam: '97006', headings: [] }],
    labs: [...labs, { id: 'new-lab', title: 'מעבדה חדשה', topics: ['97006/brakes'] }],
  });
  assert.deepEqual(d.branches.at(-1)!.topics.map((t) => t.title), ['שיעור חדש', 'מעבדה חדשה']);
  assert.equal(makeSearch(d)('שיעור חדש').topics[0].topic.at[0].id, '97006/brand-new');
});
test('כותרת ששונתה בשיעור לא מפילה את הבנייה: הקישור פותח את השיעור', () => {
  const said: string[] = [];
  const d = buildTopicData({ index: TOPIC_INDEX, exams, labs, questions, lessons: lessons.map((l) => ({ ...l, headings: [] })), warn: (m) => said.push(m) });
  const t = d.branches.flatMap((b) => b.topics).find((x) => x.id === 'knock-sensor')!;
  assert.equal(t.at[0].slug, undefined);
  assert.ok(said.length > 0);
});
test('כותרת עם מירכאות שהבנייה עיצבה נמצאת בכל זאת', () => {
  const curly = lessons.map((l) => ({ ...l, headings: l.headings.map((h) => ({ ...h, text: h.text.replace(/"([^"]+)"/g, '“$1”') })) }));
  const said: string[] = [];
  buildTopicData({ index: TOPIC_INDEX, exams, labs, questions, lessons: curly, warn: (m) => said.push(m) });
  assert.deepEqual(said, []);
});
test('מזהים בלי כפילויות, ולכל סעיף יש מקור', () => {
  const ids = TOPIC_INDEX.flatMap((b) => ['b-' + b.id, ...b.topics.map((t) => t.id)]);
  assert.equal(new Set(ids).size, ids.length);
  for (const t of TOPIC_INDEX.flatMap((b) => b.topics)) {
    for (const c of t.cur ?? []) assert.match(c, /^\w+:\d[\d.]*(–\d[\d.]*)?$/, `${t.id} ${c}`), assert.ok(SOURCES[c.split(':')[0]], `${t.id} ${c}`);
    assert.ok(t.at.length, t.id);
    assert.equal(new Set(t.at).size, t.at.length, t.id);
  }
});
test('לכל נושא יש תרגול, וכל שאלה מקושרת לשיעור שלה', () => {
  for (const t of nodes) assert.ok(t.q?.length || t.all?.length, t.id);
  const by = new Map(questions.map((q) => [q.id, q.topic]));
  for (const [id, , lesson] of data.questions) assert.equal(lesson, by.get(id));
});
test('חיפוש: הדוגמאות של המורה', () => {
  assert.equal(top('חיישן נקישות'), 'knock-sensor');
  assert.equal(top('היגוי'), 'steering');
  assert.equal(top('בלמים'), 'brakes');
  assert.equal(top('מנוע'), 'engine');
  assert.equal(top('מערכות מנוע'), 'engine-systems');
});
test('חיפוש: אות שימוש, רבים, שמות עממיים, אנגלית וקיצורים', () => {
  const want: Record<string, string> = {
    'הבלמים': 'brakes', 'חיישני חמצן': 'oxygen-sensor', 'ברקסים': 'hydraulic-brakes', 'קלאץ׳': 'clutch', 'גיר אוטומטי': 'automatic-gearbox', 'סטרטר': 'starter',
    'איירבג': 'airbags', knock: 'knock', 'ESP': 'esp', 'can bus': 'can', 'P0420': 'catalytic-converter', 'O2': 'oxygen-sensor', 'מכ"ם': 'adas-sensors', 'רצועת טיימינג': 'timing-belt',
    'הצתה': 'ignition', 'בלם יד': 'parking-brake', 'מגבים': 'rain-light-sensor', 'תיבת הילוכים': 'driveline-overview', 'סל״ד': 'crank-cam-sensor',
  };
  for (const [q, id] of Object.entries(want)) assert.equal(top(q), id, q);
});
test('חיפוש: שגיאות הקלדה, מקלדת באנגלית, ושאלה שלמה', () => {
  assert.equal(search('דיפרנצאל').mode, 'near');
  assert.equal(top('דיפרנצאל'), 'differential');
  assert.equal(top('חישן נקישות'), 'knock-sensor');
  assert.equal(swapKeyboard('cknho'), 'בלמים');
  assert.equal(top('cknho'), 'brakes');
  const r = search('איך עובד הטורבו באופניים');
  assert.equal(r.mode, 'some');
  assert.ok(r.topics.some((h) => h.topic.id === 'turbo'));
  for (const q of ['', '   ', '"', 'xyzq', '??']) assert.equal(search(q).mode, 'none', q);
});
test('סינון לפי שאלון', () => {
  assert.ok(search('בלמים', '737001').branches.length);
  for (const h of search('חיישן', '737913').topics) assert.ok(h.topic.exams.includes('737913'));
  assert.equal(search('מגדש טורבו', '737919').topics.length, 0);
});
test('עזרים', () => {
  assert.equal(normalize('מנוע־גנרטור (MG)'), 'מנוע גנרטור mg');
  assert.equal(normalize('חיישנים'), normalize('חישנים'));
  assert.ok(near('בלמימ', 'בלממי', 1) && !near('מנוע', 'מצבר', 1));
  assert.deepEqual(splitAt('97006/brakes > ABS'), ['97006/brakes', 'ABS']);
  assert.deepEqual(curLines(['mE:14', 'mE:20']), ['מה"ט, הנדסאי רכב: תורת המנוע, פרקים 14, 20']);
  assert.ok(questionPattern(['LIN']).test('רשת ה־LIN ברכב') && !questionPattern(['LIN']).test('LINE'));
  assert.ok(questionPattern(['מסב ']).test('תפקיד המסב בגל') && !questionPattern(['מסב ']).test('מסביב לגל'));
});
