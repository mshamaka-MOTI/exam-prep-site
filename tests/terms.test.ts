import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findTerms } from '../src/lib/terms.ts';

const has = (text: string, ...words: string[]) => {
  const t = findTerms(text);
  assert.equal(t.length, words.length, text + ' => ' + t.join(' | '));
  words.forEach((w) => assert.ok(t.some((x) => x.includes(w)), text + ' חסר ' + w));
};
test('מזהה את הזוויות בכל הכתיבים', () => {
  has('הגדירו את המושג Camber', 'שפיעת אופן');
  has('זווית השפיעה וזווית קדם־האופן.', 'שפיעת אופן', 'קדם אופן');
  has('הפרש הקאסטר', 'קדם אופן');
  has('קסטור חיובי', 'קדם אופן');
  has('הגדירו את המושג Toe', 'התכנסות אופנים', 'התבדרות אופנים');
  has('התכנסות (Toe-in) חיובית', 'התכנסות אופנים');
  has('התבדרות אופנים', 'התבדרות אופנים');
  has('זווית צידוד יד הסרן לא תקינה', 'צידוד');
});
test('לא מזהה מילים דומות', () => {
  for (const t of ['כיצד משפיעה המידה H', 'היא השפיעה על המנוע', 'closed-toe shoes', 'מנועי צידוד וגובה', 'שתי התכנסויות אור', 'SAIC']) has(t);
});
