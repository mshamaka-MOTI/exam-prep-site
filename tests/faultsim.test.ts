import { test } from 'node:test';
import assert from 'node:assert/strict';
import { solve, ohms, pumpInfo, lampInfo, faultsOf, FAULTS, FAULT_IDS, REPAIRS, encodeFault, decodeFault, score, START_BAR, GOOD_START_BAR, OPEN, type State, type FaultId, type Mode } from '../src/lib/faultsim.ts';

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
  for (const f of faultsOf('fuel')) {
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

const L = (fault: FaultId | null, mode: Mode = 'run') => { const s: State = { circuit: 'lights', fault, mode, disconnected: false, blown: false }; const r = solve(s); return { s, r, l: lampInfo(r) }; };

test('אורות נמוכים: תקין, ופנס אחד מול שניים', () => {
  const ok = L(null).l; assert.ok(ok.left.pct > 90 && ok.right.pct > 90);
  assert.equal(L(null, 'off').l.left.pct, 0);
  for (const f of ['hF20', 'hCoil', 'hG5'] as FaultId[]) { const l = L(f).l; assert.ok(l.left.pct === 0 && l.right.pct === 0, f); }
  assert.ok(L('hF21').l.left.pct === 0 && L('hF21').l.right.pct > 90);
  assert.ok(L('hLampR').l.right.pct === 0 && L('hLampR').l.left.pct > 90);
  assert.ok(L('hG3').l.left.pct < 70 && L('hC3').l.right.pct < 70);
  const c = L('hContact').l; assert.ok(c.left.pct < 70 && c.right.pct < 70);
  for (const f of faultsOf('lights')) assert.equal(FAULTS[f].circuit, 'lights');
});

test('אורות נמוכים: המדידה שמגלה כל תקלה', () => {
  assert.ok(L('hG3').r.V.ELN > 2);
  assert.ok(L('hC3').r.V.C3A - L('hC3').r.V.C3B > 2);
  assert.ok(L('hContact').r.V.K30 - L('hContact').r.V.K87 > 2);
  const g5 = L('hG5').r.V; assert.ok(g5.K85 > 10 && g5.K86 > 10);
  const cl = L('hCoil').r; assert.ok(cl.V.K86 > 10 && cl.V.K85 < 0.1 && !cl.closed);
  const lr = L('hLampR').r; assert.ok(lr.V.ERP > 10 && lr.V.ERN < 0.05 && lr.current('LAMPR') === 0);
  // בנורה שרופה שעדיין במעגל, מד ההתנגדות רואה מסלול מקביל דרך הפנס השני
  const off: State = { circuit: 'lights', fault: 'hLampR', mode: 'off', disconnected: true, blown: false };
  assert.ok(ohms(off, 'ERP', 'ERN') > 2.5 && ohms(off, 'ERP', 'ERN') < 3.5);
});
