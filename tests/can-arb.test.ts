import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toBits, toBin, hex, parseId, busBit, arbitrate, levels, sendOrder, runnerUp, randomIds, MAX_ID } from '../src/lib/canArb.ts';

test('המרות: הקס לבינארי, 11 ביט, הביט המשמעותי ראשון', () => {
  assert.equal(toBin(0x0a8), '00010101000');
  assert.equal(toBin(0x7ff), '11111111111');
  assert.equal(toBin(0), '00000000000');
  assert.deepEqual(toBits(0x400), [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.equal(hex(0xa8), '0x0A8');
  assert.equal(parseId('0x1a5'), 0x1a5);
  assert.equal(parseId(' 7FF '), 0x7ff);
  assert.equal(parseId('800'), null, 'מעל 11 ביט');
  assert.equal(parseId('xyz'), null);
});

test('AND חוטי: 0 דומיננטי מנצח', () => {
  assert.equal(busBit([1, 1, 1]), 1);
  assert.equal(busBit([1, 0, 1]), 0);
  assert.equal(busBit([]), 1, 'קו במנוחה רצסיבי');
});

test('בוררות: המזהה הנמוך מנצח, והמפסידים עוצרים בביט הראשון שבו הם שונים מהמנצח', () => {
  const a = arbitrate([0x0a8, 0x0a0, 0x3f0]);
  assert.equal(a.winner, 1);
  assert.deepEqual(a.bus, toBits(0x0a0), 'הקו תמיד שווה לביטים של המנצח');
  assert.equal(a.drop[1], null);
  // 0x0A8 = 00010101000, 0x0A0 = 00010100000: שונים בביט 8 (אינדקס 7)
  assert.equal(a.drop[0], 7);
  // 0x3F0 = 01111110000: שונה כבר בביט 2 (אינדקס 1)
  assert.equal(a.drop[2], 1);
  assert.equal(runnerUp(a), 0);
  assert.deepEqual(sendOrder(a.ids), [1, 0, 2]);
  // מי שעצר לא משדר יותר
  assert.equal(a.active[8][0], false);
  assert.equal(a.active[7][0], true);
});

test('בוררות אקראית: תמיד המינימום מנצח, והקו שווה לביטים שלו', () => {
  let seed = 7;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
  for (let n = 0; n < 500; n++) {
    const ids = randomIds(rnd);
    assert.equal(new Set(ids).size, 3);
    ids.forEach((id) => assert.ok(id >= 0 && id <= MAX_ID));
    const a = arbitrate(ids);
    const min = Math.min(...ids);
    assert.equal(ids[a.winner], min);
    assert.deepEqual(a.bus, toBits(min));
    ids.forEach((id, k) => {
      if (k === a.winner) return;
      const first = toBits(id).findIndex((b, i) => b !== toBits(min)[i]);
      assert.equal(a.drop[k], first);
      assert.equal(toBits(id)[first], 1, 'המפסיד שלח 1 וקרא 0');
    });
  }
});

test('מזהים זהים: אין מנצח יחיד', () => {
  assert.equal(arbitrate([0x100, 0x100, 0x200]).winner, -1);
});

test('מתחים לפי השיעור', () => {
  assert.deepEqual(levels(1), { h: 2.5, l: 2.5, diff: 0 });
  assert.deepEqual(levels(0), { h: 3.5, l: 1.5, diff: 2 });
});
