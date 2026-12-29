// ציון, השלמה ומשוב לנושא (src/lib/grade.ts)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { examSummary, gradeTopic, leftText, topicFeedback } from '../src/lib/grade.ts';
import type { Hist, Mark } from '../src/lib/progress.ts';

const qids = Array.from({ length: 20 }, (_, i) => `97006/q${i}`);
const topic = { id: '97006/brakes', qids, scored: true };
const state = (marks: Mark[], via?: 'q') => ({
  marks: Object.fromEntries(marks.map((m, i) => [qids[i], m])),
  hist: Object.fromEntries(marks.map((m, i) => [qids[i], via ? [i + 1, m, via] : [i + 1, m]])) as Hist,
});
const run = (marks: Mark[], scores: number[] = [], t = topic) => { const s = state(marks); return gradeTopic(t, s.marks, s.hist, scores.map((score, i) => ({ t: i, score }))); };
const good = (n: number) => Array<Mark>(n).fill('good');

test('לא נגעו בנושא: אין ציון, ומוסבר מה צריך כדי לסיים', () => {
  const g = run([]);
  assert.equal(g.state, 'none');
  assert.equal(g.grade, null);
  assert.equal(leftText(g), 'עוד 10 שאלות תרגול ובחינת התמצאות');
});
test('הושלם: 10 שאלות ובחינה, חצי-חצי, לפי הציון הגבוה בבחינה', () => {
  const g = run([...good(8), 'bad', 'partial'], [60, 90, 70]);
  assert.equal(g.practice, 85);
  assert.equal(g.quiz, 90);
  assert.equal(g.grade, 88);
  assert.equal(g.state, 'done');
  assert.deepEqual(g.wrong, [qids[8], qids[9]]);
});
test('ציון ביניים: תשובה אחת לא נותנת ציון, שלוש כן', () => {
  assert.equal(run(['bad']).grade, null);
  assert.equal(run(['good', 'good', 'bad']).grade, 67);
  assert.equal(run(['bad'], [80]).grade, 80); // תשובה אחת לא מורידה את ציון הבחינה
});
test('בחינה בלבד לא מסיימת נושא: השאלות שלה לא נספרות כתרגול', () => {
  const s = state(good(10), 'q');
  const g = gradeTopic(topic, s.marks, s.hist, [{ t: 1, score: 100 }]);
  assert.equal(g.answered, 0);
  assert.equal(g.state, 'progress');
  assert.equal(leftText(g), 'עוד 10 שאלות תרגול');
});
test('נושא עם 2 שאלות ובלי בחינה: מסתיים אחרי שתיהן', () => {
  const small = { id: '737001/x', qids: qids.slice(0, 2), scored: false };
  assert.equal(run(['good'], [], small).state, 'progress');
  const g = run(['good', 'bad'], [], small);
  assert.equal(g.state, 'done');
  assert.equal(g.grade, 50);
});
test('נושא בלי שאלות תרגול: הבחינה היא הציון', () => {
  const g = run([], [70], { id: '97006/y', qids: [], scored: true });
  assert.equal(g.state, 'done');
  assert.equal(g.grade, 70);
});
test('משוב: לפי הציון, ולפי ההפרש בין תרגול לבחינה', () => {
  assert.equal(topicFeedback(run(good(10), [95])).title, 'מצוין!');
  assert.match(topicFeedback(run(good(10), [60])).lines.join(' '), /בלי רמזים/);
  assert.match(topicFeedback(run([...good(5), ...Array<Mark>(5).fill('bad')], [90])).lines.join(' '), /פתרו שוב את שאלות התרגול/);
  assert.match(topicFeedback(run(good(9))).lines[0], /עוד שאלת תרגול אחת ובחינת התמצאות/);
});
test('סיכום לשאלון', () => {
  const s = examSummary([run(good(10), [90]), run(good(10), [70]), run(good(2)), run([])]);
  assert.deepEqual(s, { total: 4, done: 2, progress: 1, avg: 90 });
});
