// "אחרי טעות" (סבב ב): אחרי תשובה שגויה, או "לא הצלחתי"/"חלקית", הסטודנט רואה מתי השאלה תחזור לחזרה,
// קישור לשיעור של הנושא, ושאלה דומה מאותו נושא. משתמש בחזרות הקיימות (mark + dueDay), בלי מערכת מקבילה.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rankSimilar, pickSimilar, SIMILAR_COUNT, type SimQ } from '../src/lib/similar.ts';

const q = (id: string, o: Partial<SimQ> = {}): SimQ => ({
  id, topic: '97006/brakes', kind: 'closed', type: 'הסבר', exam: '97006', terms: [], ...o,
});

test('שאלה דומה: אותו נושא ואותו סוג, לא השאלה עצמה ולא כפילות שלה', () => {
  const me = q('a', { dup: 'K' });
  const pool = [
    me,
    q('dup', { dup: 'K' }),
    q('other-topic', { topic: '97006/charging' }),
    q('open', { kind: 'open' }),
    q('ok1'),
    q('ok2'),
  ];
  assert.deepEqual(rankSimilar(me, pool), ['ok1', 'ok2']);
});

test('שאלה דומה: מונחים משותפים קודם, אחר כך אותו סוג שאלה, אחר כך שאלה ממועד', () => {
  const me = q('me', { type: 'חישוב', terms: ['97006/abs'] });
  const pool = [
    q('plain'),
    q('sitting', { sitting: '2025-spring-a' }),
    q('calc', { type: 'חישוב' }),
    q('term', { terms: ['97006/abs'] }),
  ];
  assert.deepEqual(rankSimilar(me, pool), ['term', 'calc', 'sitting', 'plain']);
});

test('שאלה דומה: עד SIMILAR_COUNT מועמדות, ובתיקו נשמר הסדר של דף הנושא', () => {
  const pool = Array.from({ length: 9 }, (_, i) => q('p' + i));
  const r = rankSimilar(q('me'), pool);
  assert.equal(r.length, SIMILAR_COUNT);
  assert.deepEqual(r, ['p0', 'p1', 'p2', 'p3', 'p4']);
});

test('בחירה בזמן ריצה: קודם שאלה שלא נענתה, אחר כך שאלה שטעו בה, אף פעם לא שאלה שהצליחו בה', () => {
  const st: Record<string, string> = { a: 'good', b: 'bad', c: 'partial' };
  const status = (id: string) => st[id] ?? null;
  assert.equal(pickSimilar(['a', 'b', 'd'], status), 'd');
  assert.equal(pickSimilar(['a', 'b', 'c'], status), 'b');
  assert.equal(pickSimilar(['a'], status), null);
  assert.equal(pickSimilar([], status), null);
});

// הכרטיס עצמו, וההתנהגות שלו (src/lib/question.ts)
const src = ['components/Question.astro', 'lib/question.ts'].map((f) => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8')).join('\n');

test('Question.astro: התיבה מוסתרת עד טעות, ומופיעה אחרי תשובה שגויה או סימון "לא הצלחתי"/"חלקית"', () => {
  assert.match(src, /<aside class="after-miss"[^>]*hidden>/);
  assert.match(src, /mark\(id, ok \? 'good' : 'bad'\);\s*showMiss\(ok \? null : 'bad'\);/);
  assert.match(src, /mark\(id, b\.dataset\.mark as Mark\);\s*showMiss\(b\.dataset\.mark as Mark\);/);
  assert.match(src, /miss\.hidden = !m \|\| m === 'good';/);
});

test('Question.astro: הימים לחזרה באים מ־REVIEW, הקישור לשיעור פותח את לשונית הלימוד, והשאלה הדומה נפתחת בדף הנושא', () => {
  assert.match(src, /m === 'bad' \? REVIEW\.failDays : REVIEW\.shakyDays/);
  assert.match(src, /\/topic\/\$\{d\.topic\}\/#learn/);
  assert.match(src, /#q-\$\{pick\.replace/);
});
