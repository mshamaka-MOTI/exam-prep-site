// "הכי שימושי לשאלון שלך": סדר המעבדות לפי משקל הנושא בבחינות העבר.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rankLabs, USEFUL_COUNT } from '../src/lib/anim-rank.ts';

const w = { '97006/brakes': 1, '97006/engine': 0.5, '97006/lighting': 0.2, '97006/rare': 0 };

test('המעבדה של הנושא הנפוץ ביותר בבחינות ראשונה', () => {
  const ids = rankLabs([
    { id: 'light', topics: ['97006/lighting'] },
    { id: 'abs', topics: ['97006/brakes'] },
    { id: 'turbo', topics: ['97006/engine'] },
  ], w);
  assert.deepEqual(ids, ['abs', 'turbo', 'light']);
});

test('נושא בלי שאלות בבחינות, או משאלון אחר, לא נכנס', () => {
  assert.deepEqual(rankLabs([{ id: 'x', topics: ['97006/rare'] }, { id: 'y', topics: ['737001/air-brakes'] }], w), []);
});

test('מעבדה שמופיעה בכמה נושאים נספרת פעם אחת, ותיקו מוכרע לפי מספר הנושאים', () => {
  const ids = rankLabs([
    { id: 'a', topics: ['97006/brakes'] },
    { id: 'b', topics: ['97006/brakes', '97006/engine'] },
    { id: 'a', topics: ['97006/engine'] },
  ], w);
  assert.deepEqual(ids, ['b', 'a']);
});

test(`לכל היותר ${USEFUL_COUNT}`, () => {
  const labs = Array.from({ length: 20 }, (_, i) => ({ id: 'l' + i, topics: ['97006/brakes'] }));
  assert.equal(rankLabs(labs, w).length, USEFUL_COUNT);
});

test('דף האנימציות הבנוי: קטגוריות סגורות, ולכל כרטיס רשימת נושאים (dist)', async (t) => {
  const { existsSync, readFileSync } = await import('node:fs');
  const f = 'dist/animations/index.html';
  if (!existsSync(f)) return t.skip('אין תיקיית dist: מריצים קודם npm run build');
  const html = readFileSync(f, 'utf8');
  const secs = [...html.matchAll(/<details class="anim-sec"[^>]*>/g)].map((m) => m[0]);
  assert.ok(secs.length >= 5, `נמצאו ${secs.length} קטגוריות`);
  assert.ok(secs.every((s) => !/\bopen\b/.test(s)), 'קטגוריה פתוחה כברירת מחדל');
  const cards = [...html.matchAll(/<li class="anim-card card"[^>]*>/g)].map((m) => m[0]);
  assert.ok(cards.length > 50 && cards.every((c) => /data-topics="[^"]+"/.test(c)));
  assert.match(html, /class="anim-useful"[^>]*hidden/);
});
