import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CASES, TERMS, lessonSets, casesFor, termsFor, wrap, choiceXs } from '../src/lib/law-cases.ts';

// מעבדת המקרים: מבנה תקין, וכל מספר בטקסט מופיע בשיעור שממנו הסט לקוח
const lesson = {
  labor: readFileSync('src/content/topics/737003/labor-law.md', 'utf8'),
  mot: readFileSync('src/content/topics/737003/ministry-of-transport.md', 'utf8'),
};

test('מבנה המקרים', () => {
  const ids = new Set<string>();
  for (const c of CASES) {
    assert.ok(!ids.has(c.id), 'מזהה כפול ' + c.id); ids.add(c.id);
    assert.ok(c.steps.length >= 2 && c.steps.length <= 3, c.id + ': 2–3 שלבים');
    assert.doesNotMatch(c.short, /[0-9A-Za-z]/, c.id + ': כותרת התרשים בעברית בלבד');
    for (const s of c.steps) {
      assert.doesNotMatch(s.short, /[0-9A-Za-z]/, c.id + ': כותרת שלב בעברית בלבד');
      assert.ok(s.choices.length >= 2 && s.choices.length <= 4, c.id + ': 2–4 בחירות');
      assert.equal(s.choices.filter((x) => x.ok).length, 1, c.id + ': בחירה נכונה אחת בכל שלב');
      for (const x of s.choices) assert.ok(x.why.length > 10, c.id + ': הסבר לכל בחירה');
    }
  }
  assert.equal(casesFor(['labor']).length, 6);
  assert.equal(casesFor(['mot']).length, 6);
  assert.ok(termsFor(['labor']).length >= 8 && termsFor(['mot']).length >= 8);
  assert.equal(new Set(TERMS.map((t) => t.term)).size, TERMS.length);
});

test('כל מספר בטקסט מופיע בשיעור', () => {
  const texts = (set: 'labor' | 'mot') => [
    ...casesFor([set]).flatMap((c) => [c.title, c.story, c.end, ...c.steps.flatMap((s) => [s.q, ...s.choices.flatMap((x) => [x.t, x.why])])]),
    ...termsFor([set]).flatMap((t) => [t.term, t.def]),
  ];
  for (const set of ['labor', 'mot'] as const) {
    for (const t of texts(set)) for (const m of t.matchAll(/\d+(?:\.\d+)?%?/g)) assert.ok(lesson[set].includes(m[0]), `${set}: "${m[0]}" לא בשיעור (${t.slice(0, 40)})`);
  }
});

test('זיהוי השיעור לפי הכתובת', () => {
  assert.deepEqual(lessonSets('/topic/737003/labor-law/'), ['labor']);
  assert.deepEqual(lessonSets('/base/topic/737003/labor-law'), ['labor']);
  assert.deepEqual(lessonSets('/topic/737003/ministry-of-transport/'), ['mot']);
  assert.deepEqual(lessonSets('/labs/'), ['labor', 'mot']);
});

test('עזרי ציור', () => {
  assert.deepEqual(choiceXs(3), [80, 180, 280]);
  assert.ok(wrap('מילה אחת ועוד מילה ועוד אחת ארוכה', 12).every((l) => l.length <= 12));
});
