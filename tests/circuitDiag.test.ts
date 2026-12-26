import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  solve, OPEN, EMF, solveFan, fanLowIdeal, fanSpeed, FAN_DEF, solveWin, winMove, winDrive, solveLamps, lampPower, BRAKE_R, TAIL_R,
} from '../src/lib/circuitDiag.ts';

// מעבדת circuit-diag: הפיזיקה של המעגלים נבדקת בפתרון הצמתים
const close = (a: number, b: number, tol: number, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} ≠ ${b}`);

test('פתרון צמתים: מחלק מתח, מקבילי ונתק', () => {
  const v = solve({ A: 10, Z: 0 }, [['A', 'm', 1000], ['m', 'Z', 3000]]);
  close(v.m, 7.5, 1e-9, 'מחלק מתח');
  const p = solve({ A: 12, Z: 0 }, [['A', 'm', 2], ['m', 'Z', 4], ['m', 'Z', 4]]);
  close(p.m, 6, 1e-9, 'שני נגדים במקביל');
  // נתק: אין זרם, ולכן אין מפל על הנגד שלפניו, וכל המתח על המגע הפתוח
  const o = solve({ A: 12.6, Z: 0 }, [['A', 'x', 0.01], ['x', 'y', OPEN], ['y', 'Z', 2.6]]);
  close(o.x, 12.6, 1e-6); close(o.y, 0, 1e-6);
});

test('מאוורר: מהירות נמוכה דרך R1 וגבוהה דרך K2', () => {
  const low = solveFan({ speed: 1, fault: '', ...FAN_DEF });
  const uLow = low.Mp - low.Mn;
  close(fanLowIdeal(0.4, 0.6), 7.56, 0.01, 'מחלק מתח אידאלי');
  close(uLow, fanLowIdeal(0.4, 0.6), 0.35, 'החוטים מורידים רק מעט'); assert.ok(uLow < fanLowIdeal(0.4, 0.6));
  assert.equal(fanSpeed(uLow), 'slow');
  close((low.Ra - low.Rb) / uLow, 0.4 / 0.6, 1e-6, 'אותו זרם בנגד ובמנוע: המתחים ביחס ההתנגדויות'); assert.ok(low.Ra - low.Rb + uLow < EMF);
  close(low.K1_85, 0, 0.1, 'המחשב מאריק את 85');
  const high = solveFan({ speed: 2, fault: '', ...FAN_DEF });
  assert.ok(high.Mp - high.Mn > 11.5, 'מהירות גבוהה: כמעט כל המתח');
  assert.equal(fanSpeed(high.Mp - high.Mn), 'fast');
  const off = solveFan({ speed: 0, fault: '', ...FAN_DEF });
  close(off.Mp - off.Mn, 0, 0.01); close(off.K1_85, EMF, 0.01, 'סליל לא מופעל: 12.6 V ב־85');
  // כל שילוב של נגד ומנוע במשימה: הפתרון קרוב לחישוב בלי חוטים
  for (const rs of [0.3, 0.4, 0.5, 0.6]) for (const rm of [0.5, 0.6, 0.8, 1]) {
    const v = solveFan({ speed: 1, fault: '', rs, rm });
    close(v.Mp - v.Mn, fanLowIdeal(rs, rm), 0.45, `rs=${rs} rm=${rm}`);
    assert.equal(fanSpeed(v.Mp - v.Mn), 'slow');
  }
});

test('מאוורר: תקלות', () => {
  const rs = solveFan({ speed: 1, fault: 'rs', ...FAN_DEF });
  close(rs.Ra, EMF, 0.01, 'נגד פתוח: מתח מלא בכניסה'); close(rs.Rb, 0, 0.01, 'ואפס ביציאה');
  assert.equal(fanSpeed(rs.Mp - rs.Mn), 'stop');
  const rsHigh = solveFan({ speed: 2, fault: 'rs', ...FAN_DEF });
  assert.equal(fanSpeed(rsHigh.Mp - rsHigh.Mn), 'fast', 'K2 עוקף את הנגד');
  const k1 = solveFan({ speed: 1, fault: 'k1', ...FAN_DEF });
  close(k1.K1_30, EMF, 0.01); close(k1.K1_87, 0, 0.01); assert.ok(k1.K1_85 < 0.1, 'הסליל מופעל');
  const k2 = solveFan({ speed: 0, fault: 'k2', ...FAN_DEF });
  assert.equal(fanSpeed(k2.Mp - k2.Mn), 'fast'); close(k2.K2_85, k2.F2b, 0.01, 'מגעים דבוקים: אין זרם בסליל'); assert.ok(k2.K2_85 > 12);
  const k2w = solveFan({ speed: 0, fault: 'k2w', ...FAN_DEF });
  assert.equal(fanSpeed(k2w.Mp - k2w.Mn), 'fast'); assert.ok(k2w.K2_85 < 1, 'חוט הפיקוד בקצר לגוף');
  for (const s of [1, 2] as const) {
    const g = solveFan({ speed: s, fault: 'gnd', ...FAN_DEF });
    assert.ok(g.G2 - g.GND > 2, 'מפל גדול על ההארקה');
    assert.notEqual(fanSpeed(g.Mp - g.Mn), 'fast', 'שתי המהירויות חלשות');
  }
});

test('חלון: היפוך קוטביות בשני ממסרים', () => {
  const rest = solveWin('', '');
  close(rest.MA, 0, 0.01); close(rest.MB, 0, 0.01);
  const up = solveWin('up', '');
  assert.ok(up.MA > 12 && up.MB < 0.3); assert.equal(winMove(up.MA - up.MB), 'up');
  const down = solveWin('down', '');
  assert.ok(down.MB > 12 && down.MA < 0.3); assert.equal(winMove(down.MA - down.MB), 'down');
  close(down.MA - down.MB, -(up.MA - up.MB), 1e-9, 'סימטרי');
});

test('חלון: עולה לא עובד, יורד עובד', () => {
  for (const f of ['k3w', 'k4nc', 'k3coil'] as const) {
    const u = solveWin('up', f), d = solveWin('down', f);
    assert.equal(winMove(u.MA - u.MB), 'stop', f); assert.equal(winMove(d.MA - d.MB), 'down', f);
  }
  const k3w = solveWin('up', 'k3w');
  close(k3w.K3_87, EMF, 0.05); close(k3w.MA, 0, 0.01);
  const k4nc = solveWin('up', 'k4nc');
  close(k4nc.MA, EMF, 0.05); close(k4nc.MB, EMF, 0.05, 'MB צף: אין הארקה');
  const k3c = solveWin('up', 'k3coil');
  close(k3c.MA, 0, 0.01); close(k3c.MB, 0, 0.01);
  const m = solveWin('up', 'mopen');
  close(m.MA, EMF, 0.05); close(m.MB, 0, 0.01); assert.equal(winMove(winDrive(solveWin('down', 'mopen'), 'mopen')), 'stop');
  const g = solveWin('up', 'gnd');
  assert.equal(winMove(g.MA - g.MB), 'slowup'); assert.equal(winMove(solveWin('down', 'gnd').MA - solveWin('down', 'gnd').MB), 'slowdown');
});

test('פנסים: תקין, אין הזנה חוזרת', () => {
  close(BRAKE_R, 6.857, 0.001); close(TAIL_R, 28.8, 1e-9);
  const v = solveLamps(true, false, '');
  const p = lampPower(v, '');
  close(v.NL, 0, 0.05); assert.ok(p.bl > 19 && p.br > 19, 'שני הבלמים מאירים');
  assert.ok(p.tl < 0.01 && p.tr < 0.01, 'האורות כבויים');
  const t = lampPower(solveLamps(false, true, ''), '');
  assert.ok(t.tl > 4.5 && t.bl < 0.01);
});

test('פנסים: הארקה פגומה → הזנה חוזרת דרך חוט ה־5W', () => {
  const v = solveLamps(true, false, 'gl');
  const p = lampPower(v, 'gl');
  assert.ok(v.NL > 5, `מפל גדול על ההארקה השמאלית: ${v.NL}`);
  close(v.NR, 0, 0.05, 'הצד הימני תקין');
  // הזרם עולה בחוט האורות השמאלי ויורד בימני: אותו זרם בשניהם
  assert.ok(p.iTL < -0.1, 'זרם הפוך בחוט האורות השמאלי');
  close(p.iTL, -p.iTR, 1e-6, 'אותו זרם בשני חוטי האורות');
  assert.ok(p.tl > 0.3 && p.tl < 2 && p.tr > 0.3 && p.tr < 2, `שני האורות האחוריים מאירים חלש: ${p.tl}`);
  assert.ok(p.bl < 21 * 0.3, 'הבלם השמאלי חלש'); assert.ok(p.br > 19, 'הבלם הימני תקין');
  // מתג האורות פתוח, ובכל זאת יש מתח בקו האורות
  assert.ok(v.TJ > 2 && v.S3a - v.S3b > 5);
  const r = solveLamps(true, false, 'gr');
  assert.ok(r.NR > 5 && r.NL < 0.05, 'אותו דבר בצד ימין');
  // חוט בלם שרוף: אין זרם בנורה, ואין הזנה חוזרת
  const b = lampPower(solveLamps(true, false, 'bl'), 'bl');
  assert.equal(b.bl, 0); assert.ok(b.tl < 0.01 && b.tr < 0.01);
  // אורות דולקים והארקה פגומה: גם הבלמים נדלקים חלש בלי לחיצה
  const l = lampPower(solveLamps(false, true, 'gl'), 'gl');
  assert.ok(l.br > 0.05 && l.tl < 4, 'הזנה חוזרת בכיוון השני');
});
