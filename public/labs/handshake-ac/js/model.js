// לחיצת היד בטעינה: החישובים והמצבים. בלי ציור, כדי שאפשר לבדוק אותם לבד (tests/handshake.test.ts).
// מקורות: IEC 61851-1 (מצבי CP, דיודה, מחזור עבודה, נגדי PP), כפי שהם מובאים במדריך של Phoenix Contact ל־EV Charge Control, במפרט מחבר Type 2 של Dalroad
// ובדוח בדיקה של SGS לפי IEC 61851-1; ורצף הטעינה הישרה ב־CharIN, Design Guide Combined Charging System V7 (IEC 61851-23, Annex CC).
export const V12 = 12, R_EVSE = 1000, R_B = 2740, R_C = 1300, V_D = 0.7;
// המתח החיובי על קו CP: מחלק מתח של נגד העמדה ושל נגדי הרכב, דרך הדיודה
export function cpHigh(plug, s2) { if (!plug) return V12; const r = s2 ? R_B * R_C / (R_B + R_C) : R_B; return (V12 - V_D) * r / (R_EVSE + r) + V_D; }
// החצי השלילי: הדיודה חוסמת, והמתח נשאר 12-. בלי דיודה הנגדים מושכים גם אותו
export const cpLow = (diode = true, s2 = true) => (diode ? -V12 : -V12 * (s2 ? R_B * R_C / (R_B + R_C) : R_B) / (R_EVSE + (s2 ? R_B * R_C / (R_B + R_C) : R_B)));
// מחזור עבודה באחוזים, 10 עד 85: אמפר. 3 עד 7: לא זרם, אלא תקשורת דיגיטלית
export const dutyAmps = (d) => d * 0.6;
export const isDigital = (d) => d >= 3 && d <= 7;
// נגד PP בתקע: הזרם שהכבל יכול לשאת
export const CABLE = [[1500, 13], [680, 20], [220, 32], [100, 63]];
// המצב על קו CP. st: {plug, s2, duty, ready, fault}. fault: short | diode | open
export function cp(st) {
  if (st.fault === 'short') return { hi: 0, lo: 0, pwm: false, name: 'E' };
  if (st.fault === 'open' || !st.plug) return { hi: V12, lo: V12, pwm: false, name: 'A' };
  const hi = cpHigh(true, st.s2); return { hi, lo: st.ready ? cpLow(st.fault !== 'diode', st.s2) : hi, pwm: !!st.ready, duty: st.duty, name: st.s2 ? 'C' : 'B' };
}
// מתי העמדה רשאית לסגור את המגענים: מחובר, מבקש לטעון, יש גל מרובע, והחצי השלילי מגיע ל־12-
export const mayClose = (st) => { const c = cp(st); return c.name === 'C' && c.pwm && Math.abs(c.lo + V12) < 0.6; };
// טעינה ישרה: ערכים לדוגמה
export const DC = { Vb: 400, Vtest: 500, I: 200, near: 20, safe: 60, duty: 5 };
