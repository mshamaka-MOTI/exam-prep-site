import { test } from 'node:test';
import assert from 'node:assert/strict';
import { transmit, afterHalves, bSingle, bPair, STOPPER, hvl } from '../src/lib/radiation.ts';

test('אלפא נעצרת בנייר, בטא עוברת נייר ונעצרת באלומיניום', () => {
  assert.equal(transmit('alpha', 'paper', 0.01), 0);
  assert.ok(transmit('beta', 'paper', 0.01) > 0.9);
  assert.equal(transmit('beta', 'al', 0.3), 0);
});

test('גמא נחלשת בחצי בכל עובי מחצית, ולא מגיעה לאפס', () => {
  assert.equal(hvl('gamma', 'lead'), 1);
  assert.ok(Math.abs(transmit('gamma', 'lead', 3) - 0.125) < 1e-9);
  assert.ok(transmit('gamma', 'lead', 5) > 0);
  assert.equal(transmit('gamma', 'paper', 0.1), 1);
});

test('נייטרונים: מים טובים מעופרת', () => {
  assert.ok(transmit('neutron', 'water', 20) < transmit('neutron', 'lead', 5));
});

test('עוביי מחצית', () => {
  assert.equal(afterHalves(3), 0.125);
  assert.equal(afterHalves(4), 0.0625);
});

test('שדה מוליך בודד ושל זוג (כמו בשיעור)', () => {
  assert.ok(Math.abs(bSingle(200, 0.1) - 400) < 1e-9);
  assert.ok(Math.abs(bPair(200, 0.1, 0.02) - 80) < 2); // ≈ 80 µT
  assert.ok(Math.abs(bPair(200, 0.3, 0.02) - 8.9) < 0.2); // ≈ 9 µT
  const r1 = bPair(200, 0.2, 0.02), r2 = bPair(200, 0.4, 0.02);
  assert.ok(Math.abs(r1 / r2 - 4) < 0.1); // פי 2 מרחק → כפי 4 פחות
});

test('המחסום לכל סוג', () => {
  assert.deepEqual(STOPPER, { alpha: 'paper', beta: 'al', gamma: 'lead', xray: 'lead', neutron: 'water' });
});
