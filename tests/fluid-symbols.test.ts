import { test } from 'node:test';
import assert from 'node:assert/strict';
import { links, blocked, parseName, solve, speed, step, squares } from '../src/lib/fluid-symbols.ts';

// מעבדת הסימנים המוסכמים: הכללים מהשיעור 737001/fluid-power-symbols

test('שם השסתום: חיבורים / מצבים', () => {
  assert.deepEqual(parseName('4/2'), { ports: 4, positions: 2 });
  assert.deepEqual(parseName('5/3'), { ports: 5, positions: 3 });
  assert.equal(squares('4/3').length, 3);
  assert.equal(squares('4/2').length, 2);
  assert.equal(squares('3/2').length, 2);
});

test('4/3: צד אחד יוצא, צד שני נכנס, באמצע נעצר', () => {
  assert.deepEqual(links('4/3', 'closed', 'a'), [['P', 'A'], ['B', 'T']]);
  assert.deepEqual(links('4/3', 'closed', 'b'), [['P', 'B'], ['A', 'T']]);
  assert.deepEqual(links('4/3', 'closed', 'n'), []);
  assert.deepEqual(blocked('4/3', 'closed', 'n'), ['P', 'A', 'B', 'T']);
  assert.deepEqual(links('4/3', 'tandem', 'n'), [['P', 'T']]);
  assert.deepEqual(blocked('4/3', 'tandem', 'n'), ['A', 'B']);
  assert.equal(solve('4/3', 'closed', 'a', 0.5).motion, 'extend');
  assert.equal(solve('4/3', 'closed', 'b', 0.5).motion, 'retract');
  for (const c of ['closed', 'tandem'] as const) assert.equal(solve('4/3', c, 'n', 0.5).motion, 'stop');
});

test('שסתום הביטחון: נפתח בסוף המהלך ובמרכז סגור, לא במרכז P→T', () => {
  assert.equal(solve('4/3', 'closed', 'a', 0.5).relief, false);
  const end = solve('4/3', 'closed', 'a', 1);
  assert.equal(end.motion, 'stop');
  assert.equal(end.relief, true);
  assert.equal(solve('4/3', 'closed', 'b', 0).relief, true);
  assert.equal(solve('4/3', 'closed', 'n', 0.3).relief, true);
  const t = solve('4/3', 'tandem', 'n', 0.3);
  assert.equal(t.relief, false);
  assert.equal(t.lineP, 'ret');
  assert.equal(t.lineA, 'held');
});

test('4/2: מצב רגיל (קפיץ) מכניס, סולנואיד מוציא', () => {
  assert.equal(solve('4/2', 'closed', 'n', 0.5).motion, 'retract');
  assert.equal(solve('4/2', 'closed', 'a', 0.5).motion, 'extend');
  assert.equal(solve('4/2', 'closed', 'a', 0.5).lineA, 'press');
  assert.equal(solve('4/2', 'closed', 'a', 0.5).lineB, 'ret');
});

test('3/2 וצילינדר חד־פעולה: 1→2 יוצא, 2→3 הקפיץ מחזיר', () => {
  assert.deepEqual(links('3/2', 'closed', 'a'), [['P', 'A']]);
  assert.deepEqual(blocked('3/2', 'closed', 'a'), ['T']);
  assert.deepEqual(links('3/2', 'closed', 'n'), [['A', 'T']]);
  assert.deepEqual(blocked('3/2', 'closed', 'n'), ['P']);
  assert.equal(solve('3/2', 'closed', 'a', 0).motion, 'extend');
  assert.equal(solve('3/2', 'closed', 'n', 1).motion, 'retract');
  assert.equal(solve('3/2', 'closed', 'n', 0).motion, 'stop');
});

test('החנק עם האל־חוזר מאט רק ביציאה', () => {
  assert.ok(speed('4/3', 'extend', 0.3) < speed('4/3', 'extend', 1));
  assert.equal(speed('4/3', 'retract', 0.3), speed('4/3', 'retract', 1));
  assert.equal(speed('4/3', 'stop', 1), 0);
  let x = 0;
  for (let i = 0; i < 100; i++) x = step('4/3', 'closed', 'a', x, 1, 0.1);
  assert.equal(x, 1);
  for (let i = 0; i < 100; i++) x = step('4/3', 'closed', 'b', x, 1, 0.1);
  assert.equal(x, 0);
});
