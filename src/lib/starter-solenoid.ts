// מודל המעבדה "הסולנואיד ותמסורת ההפחתה במתנע" (StarterSolenoidLab). בלי DOM.
// לפי השיעורים 737911/electrical ו־97007/charging-starting:
// סליל משיכה עבה בטור למנוע (המנוע מסתובב לאט בזמן ההשתלבות), סליל החזקה דק להארקה,
// וכשהמגע הראשי נסגר לשני קצות סליל המשיכה יש אותו מתח והזרם בו נעלם.
// הזמנים, צורות הזרם והמתחים להמחשה בלבד (לא נתוני יצרן). כל גרף מנורמל לסקאלה משלו (0–1).

export type Fault = 'none' | 'contacts' | 'hold' | 'battery' | 't50';
export type Phase = 'rest' | 'pull' | 'closed' | 'release';
export type Crank = 'none' | 'slow' | 'full' | 'weak';
export type Sound = 'none' | 'click' | 'chatter';

/** זמני הרצף בשניות (להמחשה): מפתח ל־START, המגע נסגר, שחרור המפתח, סוף הציר */
export const T_ON = 0.05, T_CLOSE = 0.35, T_OFF = 1.8, T_RET = 0.15, T_END = 2.4;
/** מחזור הנקישות כשסליל ההחזקה פתוח: משיכה, ואז חזרה בקפיץ */
export const CHAT_PULL = 0.3, CHAT_PERIOD = 0.38;

export type State = {
  phase: Phase;
  key: boolean; // המפתח במצב START
  pull: number; // זרם בסליל המשיכה (0–1)
  hold: number; // זרם בסליל ההחזקה (0–1)
  motor: number; // זרם במנוע המתנע (0–1, סקאלה שונה)
  plunger: number; // 0 = במנוחה, 1 = נמשכה עד הסוף
  contacts: boolean; // הדסקית נוגעת בהדקים 30 ו־M
  conduct: boolean; // המגע הראשי מעביר זרם
  crank: Crank;
  v50: number; // מתח בהדק 50 (V, להמחשה)
  vM: number; // מתח בהדק M (V, להמחשה)
};

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const REST: State = { phase: 'rest', key: false, pull: 0, hold: 0, motor: 0, plunger: 0, contacts: false, conduct: false, crank: 'none', v50: 0, vM: 0 };

/** זרם המנוע אחרי סגירת המגע: שיא, ירידה וגלים קטנים (מהלכי דחיסה). צורה להמחשה */
const motorAfter = (dt: number, k = 1) => k * (0.55 + 0.45 * Math.exp(-dt / 0.06) + 0.07 * Math.sin(dt * 40));

