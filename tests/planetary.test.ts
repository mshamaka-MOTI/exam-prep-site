import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Z, PLANETS, solve, stateOf, table, ths, phases, meshExternal, meshInternal, planetSpin } from '../public/labs/planetary-3d/js/planetary-math.js';
import { MODES, view } from '../src/lib/planetary-flat.ts';

const near = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);
const wrapNear = (a: number, b: number, p: number) => { const d = (((a - b) % p) + p) % p; assert.ok(d < 1e-6 || p - d < 1e-6, `${a} ≠ ${b} (מודולו ${p})`); };

test('מספרי השיניים מתאימים: מזל = (טבעת − שמש) / 2, ושלושה מזלות במרווחים שווים', () => {
  assert.equal(Z.p, (Z.r - Z.s) / 2);
  assert.equal((Z.s + Z.r) % PLANETS, 0);
});

test('משוואת ויליס: כל פתרון מקיים n_s·Z_s + n_r·Z_r = n_c·(Z_s+Z_r)', () => {
  for (const known of [{ s: 1000, r: 0 }, { c: 700, s: 0 }, { s: 1000, c: 0 }, { c: 2000, s: 7200 }]) {
    const n = solve(known);
    near(n.s * Z.s + n.r * Z.r, n.c * (Z.s + Z.r), 1e-6);
  }
});

test('ששת הצירופים עם אלמנט בלום: היחסים כמו בסיכום (שמש 30, טבעת 78)', () => {
  const r = Object.fromEntries(table().map((x) => [`${x.held}:${x.input}>${x.output}`, x]));
  near(r['r:s>c'].ratio, 1 + 78 / 30);            // הפחתה גדולה 3.6
  near(r['s:r>c'].ratio, 1 + 30 / 78);            // הפחתה קטנה 1.385
  near(r['s:c>r'].ratio, 78 / 108);               // הילוך מהיר 0.722
  near(r['r:c>s'].ratio, 30 / 108);               // הילוך מהיר גדול 0.278
  near(r['c:s>r'].ratio, -78 / 30);               // אחורי 2.6−
  near(r['c:r>s'].ratio, -30 / 78);
  assert.equal(r['r:s>c'].kind, 'reduction');
  assert.equal(r['s:c>r'].kind, 'overdrive');
  assert.equal(r['c:s>r'].kind, 'reverse');
});

test('ישיר (שני אלמנטים נעולים) וסרק (שום דבר לא בלום)', () => {
  const d = stateOf('s', 'c', 'locked', 1000);
  assert.equal(d.kind, 'direct'); near(d.ratio!, 1);
  const n = stateOf('s', 'c', 'free', 1000);
  assert.equal(n.kind, 'neutral'); assert.equal(n.ratio, null);
  near(n.n.c, 0); near(n.n.r, -1000 * 30 / 78);   // היציאה עומדת, הטבעת מסתובבת חופשי אחורה
});

test('חלוקת הספק (THS): רכב עומד, MG1 עומד, נסיעה חשמלית', () => {
  near(ths(2000, 2000 * 108 / 30).r, 0);          // MG1 מהר: הטבעת (הגלגלים) עומדת
  near(ths(2000, 0).r, 2000 * 108 / 78);          // MG1 עומד: הילוך מהיר קבוע
  assert.ok(ths(0, -3000).r > 0);                 // מנוע כבוי: MG1 אחורה, הגלגלים קדימה
});

test('השיניים נשארות שלובות בכל שלושת המזלות, גם כשהמערכת מסתובבת', () => {
  const ph = phases();
  for (const [ts, tc] of [[0, 0], [37, 0], [100, 23], [-250, 71]]) {
    const tr = (tc * (Z.s + Z.r) - ts * Z.s) / Z.r;
    for (let i = 0; i < PLANETS; i++) {
      const psi = ph.carrier[i] + tc, bp = ph.planet[i] + planetSpin(ts, tc);
      wrapNear(bp, meshExternal(psi, Z.s, Z.p, ts), 360 / Z.p);
      wrapNear(ph.ring + tr, meshInternal(psi, Z.p, Z.r, bp), 360 / Z.r);
    }
  }
});

test('התרשים השטוח: אותם יחסים כמו במודל, והמשוואה עם המספרים של המצב', () => {
  const [low, od, rev, direct, neutral, hyb] = MODES.map((m) => view(m.p));
  assert.equal(low.eq, '1,000·30 + 0·78 ≈ 278·108');
  assert.match(low.i, /= 1 \+ 78\/30 = 3\.6$/);
  assert.match(od.i, /= 78\/108 ≈ 0\.72$/); near(od.n.r, 1000 * 108 / 78);
  assert.match(rev.i, /= −78\/30 = −2\.6$/); assert.ok(rev.n.r < 0 && rev.held === 'c');
  assert.match(direct.i, /= 1$/); near(direct.spin, 0);
  assert.equal(neutral.held, ''); assert.deepEqual(neutral.flow, { s: '', c: '', r: '' });
  near(hyb.n.r, (2000 * 108 - 1000 * 30) / 78);
  // כל צירוף שהתלמיד יכול לבחור במודל: היחס ממספרי השיניים שווה ליחס המהירויות
  for (const { held, input, output, ratio } of table() as any[]) {
    const v = view({ mode: 'gear', input, output, third: 'held', rpm: 1000 });
    const byTeeth = v.i.split(' = ')[2].split(' ≈ ')[0].replace('−', '-');
    near(eval(byTeeth), ratio); near(v.n[input as 's'] / v.n[output as 's'], ratio); assert.equal(v.held, held);
  }
});
