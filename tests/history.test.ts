// שחזור העבודה מהחשבון: מה השרת מחזיר (feedback/apps-script.gs, history_) ואיך זה נכנס לדפדפן (src/lib/history.ts)
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, String(v)),
  removeItem: (k: string) => void store.delete(k),
};
beforeEach(() => store.clear());
const { mergeHistory, readLesson } = await import('../src/lib/history.ts');
const { mark, quizHist, readDays, readHist } = await import('../src/lib/progress.ts');

const NOW = Date.now();
const at = (min: number) => new Date(NOW - min * 60e3);

// ---- קוד השרת האמיתי, מול גיליון מדומה ----
function server(tabs: Record<string, unknown[][]>) {
  const sheet = (name: string) => tabs[name] && {
    getLastRow: () => tabs[name].length + 1,
    getRange: (_r: number, _c: number, n: number, cols: number) => ({ getValues: () => tabs[name].slice(0, n).map((x) => Array.from({ length: cols }, (_, i) => x[i] ?? '')) }),
  };
  const props = new Map([['AUTH_SECRET', 'test']]);
  const ctx = vm.createContext({
    console, Date, // אותו Date כמו בבדיקה, כדי ש-instanceof יעבוד
    SpreadsheetApp: { openById: () => ({ getSheetByName: (n: string) => sheet(n) ?? null }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k: string) => props.get(k) ?? null, setProperty: (k: string, v: string) => props.set(k, v) }) },
    CacheService: { getScriptCache: () => ({ get: () => null, put() {}, remove() {} }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t: string) => ({ setMimeType: () => t }) },
    Utilities: {
      computeHmacSha256Signature: (t: string, s: string) => [...(s + t)].map((c) => c.charCodeAt(0) % 256),
      base64EncodeWebSafe: (b: number[]) => Buffer.from(b).toString('base64url'),
      formatDate: (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(d),
    },
  });
  vm.runInContext(readFileSync(new URL('../feedback/apps-script.gs', import.meta.url), 'utf8'), ctx);
  const call = (req: object) => JSON.parse(ctx.auth_(req));
  const dropSeen = (sh: unknown, list: unknown[][]) => ctx.dropSeen_(sh, list) as unknown[][];
  return { dropSeen, call, token: (e: string) => ctx.token_(e) as string };
}
const P = (min: number, mail: string, q: string, r: string, kind = 'closed', topic = '97006/brakes') => [at(min), 'א', mail, 'כיתה', topic, q, 'כותרת', kind, r, 'auto', true, '/', '', false, true];
const Q = (min: number, mail: string, score: number, wrong = '', good = '') => [at(min), 'א', mail, 'כיתה', '97006/brakes', 'בחינה', score, score / 10, 10, wrong, true, good];
const srv = () => server({
  תרגול: [P(100, 'A@x.com', '97006/q1', 'bad'), P(50, 'a@x.com', '97006/q1', 'good'), P(50, 'a@x.com', '97006/q1', 'good'), P(40, 'b@x.com', '97006/q2', 'bad'),
    P(30, 'a@x.com', 'lab/brakes/t1', 'good', 'lab'), P(-180, 'a@x.com', '97006/q5', 'partial')],
  ציונים: [Q(20, 'a@x.com', 80, '97006/q3 97006/q1', '97006/q4'), Q(19.95, 'a@x.com', 80, '97006/q3 97006/q1', '97006/q4'), Q(5, 'a@x.com', 90)],
  לימוד: [[at(60), 'א', 'a@x.com', 'כיתה', '97006/brakes', 'בלמים', 4, 9, true], [at(59), 'א', 'a@x.com', 'כיתה', '97006/brakes', 'בלמים', 5, 20, true]],
});

