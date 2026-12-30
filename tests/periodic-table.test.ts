import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EL, CAP, confText } from '../public/labs/periodic-table/js/elements.js';

test('הטבלה המחזורית: 118 יסודות, מקום אחד לכל אחד, וסכום הקליפות שווה למספר האטומי', () => {
  const all = EL.slice(1);
  assert.equal(all.length, 118);
  assert.equal(new Set(all.map((e) => `${e.row}/${e.col}`)).size, 118);
  for (const e of all) {
    assert.equal(e.shells.reduce((a, b) => a + b, 0), e.z, e.sym);
    assert.ok(e.name && e.c >= 1 && e.c <= CAP[e.l], e.sym);
    assert.equal(e.r === null, e.z > 96, e.sym);
  }
});

test('הטבלה המחזורית: גודל כל אזור בטבלה, והסידור של יסודות ידועים', () => {
  const width = (l: number, row: number) => EL.slice(1).filter((e) => e.l === l && e.row === row).length;
  assert.deepEqual([width(0, 2), width(1, 2), width(2, 4), width(3, 8)], [2, 6, 10, 14]);
  assert.deepEqual(EL[8].shells, [2, 6]);
  assert.equal(confText(EL[8]), '[He] 2s² 2p⁴');
  assert.equal(confText(EL[24]), '[Ar] 3d⁵ 4s¹');
  assert.equal(confText(EL[29]), '[Ar] 3d¹⁰ 4s¹');
  assert.equal(confText(EL[26]), '[Ar] 3d⁶ 4s²');
});
