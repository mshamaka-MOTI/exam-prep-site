import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shortSlots, targets, pickedCounts, pickFromTopics, scaleSecs, scaleMinutes, maxPoints, timeText, type Row, type Sec, type Slot } from '../src/lib/simbuild.ts';

const slots = (sec: number, kind: string, part: string, n: number): Slot[] => Array.from({ length: n }, (_, i) => ({ sec, kind, part, topic: 't' + (i % 5) }));
// מה"ט: 25 סגורות (עונים על 20) ו־7 פתוחות (עונים על 4)
const MAHAT: Sec[] = [{ part: 'סגורות', kind: 'closed', take: 20, pts: 2, cap: null }, { part: 'פתוחות', kind: 'open', take: 4, pts: 15, cap: null }];
const mahat = [...slots(0, 'closed', '', 25), ...slots(1, 'open', '', 7)];
// יג–יד: ארבעה פרקים, 16 שאלות, עונים על 10
const MOE: Sec[] = [{ part: 'ארבעה פרקים', kind: 'any', take: 10, pts: 10, cap: null }];
const moe = [...slots(0, 'open', 'א', 4), ...slots(0, 'open', 'ב', 5), ...slots(0, 'open', 'ג', 5), ...slots(0, 'open', 'ד', 2)];
// מבחן השלמה: 12 סגורות עם תקרה של 40, ו־3 מתוך 6 פתוחות
const HS: Sec[] = [{ part: 'א', kind: 'closed', take: null, pts: 4, cap: 40 }, { part: 'ב', kind: 'open', take: 3, pts: 20, cap: null }];
const hs = [...slots(0, 'closed', 'א', 12), ...slots(1, 'open', 'ב', 6)];

test('מבחן קצר: חצי מהשאלות בכל חלק, ולפחות אחת מכל פרק', () => {
  for (let i = 0; i < 50; i++) {
    const a = shortSlots(mahat, MAHAT);
    assert.deepEqual([a.filter((x) => mahat[x].sec === 0).length, a.filter((x) => mahat[x].sec === 1).length], [13, 4]);
    const b = shortSlots(moe, MOE);
    assert.equal(b.length, 8);
    assert.equal(new Set(b).size, 8);
    assert.deepEqual([...new Set(b.map((x) => moe[x].part))], ['א', 'ב', 'ג', 'ד']);
    assert.deepEqual(b, [...b].sort((x, y) => x - y));
  }
});

test('מבחן קצר: כללי המענה, הניקוד והזמן קטנים באותו יחס', () => {
  const c = targets(mahat, MAHAT, true);
  const s = scaleSecs(mahat, MAHAT, c);
  assert.deepEqual(s.map((x) => x.take), [10, 2]);
  assert.deepEqual(scaleSecs(moe, MOE, [8]).map((x) => x.take), [5]);
  assert.equal(scaleMinutes(240, moe, MOE, [8]), 120);
  assert.equal(scaleMinutes(240, mahat, MAHAT, c), 120);
  const h = scaleSecs(hs, HS, targets(hs, HS, true));
  assert.deepEqual(h.map((x) => [x.take, x.cap]), [[null, 20], [2, null]]);
  assert.deepEqual(maxPoints(h, [6, 3]), [20, 40]);
});

test('מבחן מלא: כלום לא משתנה', () => {
  for (const [t, s, m] of [[mahat, MAHAT, 240], [moe, MOE, 240], [hs, HS, 180]] as const) {
    const c = targets(t, s, false);
    assert.deepEqual(scaleSecs(t, s, c), s);
    assert.equal(scaleMinutes(m, t, s, c), m);
  }
});

const bank = (t: string, closed: number, open: number): Row[] => [
  ...Array.from({ length: closed }, (_, i) => [`${t}/c${i}`, t, 1] as Row),
  ...Array.from({ length: open }, (_, i) => [`${t}/o${i}`, t, 0] as Row),
];
const index = [...bank('a', 40, 6), ...bank('b', 10, 0), ...bank('c', 5, 9)];

test('מבחן לפי נושאים: רק מהנושאים שנבחרו, בלי כפילויות, וכל הנושאים מיוצגים', () => {
  const p = pickFromTopics(mahat, MAHAT, index, ['a', 'c'], false);
  assert.equal(p.length, 32);
  assert.equal(new Set(p.map((x) => x.id)).size, 32);
  assert.deepEqual([...new Set(p.map((x) => x.topic))].sort(), ['a', 'c']);
  assert.ok(p.every((x) => (x.sec === 0) === /\/c\d/.test(x.id)));
  assert.equal(p.filter((x) => x.sec === 0 && x.topic === 'c').length, 5);
});

test('מבחן לפי נושאים: אם אין מספיק שאלות, הבחינה מתקצרת והציון נשאר הוגן', () => {
  const c = pickedCounts(mahat, MAHAT, index, ['b'], false);
  assert.deepEqual(c, [10, 0]);
  const s = scaleSecs(mahat, MAHAT, c);
  assert.deepEqual(s.map((x) => x.take), [8, 0]);
  assert.equal(pickFromTopics(mahat, MAHAT, index, ['b'], false).length, 10);
  assert.deepEqual(pickedCounts(mahat, MAHAT, index, [], false), [0, 0]);
});

test('מבחן לפי נושאים: קודם שאלות שעוד לא נענו, וקודם מהסוג שבבחינה', () => {
  const seen = (id: string) => /o[0-3]$/.test(id);
  const p = pickFromTopics(moe, MOE, index, ['a'], true, seen);
  assert.equal(p.length, 8);
  assert.ok(p.slice(0, 2).every((x) => /o[45]$/.test(x.id)));
  assert.equal(p.filter((x) => /\/o/.test(x.id)).length, 6);
});

test('זמן במילים', () => {
  assert.deepEqual([45, 60, 110, 120, 240, 125].map(timeText), ['45 דקות', 'שעה', 'שעה ו־50 דקות', 'שעתיים', '4 שעות', 'שעתיים ו־5 דקות']);
});
