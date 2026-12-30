// התרגול המעורב: סינון, סבב בין נושאים, ועדיפות לשאלות שעוד לא נענו
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matching, countMatching, pickPractice, type PTopic, type PChoice } from '../src/lib/practice.ts';

const data: PTopic[] = ['a', 'b', 'c'].map((t) => ({ id: t, title: t, qs: Array.from({ length: 6 }, (_, i) => [`${t}${i}`, (i % 2) as 0 | 1]) }));
const c = (o: Partial<PChoice> = {}): PChoice => ({ from: 'all', topics: [], kind: '', n: 5, ...o });

test('סינון לפי נושא, סוג וטעויות', () => {
  assert.equal(countMatching(data, c(), {}), 18);
  assert.equal(countMatching(data, c({ kind: '1' }), {}), 9);
  assert.equal(countMatching(data, c({ from: 'pick' }), {}), 0);
  assert.deepEqual(matching(data, c({ from: 'pick', topics: ['b'], kind: '0' }), {}), [{ topic: 'b', ids: ['b0', 'b2', 'b4'] }]);
  assert.deepEqual(matching(data, c({ from: 'weak' }), { a1: [1, 'bad'], a2: [1, 'good'], c3: [1, 'partial'] }), [{ topic: 'a', ids: ['a1'] }, { topic: 'c', ids: ['c3'] }]);
});
test('סבב בין הנושאים, בלי שאלה פעמיים', () => {
  const got = pickPractice(data, c({ n: 6 }), {});
  assert.equal(new Set(got.map((x) => x.id)).size, 6);
  for (const t of ['a', 'b', 'c']) assert.equal(got.filter((x) => x.topic === t).length, 2);
});
test('קודם שאלות שעוד לא נענו, אחר כך טעויות, ובסוף מה שהצליחו בו', () => {
  const one = [data[0]];
  const hist = { a0: [1, 'good'], a1: [1, 'bad'], a2: [1, 'good'], a3: [1, 'good'] } as const;
  const got = pickPractice(one, c({ n: 6 }), hist as never).map((x) => x.id);
  assert.deepEqual(got.slice(0, 2).sort(), ['a4', 'a5']);
  assert.equal(got[2], 'a1');
});
test('פחות שאלות מהמבוקש: מקבלים את מה שיש', () => {
  assert.equal(pickPractice(data, c({ n: 50 }), {}).length, 18);
  assert.deepEqual(pickPractice([], c(), {}), []);
});
