// יחידת אנגלית טכנית בכל שאלון פעיל. 97006, 773701 ו־737919 קיבלו אותה בדצמבר 2026, אחרי שאר השאלונים.
// היחידה החדשה נוספת בסוף (קורס אחרון, order אחרון), כדי שסדר הנושאים והתוכנית האישית של מי שכבר התקדם לא ישתנו.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import YAML from 'yaml';
import { exams } from '../src/data/exams.ts';
import { setFromPath } from '../src/lib/tech-reading.ts';

const ACTIVE = exams.filter((e) => e.active);
const NEW = ['97006', '773701', '737919'];
const T = 'src/content/topics';
const Q = 'src/content/questions';
const split = (path: string) => {
  const raw = readFileSync(path, 'utf8');
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/)!;
  return { data: YAML.parse(m[1]), body: m[2] };
};
const lesson = (code: string) => split(`${T}/${code}/technical-english.md`);
const unitQs = (code: string) =>
  ['english', 'english-read'].flatMap((dir) =>
    existsSync(`${Q}/${code}/${dir}`)
      ? readdirSync(`${Q}/${code}/${dir}`).filter((f) => f.endsWith('.md')).map((f) => ({ id: `${code}/${dir}/${f.slice(0, -3)}`, ...split(`${Q}/${code}/${dir}/${f}`) }))
      : [],
  );

test('לכל שאלון פעיל יש יחידת אנגלית טכנית בקורס english', () => {
  for (const e of ACTIVE) {
    assert.ok(existsSync(`${T}/${e.code}/technical-english.md`), `${e.code}: אין יחידת אנגלית`);
    assert.equal(lesson(e.code).data.exam, e.code);
    assert.equal(lesson(e.code).data.course, 'english', e.code);
    assert.ok(e.courses?.some((c) => c.id === 'english'), `${e.code}: אין קורס english`);
  }
});

test('ביחידות החדשות: הקורס והשיעור אחרונים, וסדר הנושאים הקיים לא זז', () => {
  for (const code of NEW) {
    const e = exams.find((x) => x.code === code)!;
    assert.equal(e.courses!.at(-1)!.id, 'english', `${code}: הקורס לא אחרון`);
    assert.equal(e.courses!.at(-1)!.name, 'אנגלית טכנית');
    const own = lesson(code).data.order as number;
    const others = readdirSync(`${T}/${code}`).filter((f) => f !== 'technical-english.md').map((f) => split(`${T}/${code}/${f}`).data.order as number);
    assert.ok(others.every((o) => o < own), `${code}: order ${own} לא אחרון`);
  }
});

test('ביחידות החדשות: 10 שאלות סגורות תקינות ושני מסמכים עם שאלה פתוחה וסגורה', () => {
  for (const code of NEW) {
    const qs = unitQs(code);
    const closed = qs.filter((q) => q.data.kind === 'closed');
    const open = qs.filter((q) => q.data.kind === 'open');
    assert.equal(qs.length, 14, code);
    assert.equal(closed.length, 12, code);
    assert.equal(open.length, 2, code);
    for (const q of qs) {
      assert.equal(q.data.exam, code, q.id);
      assert.equal(q.data.topic, `${code}/technical-english`, q.id);
      assert.equal(q.data.sitting, undefined, `${q.id}: שאלת תרגול לא משויכת למועד`);
      assert.match(q.data.source.label, /^תרגול מוטיטק/, q.id);
      assert.match(q.body, /<div class="en-text">/, `${q.id}: אין קטע באנגלית`);
      assert.match(q.body, /<!-- solution -->/, q.id);
      // שאלה מוצגת בכמה דפים בעומקים שונים, ולכן בלי קישורים יחסיים
      assert.doesNotMatch(q.body, /\]\(\.\.\//, `${q.id}: קישור יחסי`);
    }
    for (const q of closed) {
      assert.equal(q.data.options.length, 4, q.id);
      assert.ok(q.data.answer >= 1 && q.data.answer <= 4, q.id);
      assert.equal(q.data.optionNotes?.length, 4, `${q.id}: חסר הסבר לכל תשובה`);
      // ההסבר לתשובה הנכונה לא פותח ב"נכון": הכותרת "למה X נכונה:" כבר אומרת את זה (tests/feedback-content.test.ts)
      assert.doesNotMatch(q.data.optionNotes[q.data.answer - 1], /^נכון/, `${q.id}: ההסבר לתשובה הנכונה`);
      const letter = 'אבגד'[q.data.answer - 1];
      assert.match(q.body, new RegExp(`\\*\\*התשובה הנכונה: ${letter}\\.\\*\\*`), `${q.id}: הפתרון לא תואם את answer`);
      assert.equal(new Set(q.data.options).size, 4, `${q.id}: תשובה כפולה`);
    }
    // לכל מסמך: שאלה פתוחה (read) ושאלה סגורה (check) על אותו קטע
    for (const r of open.filter((q) => q.id.endsWith('-read'))) {
      const c = qs.find((q) => q.id === r.id.replace(/-read$/, '-check'))!;
      assert.ok(c, `${r.id}: אין שאלת check`);
      const text = (q: { body: string }) => q.body.match(/<div class="en-text">([\s\S]*?)<\/div>/)![1].trim();
      assert.equal(text(c), text(r), `${r.id}: הקטע שונה בין read ל־check`);
    }
  }
});

test('ביחידות החדשות: בדיקות ההבנה תקינות, והקישורים מובילים לשיעורים ולשאלות קיימים', () => {
  for (const code of NEW) {
    const { body } = lesson(code);
    const checks = [...body.matchAll(/<div class="check" data-ok="(\d)">([\s\S]*?)<\/div>/g)];
    assert.ok(checks.length >= 3, code);
    for (const [, ok, html] of checks) assert.ok(Number(ok) >= 1 && Number(ok) <= (html.match(/^- /gm) ?? []).length, `${code}: ${html.slice(0, 60)}`);
    for (const [, slug, hash] of body.matchAll(/\]\(\.\.\/([a-z0-9-]+)\/(#[^)]*)?\)/g)) {
      assert.ok(existsSync(`${T}/${code}/${slug}.md`), `${code}: קישור לשיעור שלא קיים: ${slug}`);
      if (!hash) continue;
      // עוגן לשאלה רשמית: #q-<שאלון>-<מועד>-<שאלה>, והשאלה שייכת לשיעור שבקישור
      const m = hash.match(/^#q-(\d+)-(\d{4}-[a-z]+(?:-[ab])?)-(q\d+)$/)!;
      assert.ok(m, `${code}: עוגן לא מוכר ${hash}`);
      const f = `${Q}/${m[1]}/${m[2]}/${m[3]}.md`;
      assert.ok(existsSync(f), `${code}: השאלה ${hash} לא קיימת`);
      assert.equal(split(f).data.topic, `${code}/${slug}`, `${code}: ${hash} לא בשיעור ${slug}`);
    }
    assert.match(body, /<div data-lab-slot="tech-reading"><\/div>/, code);
    assert.ok(lesson(code).data.labs.includes('tech-reading'), code);
  }
});

test('מעבדת הקריאה בוחרת קבוצת קטעים בכל שיעור אנגלית', () => {
  for (const e of ACTIVE) assert.notEqual(setFromPath(`/topic/${e.code}/technical-english/`), null, e.code);
  assert.equal(setFromPath('/topic/97006/technical-english/'), 'engine');
  assert.equal(setFromPath('/topic/773701/technical-english/'), 'drive');
  assert.equal(setFromPath('/topic/737919/technical-english/'), 'highvolt');
  assert.equal(setFromPath('/topic/97006/brakes/'), null);
});
