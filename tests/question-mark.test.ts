// "איך הלך לך?": בשאלה סגורה השורה מוסתרת עד שהסטודנט ענה (src/components/Question.astro).
// לפני התיקון אפשר היה ללחוץ "הצלחתי" בלי לענות, והשאלה נספרה כמוצלחת בחזרות ובמוכנות.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

test('Question.astro: השורה מוסתרת בשאלה סגורה ונפתחת רק אחרי הבדיקה', () => {
  const src = readFileSync('src/components/Question.astro', 'utf8');
  assert.match(src, /<footer class="mark" hidden=\{d\.kind === 'closed'\}>/);
  const check = src.slice(src.indexOf('const check = (b: HTMLButtonElement)'), src.indexOf('opts.forEach((b) =>'));
  assert.match(check, /checked = true;[\s\S]*footer\.mark'\)!\.hidden = false/);
  assert.match(readFileSync('src/styles/global.css', 'utf8'), /\.mark\[hidden\] \{ display: none; \}/);
});

test('בדף הנושא הבנוי: סגורה מוסתרת, פתוחה גלויה (dist)', (t) => {
  const f = 'dist/topic/97006/brakes/index.html';
  if (!existsSync(f)) return t.skip('אין תיקיית dist: מריצים קודם npm run build');
  const html = readFileSync(f, 'utf8');
  const cards = [...html.matchAll(/<article class="question"[^>]*data-kind="(open|closed)"[\s\S]*?<\/article>/g)];
  assert.ok(cards.length > 10, 'לא נמצאו שאלות בדף');
  for (const [card, kind] of cards) {
    const footer = card.match(/<footer class="mark"[^>]*>/)![0];
    assert.equal(/\bhidden\b/.test(footer), kind === 'closed', `${kind}: ${footer}`);
  }
});