test('שרת: בלי אסימון תקף לא מחזירים כלום, וסטודנט לא מקבל נתונים של אחר', () => {
  const s = srv();
  assert.deepEqual(s.call({ a: 'history', email: 'a@x.com', token: 'x' }), { ok: false, err: 'auth' });
  assert.deepEqual(s.call({ a: 'history', email: 'a@x.com', token: s.token('b@x.com') }), { ok: false, err: 'auth' });
  const b = s.call({ a: 'history', email: 'b@x.com', token: s.token('b@x.com') });
  assert.deepEqual(Object.keys(b.marks), ['97006/q2']);
  assert.deepEqual(b.quizzes, {});
});
test('שרת: הסימון האחרון, בלי הגשות כפולות ובלי תאריכים בעתיד', () => {
  const s = srv();
  const a = s.call({ a: 'history', email: 'a@x.com', token: s.token('a@x.com') });
  assert.equal(a.marks['97006/q1'][1], 'bad'); // הטעות בבחינה מאוחרת מהתרגול
  assert.equal(a.marks['97006/q1'][2], undefined); // אבל השאלה כבר תורגלה
  assert.deepEqual(a.marks['97006/q3'].slice(1), ['bad', 'q']);
  assert.deepEqual(a.marks['97006/q4'].slice(1), ['good', 'q']);
  assert.ok(a.marks['97006/q5'][0] <= Date.now()); // שעון שמקדים ב-3 שעות
  assert.deepEqual(a.quizzes['97006/brakes'].map((x: number[]) => x[1]), [80, 90]);
  assert.deepEqual(a.lessons['97006/brakes'], [4, 9]);
  assert.deepEqual(a.labs, { 'lab/brakes/t1': 'good' });
  assert.equal(Object.values(a.days as Record<string, number>).reduce((x, y) => x + y, 0), 23); // 3 תשובות ו-2 בחינות של 10
  assert.ok(!JSON.stringify(a).includes('x.com'));
});
test('מכשיר חדש: הכול חוזר', () => {
  const s = srv();
  assert.ok(mergeHistory(s.call({ a: 'history', email: 'a@x.com', token: s.token('a@x.com') })) > 0);
  assert.equal(store.get('rp:97006/q5'), 'partial');
  assert.equal(readHist()['97006/q3'][2], 'q');
  assert.deepEqual(quizHist('97006/brakes').map((x) => x.score), [80, 90]);
  assert.deepEqual(readLesson('97006/brakes'), [4, 9]);
  assert.equal(store.get('rp:lab:brakes:t1'), 'good');
  assert.equal(Object.values(readDays()).reduce((x, y) => x + y, 0), 23);
});
test('מיזוג: תשובה חדשה יותר במכשיר לא נדרסת, והרצה שנייה לא משנה כלום', () => {
  mark('97006/q1', 'good', NOW - 1000);
  mark('97006/q2', 'good', NOW - 90 * 60e3);
  const h = { marks: { '97006/q1': [NOW - 60e3, 'bad'], '97006/q2': [NOW - 60e3, 'bad'] } as Record<string, [number, string]>, quizzes: { '97006/brakes': [[NOW - 5000, 80]] as [number, number][] } };
  store.set('rp:quiz:97006/brakes', JSON.stringify([{ t: NOW - 8000, score: 80 }, { t: NOW - 7000, score: 80 }]));
  assert.equal(mergeHistory(h, NOW), 2);
  assert.equal(store.get('rp:97006/q1'), 'good');
  assert.equal(store.get('rp:97006/q2'), 'bad');
  assert.equal(quizHist('97006/brakes').length, 1);
  assert.equal(mergeHistory(h, NOW), 0);
});
test('מזהה זדוני לא יכול לדרוס פרטים אחרים בדפדפן', () => {
  store.set('rp:student', 'me');
  mergeHistory({ marks: { student: [1, 'bad'], 'a b/c': [1, 'bad'], '97006/q1': [1, '<b>'] }, quizzes: { hist: [[1, 5]] }, labs: { 'lab/x': 'good' }, days: { x: 5 } });
  assert.deepEqual([...store.keys()], ['rp:student']);
});
test('שאלה מבחינה: נספרת כתרגול רק אחרי שתרגלו אותה, ונשארת כזו', () => {
  mark('97006/q1', 'good', 1, 'q');
  assert.equal(readHist()['97006/q1'][2], 'q');
  mark('97006/q1', 'bad', 2);
  mark('97006/q1', 'good', 3, 'q');
  assert.equal(readHist()['97006/q1'][2], undefined);
});

test('שרת: אירוע שנשלח שוב לא נרשם פעמיים', () => {
  const s = srv();
  const old = P(50, 'a@x.com', '97006/q1', 'good'), fresh = P(1, 'a@x.com', '97006/q1', 'good');
  const sheet = { getLastRow: () => 3, getRange: () => ({ getValues: () => [P(60, 'a@x.com', '97006/q9', 'bad'), old] }) };
  assert.deepEqual(s.dropSeen(sheet, [old, fresh, fresh]), [fresh]);
});
