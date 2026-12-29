// שלב 3 של motitech-fixes: המעבדות המומלצות לשאלון, והשיעור האחרון ל"המשך מהמקום שעצרת"
import test from 'node:test';
import assert from 'node:assert/strict';
import { usefulLabs, USEFUL_COUNT } from '../src/lib/labs-useful.ts';

const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
const { setLast, readLast } = await import('../src/lib/progress.ts');

const lab = (id: string, ...topics: string[]) => ({ id, topics: topics.map((t) => ({ id: t, exam: t.split('/')[0] })) });
const many = (n: number, exam: string, sitting: string, topic: string) => Array.from({ length: n }, (_, i) => ({ id: `${exam}/${sitting}/q${i}`, topic }));

test('המעבדות של הנושא הנפוץ בבחינות העבר קודמות, ושאלות מהמאגר לא נספרות', () => {
  const qs = [...many(2, '1', '2024-spring-a', '1/a'), ...many(5, '1', '2025-spring-a', '1/b'), ...many(50, '1', 'bank-k1', '1/a')];
  assert.deepEqual(usefulLabs([lab('x', '1/a'), lab('y', '1/b'), lab('z', '2/a')], qs, '1'), ['y', 'x']);
});
test('שאלון בלי בחינות עבר: סופרים את כל השאלות', () => {
  assert.deepEqual(usefulLabs([lab('x', '1/a')], many(3, '1', 'practice', '1/a'), '1'), ['x']);
});
test('עד שתי מעבדות לנושא, ועד שש בסך הכול', () => {
  const topics = ['a', 'b', 'c', 'd', 'e'];
  const labs = topics.flatMap((t) => [1, 2, 3].map((i) => lab(t + i, '1/' + t)));
  const got = usefulLabs(labs, topics.flatMap((t) => many(3, '1', '2024-spring-' + t, '1/' + t)), '1');
  assert.equal(got.length, USEFUL_COUNT);
  assert.deepEqual(got, ['a1', 'a2', 'b1', 'b2', 'c1', 'c2']);
});
test('השיעור האחרון נשמר, וערך פגום לא מפיל את הדף', () => {
  assert.equal(readLast(), null);
  setLast('97006/brakes', 5);
  assert.deepEqual(readLast(), { id: '97006/brakes', t: 5 });
  store.set('rp:last', '{oops');
  assert.equal(readLast(), null);
});
