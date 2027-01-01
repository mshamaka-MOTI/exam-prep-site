import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CAR, SW_MAX, wheels, mismatch, dynamics, steerCamber, trail, scrub, kpiLift } from '../src/lib/steering.ts';
import { START, top, front } from '../src/lib/steering-draw.ts';
import { poses, bump, springForce, TYPES, FITS, SPRINGS, UNSPRUNG } from '../src/lib/linkage.ts';

const D = Math.PI / 180;
test('אקרמן: הגלגל הפנימי פונה יותר, וכל הניצבים נפגשים על קו הסרן האחורי', () => {
  for (const sw of [60, 200, 400, SW_MAX]) {
    const w = wheels(sw);
    assert.ok(w.inner > w.outer && w.diff > 0, String(sw));
    // 1/tan β − 1/tan α = a/ℓ (הנוסחה שבאיור ackermann.svg)
    assert.ok(Math.abs(1 / Math.tan(w.outer * D) - 1 / Math.tan(w.inner * D) - CAR.a / CAR.L) < 1e-9);
    assert.ok(mismatch(sw, 1) < 1e-9);
    assert.ok(mismatch(sw, 0) > 0.05);
  }
  const full = wheels(SW_MAX);
  assert.ok(full.R > 5 && full.R < 6.2, 'קוטר סיבוב של רכב נוסעים: כ־11 מ׳, ' + full.R);
  assert.equal(wheels(0).inner, 0);
});
test('בהיגוי מקביל שני הגלגלים באותה זווית', () => {
  const w = wheels(300, 0);
  assert.ok(Math.abs(w.inner - w.outer) < 1e-9);
});
test('תת־היגוי מגדיל את הרדיוס במהירות, היגוי יתר מקטין אותו, וניטרלי לא משנה', () => {
  const slow = dynamics(90, 10, 'neutral').R;
  assert.ok(Math.abs(dynamics(90, 60, 'neutral').R - slow) < 0.01);
  assert.ok(dynamics(90, 60, 'under').R > slow * 1.1);
  assert.ok(dynamics(90, 60, 'over').R < slow * 0.95);
  const u = dynamics(90, 60, 'under'), o = dynamics(90, 60, 'over');
  assert.ok(u.af > u.ar && o.af < o.ar, 'בתת־היגוי זווית ההחלקה הקדמית גדולה יותר');
  assert.ok(o.crit > 100 && o.crit < 140 && u.crit === Infinity);
  assert.equal(dynamics(400, 90, 'under').slide, 'front');
  assert.ok(['rear', 'spin'].includes(dynamics(400, 90, 'over').slide));
});
test('בפנייה: קסטר נותן קמבר שלילי לגלגל החיצוני, KPI נותן קמבר חיובי לשניהם ומרים את הרכב', () => {
  const o = steerCamber(30, 7, 12, true), i = steerCamber(30, 7, 12, false);
  assert.ok(o.fromCaster < 0 && i.fromCaster > 0);
  assert.ok(o.fromKpi > 0 && o.fromKpi === i.fromKpi);
  assert.ok(kpiLift(30, 12) > 3 && kpiLift(0, 12) === 0);
  assert.ok(trail(7) > 30 && trail(7) < 45);
  assert.ok(scrub(12, 75) > 0 && scrub(12, 40) < 0);
});

test('האיור: מרכז הסיבוב בתוך המסגרת בכל זווית הגה, גם בהיגוי מקביל וגם במהירות', () => {
  for (let sw = -SW_MAX; sw <= SW_MAX; sw += 5) for (const ack of [0, 1]) for (const v of [0, 70]) {
    const s = top({ ...START, sw, ack, v });
    assert.ok(!/NaN|Infinity/.test(s), `${sw} ${ack} ${v}`);
    const dots = [...s.matchAll(/<circle cx="([-\d.]+)" cy="[\d.]+" r="[\d.]+" class="(?:st-centre|st-c-in-f|st-c-out-f|st-real-c)"/g)].map((m) => Number(m[1]));
    if (Math.abs(sw) >= 5) assert.ok(dots.length >= 1 && dots.every((x) => x >= 15 && x <= 405), `${sw} ${ack} ${v}: ${dots}`);
  }
});
test('מבט מלפנים: בפנייה שמאלה הגלגל הפנימי מצויר מימין, ובפנייה ימינה משמאל', () => {
  const x = (sw: number) => Number(/<rect x="(\d+)" y="92"[^>]*st-in"/.exec(front({ ...START, sw }))![1]);
  assert.ok(x(200) > 130 && x(-200) < 130);
});

test('מתלים: נקודת המוצא בלי קמבר ובלי שינוי רוחב עקבה', () => {
  for (const t of TYPES) {
    const p = poses(t, 0, 0);
    assert.ok(Math.abs(p.l.camber) < 0.05 && Math.abs(p.l.track) < 1, t);
  }
});
test('בדחיסה: משולשים כפולים ורב־זרועי מקבלים קמבר שלילי, וזרוע נגררת לא משנה קמבר', () => {
  const z = 0.07;
  const dw = poses('wishbone', z, z).l, ml = poses('multilink', z, z).l, mp = poses('macpherson', z, z).l;
  assert.ok(dw.camber < -0.8, 'wishbone ' + dw.camber);
  assert.ok(ml.camber < 0 && ml.camber > dw.camber, 'multilink ' + ml.camber);
  assert.ok(Math.abs(mp.camber) < Math.abs(dw.camber), 'macpherson ' + mp.camber);
  assert.ok(Math.abs(mp.C[1] - (0.31 + z)) < 1e-3 && Math.abs(dw.C[1] - (0.31 + z)) < 1e-3);
  assert.equal(poses('trailing', z, 0).l.camber, -0);
});
test('מהמורה בצד אחד: בסרן קשיח שני הגלגלים נוטים, בקורת פיתול פחות, ובמתלה נפרד הצד השני לא זז', () => {
  const r = poses('rigid', 0.07, 0), tw = poses('twist', 0.07, 0), mp = poses('macpherson', 0.07, 0);
  assert.ok(r.l.camber < -2 && r.r.camber > 2);
  assert.ok(Math.abs(tw.l.camber) < Math.abs(r.l.camber) && Math.abs(tw.l.camber) > 0.5);
  assert.ok(Math.abs(mp.r.camber) < 0.05);
  assert.ok(UNSPRUNG.rigid > UNSPRUNG.macpherson);
});
test('מהמורה ופס האטה', () => {
  assert.ok(Math.abs(bump(0.3, false).zl - 0.07) < 1e-9 && bump(0.3, false).zr === 0);
  assert.equal(bump(0.3, true).zr, bump(0.3, true).zl);
  assert.ok(bump(0.62, false).zl < 0);
  assert.equal(bump(0, false).zl, 0);
});
test('קפיצים: אוויר וגומי מתקשים בסוף המהלך, סליל ליניארי; לכל מתלה יש קפיץ מתאים', () => {
  const step = (s: (typeof SPRINGS)[number]) => springForce(s, 1) - springForce(s, 0.5) - (springForce(s, 0.5) - springForce(s, 0));
  assert.ok(Math.abs(step('coil')) < 1e-9);
  assert.ok(step('air') > 0.1 && step('rubber') > 0.1);
  for (const t of TYPES) assert.ok(FITS[t].length >= 1 && FITS[t].includes(FITS[t][0]));
});
