// קישורים בדפי ההדפסה: קישור יחסי מהסיכום הופך לנתיב מלא לפי דף הנושא. הרצה: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rebaseLinks } from '../src/lib/print.ts';

const base = '/exam-prep-site/topic/737003/chassis/';

test('איור, נושא באותו שאלון ונושא בשאלון אחר', () => {
  const html = '<img src="../../../figures/lessons/quarter-car.svg"><a href="../transmissions/">x</a><a href="../../97006/brakes/#abs">y</a>';
  assert.equal(
    rebaseLinks(html, base),
    '<img src="/exam-prep-site/figures/lessons/quarter-car.svg"><a href="/exam-prep-site/topic/737003/transmissions/">x</a><a href="/exam-prep-site/topic/97006/brakes/#abs">y</a>',
  );
});

test('קישור לשאלה מפנה לדף הנושא, קישור לכותרת נשאר בדף', () => {
  assert.equal(rebaseLinks('<a href="#q-737003-2024-spring-q10">q</a>', base), `<a href="${base}#q-737003-2024-spring-q10">q</a>`);
  assert.equal(rebaseLinks('<a href="#תפקיד">h</a>', base), '<a href="#תפקיד">h</a>');
});

test('קישורים מלאים וחיצוניים לא משתנים', () => {
  const html = '<a href="https://www.youtube.com/watch?v=1">a</a><img src="/exam-prep-site/figures/x.svg"><a href="mailto:a@b.c">m</a><div data-src="../x">d</div>';
  assert.equal(rebaseLinks(html, base), html);
});

test('בסיס שורש (בנייה מקומית)', () => {
  assert.equal(rebaseLinks('<img src="../../../figures/a.svg">', '/topic/97006/brakes/'), '<img src="/figures/a.svg">');
});
