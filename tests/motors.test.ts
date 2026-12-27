import { test } from 'node:test';
import assert from 'node:assert/strict';
import { syncRpm, slip, rpmFromSlip, dcPoint, dcNoLoadRpm, dcStallTorque, pmsmAngle, klossT, inductionSlip } from '../src/lib/motors.ts';

test('מהירות סינכרונית', () => {
  assert.equal(syncRpm(50, 1), 3000);
  assert.equal(syncRpm(50, 2), 1500);
  assert.equal(syncRpm(200, 4), 3000);
});

test('החלקה ומהירות רוטור', () => {
  assert.equal(slip(1500, 1440), 0.04);
  assert.equal(rpmFromSlip(1500, 0.04), 1440);
});

test('מנוע DC: עומס מוריד מהירות ומעלה זרם', () => {
  const a = dcPoint(0), b = dcPoint(0.2);
  assert.ok(Math.abs(a.rpm - dcNoLoadRpm()) < 1e-9);
  assert.equal(a.I, 0);
  assert.ok(b.rpm < a.rpm && b.I > a.I);
  assert.ok(Math.abs(b.I - 4) < 1e-9);
  assert.ok(Math.abs(dcStallTorque() - 1.2) < 1e-9);
  assert.equal(dcPoint(2).rpm, 0);
});

test('PMSM: זווית עומס ויציאה מסינכרון', () => {
  assert.equal(pmsmAngle(0, 10), 0);
  assert.ok(Math.abs(pmsmAngle(5, 10)! - 30) < 1e-9);
  assert.ok(Math.abs(pmsmAngle(10, 10)! - 90) < 1e-9);
  assert.equal(pmsmAngle(11, 10), null);
});

test('אסינכרוני: נוסחת קלוס הפוכה', () => {
  const Tk = 20, sk = 0.2;
  assert.ok(Math.abs(klossT(sk, Tk, sk) - Tk) < 1e-9);
  const s = inductionSlip(10, Tk, sk)!;
  assert.ok(s > 0 && s < sk);
  assert.ok(Math.abs(klossT(s, Tk, sk) - 10) < 1e-9);
  assert.equal(inductionSlip(21, Tk, sk), null);
  assert.equal(inductionSlip(0, Tk, sk), 0);
});
