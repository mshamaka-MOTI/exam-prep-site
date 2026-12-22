import { test } from 'node:test';
import assert from 'node:assert/strict';
import { good, dm, pull, wear, offCenter, residual, aligned, flag, faulty, FAULTS, SPEC, STEP, kpi, type Key, type Side } from '../src/lib/alignment.ts';

const F = (id: string) => faulty(FAULTS.find((f) => f.id === id)!);
test('תצוגה במעלות ודקות', () => {
  assert.equal(dm(-30), '−0°30′');
  assert.equal(dm(454), '+7°34′');
  assert.equal(dm(0), '0°00′');
  assert.equal(dm(750, false), '12°30′');
});
test('רכב תקין: ישר, בלי בלאי, ההגה חוזר', () => {
  const c = good();
  assert.ok(aligned(c));
  assert.equal(pull(c), 0);
  assert.equal(offCenter(c), 0);
  assert.equal(residual(c), 0);
  for (const s of ['l', 'r'] as Side[]) assert.deepEqual(wear(c, s), { out: 0, in: 0, feather: 0 });
});
test('כל תקלה חורגת בדו"ח, וההשפעה מתאימה לתלונה', () => {
  for (const f of FAULTS) assert.ok(!aligned(faulty(f)), f.id);
  assert.ok(pull(F('camber-r')) > 0 && wear(F('camber-r'), 'r').out > 0.3, 'camber-r');
  assert.ok(pull(F('camber-l')) > 0 && wear(F('camber-l'), 'l').in > 0.3, 'camber-l');
  assert.ok(wear(F('toe-in'), 'l').feather > 0.5 && pull(F('toe-in')) === 0, 'toe-in');
  assert.ok(residual(F('caster-both')) > 10 && pull(F('caster-both')) === 0, 'caster-both');
  assert.ok(pull(F('caster-l')) < 0 && wear(F('caster-l'), 'l').out === 0 && residual(F('caster-l')) === 0, 'caster-l');
  assert.ok(Math.abs(offCenter(F('toe-split'))) > 5 && pull(F('toe-split')) === 0 && wear(F('toe-split'), 'l').feather === 0, 'toe-split');
});
test('בדו"ח מסומן רק הגלגל שחורג', () => {
  assert.ok(flag(F('camber-l'), 'camber', 'l') && !flag(F('camber-l'), 'camber', 'r'));
  const c = good();
  c.l.camber = -60; c.r.camber = 0;
  assert.ok(flag(c, 'camber', 'l') && flag(c, 'camber', 'r') && !aligned(c));
});
test('אפשר לכוון כל רכב בצעדי הכפתורים', () => {
  for (const f of FAULTS) {
    const c = faulty(f);
    for (const k of Object.keys(SPEC) as Key[]) for (const s of ['l', 'r'] as Side[]) {
      const mid = (SPEC[k][0] + SPEC[k][1]) / 2;
      assert.ok(Math.abs((c[s][k] - mid) % STEP[k]) === 0, f.id + k);
      c[s][k] = mid;
    }
    assert.ok(aligned(c));
    assert.ok(kpi(c.l) > 0);
  }
});
