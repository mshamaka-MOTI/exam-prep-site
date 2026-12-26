import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JOBS, job, HOURS, STEPS, nextStep, marks, WHO, FIRST } from '../src/lib/hvRoles.ts';

test('רמות ההסמכה לפי 737919/procedure-146', () => {
  assert.deepEqual(HOURS, { '1': 10, '2': 16, '3': 60 });
  assert.equal(job('washer').who, 'any');
  assert.equal(job('oil').who, '1'); assert.equal(job('oil').first, 'l3ok');
  assert.equal(job('compressor').who, '2'); assert.equal(job('compressor').first, 'disc');
  assert.equal(job('disconnect').who, '3');
  assert.equal(job('zero').who, '3', 'מדידה אסורה לרמה 2');
  assert.equal(job('module').who, 'no');
  assert.equal(job('assessor').who, '1'); assert.equal(job('assessor').first, 'l3verify');
});

test('כל עבודה שלמה: תשובה, הסבר, ותנאי מוקדם/שלט קיימים במילון', () => {
  const ids = new Set<string>();
  for (const j of JOBS) {
    assert.ok(!ids.has(j.id), 'מזהה כפול ' + j.id); ids.add(j.id);
    assert.ok(j.who in WHO); assert.ok(j.why.length > 10);
    if (j.first) assert.ok(j.first in FIRST);
    // שלט לבן רק אחרי ניתוק של בעל רמה 3
    if (j.sign === 'white') assert.equal(j.first, 'disc');
    if (j.first === 'disc') assert.equal(j.sign, 'white');
  }
});

test('סימון הרכב', () => {
  assert.deepEqual(marks(false), { hat: true, sign: 'red', chain: true });
  assert.deepEqual(marks(true), { hat: true, sign: 'white', chain: false });
});

test('סדר הניתוק', () => {
  assert.equal(STEPS.length, 11);
  assert.match(STEPS[0][0], /שלט אדום/);
  assert.match(STEPS[4][0], /12V/);
  assert.ok(STEPS.findIndex((s) => /12V/.test(s[0])) < STEPS.findIndex((s) => /תקע השירות/.test(s[0])));
  assert.match(STEPS[STEPS.length - 1][0], /שלט לבן/);
  assert.equal(nextStep(0, 0), 1); assert.equal(nextStep(3, 5), null);
});
