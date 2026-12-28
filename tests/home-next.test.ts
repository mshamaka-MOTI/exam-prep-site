// דף הבית: כפתור ראשי אחד, "10 שאלות להיום" או "המשך מהמקום שעצרת".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { homeNext, readLastLesson, CONTINUE_TITLE, type TopicRef } from '../src/lib/home-next.ts';

const base = '/site/';
const brakes: TopicRef = { id: '97006/brakes', title: 'בלמים', qids: ['97006/a/q1', '97006/a/q2', '97006/a/q3'], base };
const engine: TopicRef = { id: '97006/engine', title: 'מנוע', qids: ['97006/b/q1', '97006/b/q2'], base };
const common = { code: '97006', base, todaySize: 10, topics: [brakes, engine] };

test('מי שעוד לא התחיל מקבל "10 שאלות להיום"', () => {
  const n = homeNext({ ...common, started: false, hist: {} });
  assert.equal(n.kind, 'today');
  assert.equal(n.title, '10 שאלות להיום');
  assert.equal(n.href, '/site/start/97006/');
});

test('עם תוכנית: המשימה הבאה שעוד לא בוצעה', () => {
  const n = homeNext({ ...common, started: true, hist: {}, planTasks: [
    { url: '/x', title: 'כבר בוצעה', done: true },
    { url: '/y', title: 'שאלה על ABS', topic: 'בלמים', done: false },
  ] });
  assert.equal(n.title, CONTINUE_TITLE);
  assert.equal(n.href, '/y');
  assert.match(n.why, /שאלה על ABS/);
});

test('בלי תוכנית: השאלה הבאה שלא נענתה בנושא האחרון', () => {
  const n = homeNext({ ...common, started: true, hist: { '97006/b/q1': [100, 'good'], '97006/a/q1': [200, 'bad'] } });
  assert.equal(n.title, CONTINUE_TITLE);
  assert.equal(n.href, '/site/topic/97006/brakes/#q-97006-a-q2');
  assert.match(n.why, /עוד 2 שאלות/);
});

test('שיעור שנפתח אחרי השאלה האחרונה: חוזרים לשיעור', () => {
  const n = homeNext({ ...common, started: true, hist: { '97006/a/q1': [100, 'good'] }, lesson: { topic: '97006/engine', t: 300 } });
  assert.equal(n.href, '/site/topic/97006/engine/');
});

test('נושא שנענה במלואו מוביל לנושא המומלץ, ובסוף למבחן מלא', () => {
  const hist = Object.fromEntries(brakes.qids.map((id, i) => [id, [i + 1, 'good'] as [number, 'good']]));
  const n = homeNext({ ...common, started: true, hist, rec: engine });
  assert.equal(n.href, '/site/topic/97006/engine/');
  const all = homeNext({ ...common, started: true, hist, rec: null });
  assert.equal(all.href, '/site/exam/97006/#sittings');
});

test('שאלה משאלון אחר לא נחשבת "המקום שעצרת"', () => {
  const n = homeNext({ ...common, started: true, hist: { '97007/z/q9': [999, 'good'], '97006/b/q1': [5, 'bad'] } });
  assert.equal(n.href, '/site/topic/97006/engine/#q-97006-b-q2');
});

test('קריאת השיעור האחרון לא נופלת על ערך שבור', () => {
  assert.equal(readLastLesson(() => '{bad'), null);
  assert.equal(readLastLesson(() => null), null);
  assert.deepEqual(readLastLesson(() => '{"topic":"97006/brakes","t":5}'), { topic: '97006/brakes', t: 5 });
});
