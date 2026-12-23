import { icon } from './icons';
// שדה תאריך בפורמט הישראלי DD/MM/YYYY.
// שדה התאריך המובנה בדפדפן מציג את הפורמט לפי שפת הדפדפן (בדרך כלל MM/DD/YYYY), ואי אפשר לכפות פורמט אחר.
// לכן מוסיפים לידו שדה טקסט ב־DD/MM/YYYY וכפתור לוח שנה, והשדה המקורי נשאר מוסתר ומחזיק את הערך (YYYY-MM-DD).
// כך הקוד שקורא וכותב input.value לא משתנה: השמה ל־value מעדכנת גם את הטקסט.

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const desc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!;

export function toHe(iso: string): string {
  if (!ISO.test(iso)) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

// מקבל 26/8/2027, 26.08.27, 26-8-2027 או 26082027
export function fromHe(text: string): string | null {
  const t = text.trim();
  if (!t) return '';
  let m = t.match(/^(\d{1,2})[./\-\s](\d{1,2})[./\-\s](\d{2}|\d{4})$/);
  if (!m && /^\d{8}$/.test(t)) m = [t, t.slice(0, 2), t.slice(2, 4), t.slice(4)] as RegExpMatchArray;
  if (!m) return null;
  const d = Number(m[1]), mo = Number(m[2]), y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return dt.toISOString().slice(0, 10);
}

export function heDate(native: HTMLInputElement): HTMLInputElement {
  if (native.dataset.he) return native;
  native.dataset.he = '1';
  const text = document.createElement('input');
  text.type = 'text';
  text.className = 'df-text'; // בלי המחלקות של השדה המקורי: קוד שמחפש אותו לפי מחלקה צריך למצוא את השדה עם הערך
  text.inputMode = 'numeric';
  text.placeholder = 'DD/MM/YYYY';
  text.autocomplete = 'off';
  text.dir = 'ltr';
  text.maxLength = 10;
  text.required = native.required;
  const label = native.getAttribute('aria-label');
  if (label) text.setAttribute('aria-label', label);
  const cal = document.createElement('button');
  cal.type = 'button';
  cal.className = 'df-cal';
  cal.innerHTML = icon('calendar');
  cal.setAttribute('aria-label', 'בחירה מלוח שנה');
  const wrap = document.createElement('span');
  wrap.className = 'df';
  native.replaceWith(wrap);
  native.classList.add('df-native');
  native.tabIndex = -1;
  native.setAttribute('aria-hidden', 'true');
  wrap.append(text, cal, native);

  const show = () => { text.value = toHe(desc.get!.call(native)); text.removeAttribute('aria-invalid'); };
  // השמה מהקוד ל־value מעדכנת גם את הטקסט
  Object.defineProperty(native, 'value', {
    get: () => desc.get!.call(native),
    set: (v: string) => { desc.set!.call(native, v); show(); },
  });
  const commit = (fire: boolean) => {
    const iso = fromHe(text.value);
    if (iso === null) { text.setAttribute('aria-invalid', 'true'); return; }
    text.removeAttribute('aria-invalid');
    if (iso === desc.get!.call(native)) { if (iso) text.value = toHe(iso); return; }
    desc.set!.call(native, iso);
    if (fire) { native.dispatchEvent(new Event('input', { bubbles: true })); native.dispatchEvent(new Event('change', { bubbles: true })); }
  };
  // בזמן הקלדה מעדכנים רק כשהשנה מלאה (4 ספרות), כדי ש־26/08/20 לא ייקלט כשנת 2020 באמצע ההקלדה
  text.addEventListener('input', () => { if (/^\d{1,2}[./\-]\d{1,2}[./\-]\d{4}$|^\d{8}$/.test(text.value.trim()) && fromHe(text.value)) commit(true); });
  text.addEventListener('change', () => { commit(true); if (fromHe(text.value)) show(); });
  text.addEventListener('focus', () => native.dispatchEvent(new Event('focus')));
  native.addEventListener('change', show);
  native.addEventListener('input', show);
  cal.addEventListener('click', () => {
    native.dispatchEvent(new Event('focus'));
    try { native.showPicker(); } catch { text.focus(); }
  });
  show();
  return native;
}

export function heDates(root: ParentNode = document) {
  root.querySelectorAll<HTMLInputElement>('input[type="date"]').forEach(heDate);
}
