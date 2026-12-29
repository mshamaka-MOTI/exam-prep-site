// בדיקת תוכן לרמזים ולהסברי האפשרויות (סבב ב, "משוב שמלמד").
// בודקת מבנה ותצוגה, לא נכונות מקצועית: את התוכן בודקים מול הפתרון הקיים לפני כל commit.
// פריטים ישנים שנכתבו לפני הכללים האלה רשומים ב־feedback-legacy.json, ואסור שיתווספו אליהם חדשים.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import katex from 'katex';

const root = fileURLToPath(new URL('../src/content/questions/', import.meta.url));
const legacy = JSON.parse(readFileSync(new URL('./feedback-legacy.json', import.meta.url), 'utf8')) as {
  hintNotFormula: string[];
  correctStartsNachon: string[];
};

type Q = {
  id: string;
  kind?: string;
  type?: string;
  answer?: number;
  sitting?: string;
  hints?: string[];
  optionNotes?: string[];
};

const walk = (d: string): string[] =>
  readdirSync(d, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.md') ? [join(d, e.name)] : [],
  );

const questions: Q[] = walk(root).flatMap((f) => {
  const m = readFileSync(f, 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return [];
  const id = relative(root, f).replace(/\\/g, '/').replace(/\.md$/, '');
  return [{ id, ...parse(m[1]) }];
});

// "נוסחה:" או "נוסחה (סעיפים ג–ד):" כשהנוסחה שייכת רק לחלק מהסעיפים.
const FORMULA = /^נוסחה( \([^)]*\))?:/;

const texts = (q: Q) => [...(q.hints ?? []), ...(q.optionNotes ?? [])];

test('יש שאלות לבדוק', () => {
  assert.ok(questions.length > 2000);
});

test('לכל שאלה עם הסברי אפשרויות יש בדיוק 4 הסברים, בשאלה סגורה', () => {
  const bad = questions.filter((q) => q.optionNotes && (q.optionNotes.length !== 4 || q.kind !== 'closed'));
  assert.deepEqual(bad.map((q) => q.id), []);
});

test('אין רמז או הסבר ריק', () => {
  const bad = questions.filter((q) => texts(q).some((t) => typeof t !== 'string' || t.trim() === ''));
  assert.deepEqual(bad.map((q) => q.id), []);
});

test('כל $ ברמזים ובהסברים סגור בזוג', () => {
  const bad = questions.filter((q) => texts(q).some((t) => (t.match(/\$/g) ?? []).length % 2 !== 0));
  assert.deepEqual(bad.map((q) => q.id), []);
});

test('כל נוסחה ברמזים ובהסברים עוברת KaTeX בלי שגיאה', () => {
  const bad: string[] = [];
  for (const q of questions)
    for (const t of texts(q))
      for (const m of t.matchAll(/\$([^$]+)\$/g)) {
        try {
          katex.renderToString(m[1], { throwOnError: true, strict: 'ignore' });
        } catch (e) {
          bad.push(`${q.id}: ${m[1]} (${(e as Error).message.slice(0, 60)})`);
        }
      }
  assert.deepEqual(bad, []);
});

test('ההסבר לאפשרות הנכונה לא פותח ב"נכון" (הכותרת "למה X נכונה:" כבר אומרת את זה)', () => {
  const bad = questions
    .filter((q) => q.optionNotes && q.answer && /^נכון/.test(q.optionNotes[q.answer - 1]))
    .map((q) => q.id)
    .filter((id) => !legacy.correctStartsNachon.includes(id));
  assert.deepEqual(bad, []);
});

test('בשאלת חישוב, הרמז הראשון הוא הנוסחה ("נוסחה:")', () => {
  const bad = questions
    .filter((q) => q.type === 'חישוב' && q.hints?.length && !FORMULA.test(q.hints[0]))
    .map((q) => q.id)
    .filter((id) => !legacy.hintNotFormula.includes(id));
  assert.deepEqual(bad, []);
});

test('ברמז השני ומעלה אין "נוסחה:" (הנוסחה היא תמיד הרמז הראשון)', () => {
  const bad = questions.filter((q) => (q.hints ?? []).slice(1).some((h) => FORMULA.test(h)));
  assert.deepEqual(bad.map((q) => q.id), []);
});

test('אין פקודת LaTeX שאיבדה את הלוכסן (למשל cdot במקום \\cdot)', () => {
  const CMD = /(^|[^\\a-zA-Z])(cdot|frac|text|approx|sqrt|Omega|Delta|alpha|mu|rho|pi|times|varepsilon|lambda|omega|eta|Sigma)\b/;
  const bad = questions.flatMap((q) => texts(q).flatMap((t) => [...t.matchAll(/\$([^$]+)\$/g)].filter((m) => CMD.test(m[1])).map((m) => `${q.id}: ${m[1]}`)));
  assert.deepEqual(bad, []);
});
