// הרחבה עיונית לסעיפי המיקוד (src/data/focus-deep.ts): כל סעיף בשאלונים המכוסים מקבל הרחבה מלאה,
// כל מפתח מתאים לסעיף אמיתי ב־src/data/focus.ts, ואין שדות ריקים.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { focus, focusItems } from '../src/data/focus.ts';
import { focusDeep } from '../src/data/focus-deep.ts';

const COVERED = ['737911', '737913'];

test('לכל סעיף מיקוד בשאלונים המכוסים יש הרחבה עיונית', () => {
  const missing = COVERED.flatMap((code) =>
    focusItems(focus.find((f) => f.code === code)!).map((it) => `${code}-${it.n}`).filter((k) => !focusDeep[k]),
  );
  assert.deepEqual(missing, []);
});

test('כל מפתח בהרחבה מתאים לסעיף קיים במיקוד', () => {
  const keys = new Set(focus.flatMap((f) => focusItems(f).map((it) => `${f.code}-${it.n}`)));
  assert.deepEqual(Object.keys(focusDeep).filter((k) => !keys.has(k)), []);
});

test('כל הרחבה מלאה: הסבר, שלבים, תקלות, טעויות, מונחים ומקור', () => {
  for (const [k, d] of Object.entries(focusDeep)) {
    assert.ok(d.what.length >= 1, `${k}: what`);
    assert.ok(d.how.length >= 3, `${k}: how`);
    assert.ok(d.faults.length >= 2, `${k}: faults`);
    assert.ok(d.mistakes.length >= 2, `${k}: mistakes`);
    assert.ok(d.terms.length >= 3, `${k}: terms`);
    assert.match(d.source, /Bosch Automotive Handbook/, `${k}: source`);
    for (const [en, he, ex] of d.terms) assert.ok(en && he && ex, `${k}: מונח חסר ${en}`);
  }
});
