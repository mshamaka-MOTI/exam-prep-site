import { test } from 'node:test';
import assert from 'node:assert/strict';
import { solve, ohms, pumpInfo, FAULTS, FAULT_IDS, REPAIRS, encodeFault, decodeFault, score, START_BAR, GOOD_START_BAR, OPEN, type State, type FaultId, type Mode } from '../src/lib/faultsim.ts';

const S = (fault: FaultId | null, mode: Mode = 'crank'): State => ({ fault, mode, disconnected: false, blown: false });
const run = (fault: FaultId | null, mode: Mode = 'crank') => { const s = S(fault, mode); const r = solve(s); return { s, r, p: pumpInfo(s, r) }; };

test('מעגל תקין: המשאבה עובדת והמנוע מניע', () => {
  const { r, p } = run(null);
  assert.ok(r.closed);
  assert.ok(p.turns && p.bar >= GOOD_START_BAR);
  assert.ok(r.V.K30 - r.V.K87 < 0.1 && r.V.MN < 0.2);
  assert.ok(run(null, 'run').p.bar >= 3);
  assert.equal(run(null, 'off').p.turns, false);
});

test('כל תקלה פוגעת במשאבה, וכל תיקון קיים', () => {
  for (const f of FAULT_IDS) {
    const { p } = run(f);
    assert.ok(p.bar < GOOD_START_BAR, f);
    assert.ok(REPAIRS[FAULTS[f].fix], f);
  }
});

test('תקלות "מתניע ולא מניע" מול התנגדות גבוהה', () => {
  for (const f of ['f15', 'f3', 'coil', 'pumpOpen', 'pumpSeized', 'wire85'] as FaultId[]) assert.ok(run(f).p.bar < START_BAR, f);
  for (const f of ['contact', 'c2', 'g2'] as FaultId[]) { const b = run(f).p.bar; assert.ok(b >= START_BAR && b < GOOD_START_BAR, f); }
});

test('המדידה שמגלה כל תקלה', () => {
  assert.ok(run('f15').r.V.F15I - run('f15').r.V.F15O > 10);
  assert.ok(run('contact').r.V.K30 - run('contact').r.V.K87 > 2);
  assert.ok(run('c2').r.V.C2A - run('c2').r.V.C2B > 2);
  assert.ok(run('g2').r.V.G2 > 2);
  const w = run('wire85').r.V; assert.ok(w.K85 > 10 && w.E41 < 0.1);
  const c = run('coil').r; assert.ok(c.V.K86 > 10 && c.V.K85 < 0.1 && !c.closed);
  const o = run('pumpOpen'); assert.ok(o.r.V.MP > 10 && o.p.i === 0);
  assert.ok(run('f3').r.V.K86 < 0.1);
});

test('משאבה תפוסה שורפת את הנתיך', () => {
  const s = S('pumpSeized'); const r = solve(s);
  assert.ok(r.blewNow && s.blown);
  assert.equal(ohms(S(null, 'off'), 'MP', 'MN') > 1.4, true);
  assert.ok(ohms(S('pumpSeized', 'off'), 'MP', 'MN') < 0.5);
  assert.equal(ohms(S('coil', 'off'), 'K86', 'K85'), OPEN);
  assert.ok(Math.abs(ohms(S(null, 'off'), 'K86', 'K85') - 80) < 1);
});

test('קוד התקלה בקישור וניקוד', () => {
  for (const f of FAULT_IDS) assert.equal(decodeFault(encodeFault(f)), f);
  assert.equal(decodeFault('zz'), null);
  assert.equal(score({ measures: 8, hints: 0, wrong: 0 }), 100);
  assert.equal(score({ measures: 15, hints: 1, wrong: 1 }), 65);
  assert.equal(score({ measures: 99, hints: 9, wrong: 9 }), 0);
});
