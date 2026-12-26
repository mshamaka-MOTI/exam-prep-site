import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  LICENSE_STEPS, nextStep, AUTHS, AUTH_ITEMS, CRITERIA, makeLots, QUOTE_REQUIRED, QUOTE_EXTRA,
  billHours, quoteTotal, makeQuote, PARTS, PART_KIND, LAW_NUMS, northDoor, doorFacing, ZONES, shuffle,
} from '../src/lib/garageSetup.ts';

// מעבדת הקמת המוסך: המודל תואם לשיעור 737001/garage-setup
const lesson = readFileSync('src/content/topics/737001/garage-setup.md', 'utf8');

// מחולל אקראי קבוע, כדי שהבדיקות יחזרו על עצמן
const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

test('שלבי רישיון עסק לפי הסדר', () => {
  assert.equal(LICENSE_STEPS.length, 4);
  assert.match(LICENSE_STEPS[0], /הגשת בקשה/);
  assert.match(LICENSE_STEPS[3], /ביקורת/);
  assert.equal(nextStep(0), 1); assert.equal(nextStep(2), 3); assert.equal(nextStep(3), null);
  for (const w of ['כיבוי אש', 'בריאות ותברואה', 'איכות הסביבה', 'תשלום אגרה']) assert.ok(lesson.includes(w), w);
});

test('מי אחראי: כל גוף מופיע בשיעור', () => {
  for (const a of Object.values(AUTHS)) assert.ok(lesson.includes(a), a);
  const used = new Set(AUTH_ITEMS.map((x) => x.auth));
  assert.equal(used.size, 4, 'כל ארבעת הגופים בשימוש');
});

test('מגרשים: אחד טוב, שניים עם פגם אחד שונה, שלוש שורות לכל מגרש', () => {
  for (let s = 1; s < 200; s++) {
    const { lots, best } = makeLots(seeded(s));
    assert.equal(lots.length, 3);
    assert.equal(lots[best].flaw, null);
    const flaws = lots.filter((l) => l.flaw).map((l) => l.flaw!.id);
    assert.equal(flaws.length, 2); assert.notEqual(flaws[0], flaws[1]);
    for (const l of lots) {
      assert.equal(l.lines.length, 3);
      assert.equal(new Set(l.lines).size, 3);
      const bads = l.lines.filter((t) => CRITERIA.some((c) => c.bad === t)).length;
      assert.equal(bads, l.flaw ? 1 : 0);
    }
  }
  assert.ok(lesson.includes('יפנה לצפון') && lesson.includes('אבק ורעש') && lesson.includes('מגרש פינתי'));
});

test('הצעת מחיר: חמישה פרטי חובה, והתוספות לא ברשימה', () => {
  assert.equal(QUOTE_REQUIRED.length, 5);
  for (const k of ['הפעולות', 'שעות העבודה', 'מוצרי התעבורה', 'היקף האחריות', 'פירוט התשלומים']) assert.ok(lesson.includes(k), k);
  for (const x of QUOTE_EXTRA) assert.ok(!QUOTE_REQUIRED.includes(x as never));
});

test('חישוב הצעת מחיר: שעות היצרן הן המרב', () => {
  assert.equal(billHours(4, 2.5), 2.5);
  assert.equal(billHours(1.5, 2), 1.5);
  assert.equal(quoteTotal(4, 2.5, 300, 450), 2.5 * 300 + 450);
  for (let s = 1; s < 200; s++) {
    const q = makeQuote(seeded(s));
    assert.ok(q.maker >= 1 && q.maker <= 4 && q.estimate > 0);
    assert.ok(Number.isInteger(quoteTotal(q.estimate, q.maker, q.rate, q.parts) * 2));
  }
  assert.ok(lesson.includes('זמן המרבי'));
});

test('סוגי חלקים ומספרים מהחוק מופיעים בשיעור', () => {
  for (const k of Object.keys(PART_KIND)) assert.ok(PARTS.some((p) => p.kind === k), k);
  for (const w of ['מקורי', 'חליפי', 'משופץ', 'שלא מתאים לדגם הרכב']) assert.ok(lesson.includes(w), w);
  for (const n of LAW_NUMS) {
    assert.ok(n.why.includes(`>${n.a}<`), 'התשובה בהסבר: ' + n.q);
    if (n.a > 1) assert.match(lesson, new RegExp(`\\b${n.a}\\b`), 'המספר בשיעור: ' + n.a);
  }
});

test('כיוון המבנה: הפתח שפונה לצפון', () => {
  assert.equal(northDoor(0), 0); assert.equal(northDoor(90), 1); assert.equal(northDoor(180), 2); assert.equal(northDoor(270), 3);
  assert.equal(doorFacing(0, 0), 'צפון'); assert.equal(doorFacing(1, 0), 'מזרח');
  assert.equal(doorFacing(2, 0), 'דרום'); assert.equal(doorFacing(3, 0), 'מערב');
  assert.equal(doorFacing(0, 1), 'מערב'); assert.equal(doorFacing(3, 2), 'מזרח');
});

test('אזורים וערבוב', () => {
  for (const k of ['separator', 'hazmat', 'store', 'bays', 'office', 'reception', 'welfare', 'drain', 'sewer']) assert.ok(ZONES[k], k);
  assert.ok(lesson.includes('מאצרה') && lesson.includes('בור מפריד שומנים'));
  const a = [1, 2, 3, 4, 5];
  assert.deepEqual(shuffle(a, seeded(3)).sort(), a);
});
