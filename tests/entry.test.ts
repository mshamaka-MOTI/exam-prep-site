import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultExams, groupLabel, placeOf, placeStudent, myExams, YEARS } from '../src/data/paths.ts';

test('שיבוץ שאלונים לפי מסגרת וכיתה', () => {
  assert.deepEqual(defaultExams('moe', 'yg'), ['737001', '737911', '737921']); // בלי מבחן המעבר 773701
  assert.deepEqual(defaultExams('moe', 'yd'), ['737003', '737913', '737923']);
  assert.deepEqual(defaultExams('mahat', '1'), ['97006']);
  assert.deepEqual(defaultExams('mahat', '2'), ['97007']);
  assert.deepEqual(defaultExams('mahat', '3'), ['97007']);
  assert.deepEqual(defaultExams('other', ''), []);
  assert.deepEqual(defaultExams('moe', ''), []);
});
test('שם הכיתה מתורגם בחזרה למסגרת ולשנה', () => {
  for (const fw of Object.keys(YEARS)) for (const y of YEARS[fw]) assert.deepEqual(placeOf(groupLabel(fw, y.id)), { fw, year: y.id });
  assert.deepEqual(placeOf(groupLabel('other')), { fw: 'other', year: '' });
  for (const g of ['', undefined, 'יד 2', 'ללא כיתה']) assert.equal(placeOf(g), null);
});
test('נרשם חדש: משובץ ונשמר בשרת', () => {
  const r = placeStudent({ group: 'כיתה יד', fw: '', year: '', exams: [] });
  assert.equal(r.changed, true);
  assert.equal(r.s.path, 'yd');
  assert.deepEqual(r.s.exams, ['737003', '737913', '737923']);
});
test('רשום שנכנס ממכשיר חדש שומר על השאלונים שבחר', () => {
  const s = { group: 'כיתה יג', fw: 'moe', year: 'yg', path: 'yg', exams: ['773701'], hv: true };
  assert.deepEqual(placeStudent(s), { s, changed: false });
  const old = { group: 'יד 2', fw: 'moe', year: 'yd', path: 'yd', exams: ['737913'] }; // שם כיתה חופשי מההרשמה הישנה
  assert.deepEqual(placeStudent(old), { s: old, changed: false });
});
test('עבר כיתה: שאלוני הכיתה החדשה, ומתח גבוה נשאר', () => {
  const r = placeStudent({ group: 'כיתה יד', fw: 'moe', year: 'yg', exams: ['737001'], hv: true });
  assert.deepEqual(r.s.exams, ['737003', '737913', '737923']);
  assert.equal(r.s.hv, true);
});
test('רק מתח גבוה: לא חוזר לשאלוני הכיתה', () => {
  assert.deepEqual(myExams('yg', true, ['737919']), ['737919']);
});
