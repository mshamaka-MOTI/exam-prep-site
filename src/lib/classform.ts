// הגדרות כיתה (מסגרת, שנה, בחינות, מתח גבוה): משותף למסך המרצה ולמסך הכיתות של המנהל.
// הסטודנטים שברשימת הכיתה מקבלים את ההגדרות האלה ממולאות מראש בהרשמה.
import { exams } from '../data/exams';
import { FRAMEWORKS, YEARS, HV_EXAM, paths, pathOf } from '../data/paths';

export type ClassSettings = { fw: string; year: string; exams: string[]; hv: boolean };
const CHOICES = exams.filter((e) => e.code !== HV_EXAM);
let uid = 0;

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...kids);
  return el;
};

// מצייר את הטופס בתוך el ומחזיר פונקציה שקוראת את הערכים
export function classSettingsForm(el: HTMLElement, init: Partial<ClassSettings> = {}): () => ClassSettings {
  const id = 'cs' + ++uid;
  el.classList.add('cs-form');
  el.innerHTML = '';
  const fw = h('select', { name: id + '-fw' });
  fw.append(new Option('— בלי מילוי מראש —', ''), ...FRAMEWORKS.map((f) => new Option(f.label, f.id)));
  const year = h('select', { name: id + '-year' });
  const box = h('div', { className: 'cs-exams' });
  const checks = CHOICES.map((e) => {
    const c = h('input', { type: 'checkbox', value: e.code });
    box.append(h('label', {}, c, ` ${e.name} `, h('small', {}, e.code)));
    return c;
  });
  const hv = h('input', { type: 'checkbox' });
  const fillYears = () => {
    const ys = YEARS[fw.value] ?? [];
    year.innerHTML = '';
    year.append(...ys.map((y) => new Option(y.label, y.id)));
    year.disabled = !ys.length;
  };
  // בחירת מסגרת ושנה מסמנת את הבחינות של השנה (אפשר לשנות אחר כך)
  const preset = () => {
    const want = paths.find((p) => p.id === pathOf(fw.value, year.value))?.exams ?? [];
    if (fw.value && fw.value !== 'other') checks.forEach((c) => (c.checked = want.includes(c.value)));
  };
  fw.addEventListener('change', () => { fillYears(); preset(); });
  year.addEventListener('change', preset);
  el.append(
    h('div', { className: 'cs-row' }, h('label', {}, 'מסגרת', fw), h('label', {}, 'שנה', year)),
    h('p', { className: 'cs-hint' }, 'הבחינות של הכיתה (מסומנות לפי השנה, אפשר לשנות):'),
    box,
    h('label', { className: 'cs-hv' }, hv, ' גם מתח גבוה (HVE03)'),
  );
  fw.value = init.fw ?? '';
  fillYears();
  if (init.year) year.value = init.year;
  checks.forEach((c) => (c.checked = !!init.exams?.includes(c.value)));
  hv.checked = !!init.hv;
  return () => ({
    fw: fw.value,
    year: fw.value && fw.value !== 'other' ? year.value : '',
    exams: checks.filter((c) => c.checked).map((c) => c.value),
    hv: hv.checked,
  });
}

// תיאור קצר של ההגדרות, לטבלאות
export function settingsText(s: Partial<ClassSettings>): string {
  if (!s.fw && !s.exams?.length) return 'בלי מילוי מראש';
  const f = FRAMEWORKS.find((x) => x.id === s.fw)?.label.split(' – ')[0] ?? '';
  const y = YEARS[s.fw ?? '']?.find((x) => x.id === s.year)?.label ?? '';
  return [f, y, (s.exams ?? []).join(', '), s.hv ? 'מתח גבוה' : ''].filter(Boolean).join(' · ');
}
