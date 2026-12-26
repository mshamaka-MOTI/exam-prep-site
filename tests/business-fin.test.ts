import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  breakEven, profitAt, contribution, annualDep, bookValue, ioState, genBe, genDep,
  revenueAt, totalCostAt, FORM_CASES, STMT_ITEMS, COST_ITEMS,
} from '../src/lib/businessFin.ts';

// מעבדת ניהול עסקי: החישובים זהים לדוגמאות שבשיעור 737001/business
test('נקודת איזון: הדוגמה הפתורה והשאלה בשיעור', () => {
  assert.equal(contribution(300, 100), 200);
  assert.equal(breakEven(60000, 300, 100), 300);
  assert.equal(profitAt(60000, 300, 100, 250), -10000, '250 שעות: הפסד 10,000');
  assert.equal(profitAt(60000, 300, 100, 300), 0);
  assert.equal(breakEven(40000, 250, 50), 200);
  assert.equal(breakEven(1000, 100, 100), Infinity, 'בלי תרומה אין נקודת איזון');
  // בנקודת האיזון ההכנסות שוות להוצאות
  assert.equal(revenueAt(300, 300), totalCostAt(60000, 100, 300));
});

test('פחת: הדוגמה מ־737001/2022-spring/q04 (חיים ארוכים = פחת שנתי קטן)', () => {
  assert.equal(annualDep(100000, 10), 10000);
  assert.equal(annualDep(100000, 5), 20000);
  assert.equal(bookValue(100000, 5, 2), 60000);
  assert.equal(bookValue(100000, 5, 9), 0);
  assert.ok(annualDep(80, 8) < annualDep(80, 4));
});

test('תשומות ותפוקות', () => {
  assert.equal(ioState(120, 100), 'loss');
  assert.equal(ioState(100, 120), 'profit');
  assert.equal(ioState(100, 100), 'even');
});

test('מחוללים: תשובות שלמות וחיוביות', () => {
  for (let i = 0; i < 300; i++) {
    const b = genBe();
    assert.equal(breakEven(b.fixed, b.price, b.varCost), b.be);
    assert.ok(Number.isInteger(b.be) && b.be > 0 && b.price > b.varCost);
    const d = genDep();
    assert.equal(annualDep(d.cost, d.life), d.annual);
    assert.ok(Number.isInteger(d.cost));
  }
});

test('מאגרים: שתי התשובות מופיעות, והסברים לכל אפשרות', () => {
  assert.ok(FORM_CASES.some((c) => c.ans === 'osek') && FORM_CASES.some((c) => c.ans === 'co'));
  for (const c of FORM_CASES) assert.ok(c.osek.length > 20 && c.co.length > 20 && c.t.length > 20);
  assert.ok(STMT_ITEMS.some((c) => c.ans === 'bs') && STMT_ITEMS.some((c) => c.ans === 'pl'));
  assert.equal(COST_ITEMS.filter((c) => c.ans === 'fixed').length, 4);
});

test('שאלות התרגול במעבדה קיימות ובנושא 737001/business', () => {
  const src = readFileSync('src/components/labs/BusinessFinLab.astro', 'utf8');
  const ids = [...src.matchAll(/id: '(737001\/[^']+)'/g)].map((m) => m[1]);
  assert.ok(ids.length >= 4);
  for (const id of ids) {
    const f = `src/content/questions/${id}.md`;
    assert.ok(existsSync(f), 'אין שאלה: ' + id);
    assert.match(readFileSync(f, 'utf8'), /^topic: "737001\/business"/m, id);
  }
});
