// השער והאזורים: שיוך לאזור, התמחות בכיתות יג–יד, ומה פתוח בלי כניסה
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AREAS, areaOfStudent, areaPath, isArea, specOf, withSpec, specOfExam, isOpenPage, COLLEGE_EXAMS, AREA_EXAMS } from '../src/data/areas.ts';
import { defaultExams, paths, HV_EXAM } from '../src/data/paths.ts';
import { exams } from '../src/data/exams.ts';

test('כל רשום מגיע לאזור שלו', () => {
  assert.equal(areaOfStudent({ role: 'student', fw: 'mahat' }), 'mahat');
  assert.equal(areaOfStudent({ role: 'student', fw: 'moe' }), 'college');
  assert.equal(areaOfStudent({ role: 'lecturer', fw: '' }), 'teach');
  for (const s of [null, undefined, {}, { fw: 'other' }, { fw: '' }]) assert.equal(areaOfStudent(s), '');
  for (const a of AREAS) { assert.ok(isArea(a.id)); assert.ok(isOpenPage(areaPath(a.id)), a.path); }
  assert.equal(isArea('admin'), false);
});
test('כל שאלון פעיל מופיע באזור כלשהו', () => {
  const inAreas = new Set([...AREA_EXAMS.mahat, ...AREA_EXAMS.college]);
  for (const e of exams.filter((x) => x.active)) assert.ok(inAreas.has(e.code), e.code);
  for (const y of ['yg', 'yd'] as const) assert.deepEqual(COLLEGE_EXAMS.filter((e) => e.year === y).map((e) => e.code), paths.find((p) => p.id === y)!.exams);
  for (const e of COLLEGE_EXAMS) assert.equal(specOfExam(e.code), e.spec);
});
test('ההתמחות נקראת מרשימת השאלונים', () => {
  assert.equal(specOf(defaultExams('moe', 'yg')), 'both');
  assert.equal(specOf(['737001', '737911']), '3791');
  assert.equal(specOf(['737003', '737923', HV_EXAM]), '3792');
  assert.equal(specOf(['737001']), '');
  assert.equal(specOf(), '');
});
test('בחירת התמחות משאירה רק את השאלונים שלה, ואפשר לתקן', () => {
  const yg = defaultExams('moe', 'yg');
  assert.deepEqual(withSpec(yg, '3791'), ['737001', '737911']);
  assert.deepEqual(withSpec(yg, '3792'), ['737001', '737921']);
  assert.deepEqual(withSpec(['737001', '737911'], '3792'), ['737001', '737921']);
  assert.deepEqual(withSpec(['737003', '737913'], 'both'), ['737003', '737913', '737923']);
  assert.deepEqual(withSpec(yg, 'both'), yg);
  assert.deepEqual(withSpec(yg, ''), yg);
  assert.deepEqual(withSpec(['773701', '737911', HV_EXAM], '3791'), ['773701', '737911', HV_EXAM]); // תוספות נשארות
  assert.deepEqual(withSpec(['737001'], '3791'), ['737001']); // מי שהוריד שאלון לא מקבל אותו חזרה
});
test('השער, האזורים ודפי המידע פתוחים בלי כניסה', () => {
  for (const p of ['/', '/mahat/', '/college', '/college/', '/hs/', '/hs/3710/', '/teach/', '/exams/', '/topics/', '/exam/97006/', '/animations/', '/circular/', '/project/', '/welcome/', '/admin/', '/admin/classes/', '/terms/']) assert.ok(isOpenPage(p), p);
});
test('שיעור, תרגול, מבחן וחומר להדפסה נפתחים רק אחרי כניסה', () => {
  for (const p of ['/topic/97006/brakes/', '/quiz/97006/brakes/', '/exam/97006/2024-spring-a/', '/sim/97006/', '/practice/97006/', '/start/97006/', '/print/exam/97006/', '/guide/737911/', '/focus/737911/', '/my/', '/teacher/', '/hs/3710/decks/x/', '/join/', '/project/schedule/', '/english/', '/welcomex/']) assert.equal(isOpenPage(p), false, p);
});
