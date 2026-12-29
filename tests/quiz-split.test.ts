// בחינת התמצאות: רק שאלות מאותו שאלון נכנסות לציון ב־97006; שאלות משאלון אחר עוברות לאתגר בלי ציון.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import YAML from 'yaml';
import { splitPool, quizMode, challengeExams, QUIZ_SIZE, SCORE_SAME_EXAM } from '../src/lib/quiz-split.ts';

const q = (exam: string, topic = 't') => ({ data: { exam, topic } });

test('ב־97006 שאלה מ־97007 עוברת לאתגר', () => {
  const { scored, challenge } = splitPool([q('97006'), q('97007'), q('97006'), q('97007')], '97006');
  assert.equal(scored.length, 2);
  assert.ok(scored.every((x) => x.data.exam === '97006'));
  assert.deepEqual(challengeExams(challenge), ['97007']);
});

test('בשאלוני משרד החינוך המאגר נשאר מעורב, בלי אתגר', () => {
  const { scored, challenge } = splitPool([q('737001'), q('97006'), q('97007')], '737001');
  assert.equal(scored.length, 3);
  assert.equal(challenge.length, 0);
  assert.ok(!SCORE_SAME_EXAM.has('737001'));
});

test('מצב הבחינה: עם ציון, רק אתגר, או בלי בחינה', () => {
  assert.equal(quizMode(QUIZ_SIZE, 0), 'scored');
  assert.equal(quizMode(14, 35), 'scored');
  assert.equal(quizMode(0, 40), 'challenge');
  assert.equal(quizMode(5, 9), null);
});

// המאגר האמיתי: אותו חישוב כמו quizPool (בלי סינון הכפילויות, שרק מקטין את המספרים)
const Q = 'src/content/questions';
const T = 'src/content/topics';
const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const front = (f: string) => YAML.parse(readFileSync(f, 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/)![1]);
const closed = walk(Q).filter((f) => f.endsWith('.md')).map(front).filter((d) => d.kind === 'closed' && d.options?.length && d.answer);
const pool = (topic: string) => {
  const ids = new Set([topic, ...(front(`${T}/${topic}.md`).quizFrom ?? [])]);
  return closed.filter((d) => ids.has(d.topic)).map((d) => ({ data: d }));
};

test('בלמים 97006: הציון רק משאלות 97006, ושאלות 97007 באתגר', () => {
  const { scored, challenge } = splitPool(pool('97006/brakes'), '97006');
  assert.ok(scored.length >= QUIZ_SIZE, `רק ${scored.length} שאלות לציון`);
  assert.ok(scored.every((x) => x.data.exam === '97006'));
  assert.ok(challenge.length > 0 && challenge.every((x) => x.data.exam === '97007'));
  assert.equal(quizMode(scored.length, challenge.length), 'scored');
});

test('יסודות החשמל 97006: אין שאלות 97006 במאגר, ולכן רק אתגר בלי ציון', () => {
  const { scored, challenge } = splitPool(pool('97006/electricity-basics'), '97006');
  assert.equal(quizMode(scored.length, challenge.length), 'challenge');
});
