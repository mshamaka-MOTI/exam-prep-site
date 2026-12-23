// אסימון המנהל, משותף לכל מסכי /admin/. נשמר במכשיר שנה (עד שמתנתקים); השרת מבטל אותו כשמחליפים סיסמה
const KEY = 'rp:admin';

export function adminTok(): string {
  try {
    const t = JSON.parse(localStorage.getItem(KEY) || 'null');
    return t && t.exp > Date.now() ? (t.token as string) : '';
  } catch {
    return '';
  }
}

export function setAdminTok(token: string) {
  if (!token) localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, JSON.stringify({ token, exp: Date.now() + 364 * 864e5 }));
}

export const ADMIN_ERR: Record<string, string> = {
  'wrong-pass': 'הסיסמה לא נכונה.',
  nopass: 'עוד לא נקבעה סיסמת מנהל. לחץ על "קביעת סיסמה": קישור יישלח למייל של בעל האתר.',
  weak: 'הסיסמה צריכה להיות באורך 8 תווים לפחות.',
  'link-expired': 'הקישור כבר שימש או שפג תוקפו. בקש קישור חדש.',
  quota: 'אי אפשר לשלוח מיילים כרגע. נסה שוב מחר.',
  'too-many': 'יותר מדי ניסיונות. נסו שוב בעוד 10 דקות.',
  network: 'אין חיבור לשרת.',
  server: 'שגיאה בשרת.',
  auth: 'הכניסה פגה. היכנסו שוב.',
  bad: 'הפעולה לא התקבלה. אם זה קורה תמיד, צריך לפרסם גרסה חדשה של ה-Apps Script.',
};

// שגיאה מהשרת: auth מחזיר למסך הכניסה
export function adminFail(err: string | undefined, el: HTMLElement) {
  if (err === 'auth') document.dispatchEvent(new CustomEvent('rp:admin-out'));
  el.textContent = ADMIN_ERR[err ?? ''] ?? 'משהו השתבש.';
}

// הדף נרשם לכניסה; אם המנהל כבר מחובר, הפעולה רצה מיד
const waiting: (() => void)[] = [];
let isReady = false;
export function onAdminReady(cb: () => void) {
  waiting.push(cb);
  if (isReady) cb();
}
export function adminReady() {
  isReady = true;
  waiting.forEach((cb) => cb());
}
