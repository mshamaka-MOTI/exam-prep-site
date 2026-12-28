// חלון הכניסה: המיקוד עובר לשדה המייל (src/layouts/Base.astro), ולא לכפתור הנגישות שבראש החלון.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync('src/layouts/Base.astro', 'utf8').replace(/\r\n/g, '\n');
const fn = (name: string) => {
  const i = src.indexOf(`const ${name} = `);
  assert.ok(i > 0, `לא נמצאה ${name}`);
  return src.slice(i, src.indexOf('\n      };', i));
};

test('פתיחת החלון מעבירה את המיקוד אחרי showModal', () => {
  const open = fn('openGate');
  assert.ok(open.indexOf('focusFirst()') > open.indexOf('gate.showModal()'));
});

test('בשלב הכניסה המיקוד הוא על המייל; אצל מרצה על המייל או הסיסמה', () => {
  const f = fn('focusFirst');
  assert.match(f, /cur === 'login' \? F\('email'\)/);
  assert.match(f, /cur === 'lect' \? F\(F\('lemail'\)\.value \? 'lpass' : 'lemail'\)/);
});

test('מעבר בין סטודנט למרצה מעביר את המיקוד לשדה הראשון', () => {
  const i = src.indexOf(".gate-tab').forEach((b) => b.addEventListener('click'");
  assert.match(src.slice(i, i + 300), /focusFirst\(\)/);
});