/** מצב הסולנואיד והמתנע בזמן t (שניות) לפי התקלה */
export function stateAt(t: number, fault: Fault = 'none'): State {
  const key = t >= T_ON && t < T_OFF;
  // אחרי שחרור המפתח: הקפיץ מחזיר את הבוכנה (בתקלות שבהן היא נמשכה)
  if (!key) {
    if (t < T_ON || fault === 't50') return { ...REST, key };
    const dt = t - T_OFF;
    let p0 = 1;
    if (fault === 'hold') p0 = chatterPlunger(T_OFF - 1e-6);
    const p = clamp(p0 * (1 - dt / T_RET));
    return { ...REST, phase: p > 0 ? 'release' : 'rest', plunger: p };
  }
  const vb = fault === 'battery' ? 7 : 12;
  // נתק בהדק 50: אין פיקוד, אין קליק
  if (fault === 't50') return { ...REST, key, v50: 0, vM: 0 };

  if (fault === 'hold') {
    // סליל החזקה פתוח: המשיכה סוגרת את המגע, הזרם בה נעלם, ואין מי שיחזיק. הקפיץ מחזיר, והמשיכה מתחילה שוב
    const tau = (t - T_ON) % CHAT_PERIOD;
    const p = chatterPlunger(t);
    if (tau < CHAT_PULL) return { ...REST, phase: 'pull', key, pull: 1, plunger: p, motor: 0.12, crank: 'none', v50: vb - 0.5, vM: 1 };
    const on = tau < CHAT_PULL + 0.025;
    return { ...REST, phase: on ? 'closed' : 'release', key, pull: 0, plunger: p, contacts: on, conduct: on, motor: on ? 0.75 : 0, crank: 'none', v50: on ? vb - 2 : vb - 0.5, vM: on ? vb - 2 : 0 };
  }

  if (t < T_CLOSE) {
    // שלב 1: שני הסלילים. זרם סליל המשיכה עובר דרך המנוע, והמנוע מסתובב לאט
    const k = fault === 'battery' ? 0.6 : 1;
    const f = (t - T_ON) / (T_CLOSE - T_ON);
    return { ...REST, phase: 'pull', key, pull: k * (1 - 0.25 * f), hold: k, motor: 0.12 * k, plunger: clamp(f), crank: 'slow', v50: vb - 0.5, vM: 1 * k };
  }
  const dt = t - T_CLOSE;
  if (fault === 'contacts') {
    // המגע סגור מכנית אבל שרוף: הדק M נשאר כמעט בלי מתח, ולכן סליל המשיכה ממשיך להוליך, והמנוע לא מסתובב
    return { ...REST, phase: 'closed', key, pull: 0.75, hold: 1, motor: 0.12, plunger: 1, contacts: true, conduct: false, crank: 'none', v50: vb, vM: 1 };
  }
  if (fault === 'battery') {
    return { ...REST, phase: 'closed', key, pull: 0, hold: 0.6, motor: motorAfter(dt, 0.45), plunger: 1, contacts: true, conduct: true, crank: 'weak', v50: vb, vM: vb };
  }
  // תקין: המגע סגור, 30 מחובר ל־M, ושני קצות סליל המשיכה באותו מתח
  return { ...REST, phase: 'closed', key, pull: 0, hold: 1, motor: motorAfter(dt), plunger: 1, contacts: true, conduct: true, crank: 'full', v50: 10, vM: 10 };
}

function chatterPlunger(t: number) {
  const tau = (t - T_ON) % CHAT_PERIOD;
  if (tau < CHAT_PULL) return clamp(tau / CHAT_PULL);
  return clamp(1 - (tau - CHAT_PULL) / (CHAT_PERIOD - CHAT_PULL));
}

/** הצליל שהנהג שומע במהלך כל ההתנעה */
export const soundOf = (fault: Fault): Sound => (fault === 't50' ? 'none' : fault === 'hold' ? 'chatter' : 'click');

/** המתח על סליל המשיכה: ההפרש בין שני הקצוות שלו (הדק 50 והדק M) */
export const pullVoltage = (v50: number, vM: number) => v50 - vM;

// ---- תמסורת ההפחתה ----
/** היחס בין גלגל השיניים הקטן לגלגל התנופה */
export const pinionRatio = (flywheelTeeth: number, pinionTeeth: number) => flywheelTeeth / pinionTeeth;
/** היחס הכולל: הפחתה פלנטרית × שיני גלגל התנופה / שיני הגלגל הקטן */
export const totalRatio = (planetary: number, flywheelTeeth: number, pinionTeeth: number) => planetary * pinionRatio(flywheelTeeth, pinionTeeth);
/** סל"ד הגלגל הקטן (אחרי התמסורת הפלנטרית) */
export const pinionRpm = (motorRpm: number, planetary: number) => motorRpm / planetary;
/** סל"ד גל הארכובה */
export const crankRpm = (motorRpm: number, planetary: number, flywheelTeeth: number, pinionTeeth: number) =>
  motorRpm / totalRatio(planetary, flywheelTeeth, pinionTeeth);

/** תמסורת פלנטרית עם טבעת נייחת: שמש נכנסת, מוביל יוצא. מהירויות זוויתיות ביחס לשמש (ω_שמש = 1). */
export function planetarySpeeds(sunTeeth: number, planetTeeth: number) {
  const ringTeeth = sunTeeth + 2 * planetTeeth;
  const carrier = sunTeeth / (sunTeeth + ringTeeth);
  // הלוויין ביחס למוביל מסתובב הפוך לשמש: (ω_p − ω_c) = −(ω_s − ω_c)·Zs/Zp
  const planet = carrier - (1 - carrier) * (sunTeeth / planetTeeth);
  return { ringTeeth, ratio: 1 / carrier, carrier, planet };
}
