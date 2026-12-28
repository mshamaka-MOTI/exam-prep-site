import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { HELD_QUESTIONS, heldNumbers } from '../src/data/held-questions.ts';

const Q = 'src/content/questions';
const NOTE = 'הנספח המקורי לא צורף';
const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));

test('כל שאלה מוחזקת קיימת כקובץ, בלי כפילויות', () => {
  assert.equal(new Set(HELD_QUESTIONS).size, HELD_QUESTIONS.length);
  for (const id of HELD_QUESTIONS) assert.ok(existsSync(`${Q}/${id}.md`), id);
});

test('שאלה שהנספח שלה חסר מוחזקת, ושאלה מוחזקת היא רק כזו', () => {
  const missing = walk(Q).filter((f) => f.endsWith('.md') && readFileSync(f, 'utf8').includes(NOTE))
    .map((f) => f.replace(/\\/g, '/').slice(Q.length + 1, -3));
  assert.deepEqual(missing.sort(), [...HELD_QUESTIONS].sort());
});

test('אין בשיעורים קישור לשאלה מוחזקת', () => {
  for (const f of walk('src/content/topics')) {
    const s = readFileSync(f, 'utf8');
    for (const id of HELD_QUESTIONS) assert.ok(!s.includes('#q-' + id.replace(/\//g, '-')), `${f}: ${id}`);
  }
});

test('מספרי השאלות לפי מועד', () => {
  for (const s of ['2023-spring-a', '2023-spring-b'])
    assert.deepEqual(heldNumbers('97007', s), HELD_QUESTIONS.filter((id) => id.includes(`/${s}/`)).map((id) => Number(id.slice(-2))));
  assert.deepEqual(heldNumbers('97007', '2026-summer-a'), []);
});
