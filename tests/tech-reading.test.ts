import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PASSAGES, SET_NAMES, setFromPath, pickPassages, parseLine, wordCount, type SetId } from '../src/lib/tech-reading.ts';

test('כל קבוצה: שני קטעים, ומזהים ייחודיים', () => {
  for (const s of Object.keys(SET_NAMES) as SetId[]) assert.equal(PASSAGES.filter((p) => p.set === s).length, 2, s);
  assert.equal(new Set(PASSAGES.map((p) => p.id)).size, PASSAGES.length);
});

test('אורך כל קטע 80–140 מילים, 7 שורות', () => {
  for (const p of PASSAGES) {
    const n = wordCount(p);
    assert.ok(n >= 80 && n <= 140, `${p.id}: ${n} מילים`);
    assert.equal(p.lines.length, 7, p.id);
  }
});

test('כל מונח מסומן מתורגם, וכל תרגום בשימוש', () => {
  for (const p of PASSAGES) {
    const used = new Set(p.lines.flatMap((l) => parseLine(l).filter((s) => s.key).map((s) => s.key!)));
    for (const k of used) assert.ok(p.terms[k], `${p.id}: חסר תרגום ל־${k}`);
    for (const k of Object.keys(p.terms)) assert.ok(used.has(k), `${p.id}: התרגום ${k} לא בשימוש`);
    assert.ok(used.size >= 8, `${p.id}: רק ${used.size} מונחים`);
    // אין סוגריים כפולים שנשארו בטקסט
    for (const l of p.lines) assert.ok(!parseLine(l).some((s) => /\[\[|\]\]/.test(s.text)), `${p.id}: ${l}`);
  }
});

test('שאלות: תשובה נכונה אחת והסבר לכל אפשרות', () => {
  for (const p of PASSAGES) {
    assert.equal(p.qs.length, 3, p.id);
    for (const q of [...p.qs, p.word]) {
      assert.equal(q.opts.filter((o) => o.ok).length, 1, `${p.id}: ${q.q}`);
      for (const o of q.opts) assert.ok(o.why.length > 10, `${p.id}: ${o.t}`);
    }
    // התשובה בשאלת המילה מופיעה בקטע, והתרגום שלה מופיע בשאלה
    const right = p.word.opts.find((o) => o.ok)!.t.toLowerCase();
    assert.ok(p.lines.join(' ').toLowerCase().includes(right), `${p.id}: ${right}`);
  }
});

test('זיהוי השיעור מהכתובת', () => {
  assert.equal(setFromPath('/topic/737001/technical-english/'), 'drive');
  assert.equal(setFromPath('/exam-prep-site/topic/737003/technical-english'), 'engine');
  for (const e of ['737911', '737913', '737921', '737923']) assert.equal(setFromPath(`/topic/${e}/technical-english`), 'ev');
  assert.equal(setFromPath('/topic/737919/technical-english/'), 'highvolt');
  assert.equal(setFromPath('/topic/97006/technical-english/'), 'engine');
  assert.equal(setFromPath('/topic/773701/technical-english/'), 'drive');
  assert.equal(setFromPath('/topic/97007/technical-english'), 'diag');
  assert.equal(setFromPath('/topic/97007/charging-starting'), null);
  assert.equal(setFromPath('/animations/'), null);
});

test('בחירת קטעים: שניים שונים, מהקבוצה הנכונה', () => {
  for (let i = 0; i < 50; i++) {
    const a = pickPassages('ev');
    assert.equal(a.length, 2); assert.notEqual(a[0].id, a[1].id); assert.ok(a.every((p) => p.set === 'ev'));
    const m = pickPassages(null);
    assert.equal(m.length, 2); assert.notEqual(m[0].id, m[1].id);
  }
});

test('parseLine: מונח עם מפתח נפרד', () => {
  assert.deepEqual(parseLine('a [[Big Word|bw]] b [[x]]'), [{ text: 'a ' }, { text: 'Big Word', key: 'bw' }, { text: ' b ' }, { text: 'x', key: 'x' }]);
});
