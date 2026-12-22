// מסלולי לימוד שהסטודנט בוחר בכניסה הראשונה, והשאלונים שכל מסלול פותח.
// מתח גבוה (737919) הוא תוספת שכל אחד יכול לסמן.
export type PathId = 'mahat1' | 'mahat23' | 'yg' | 'yd' | 'all';

export const paths: { id: PathId; label: string; hint: string; exams: string[] }[] = [
  { id: 'mahat1', label: 'מה"ט – הנדסאי רכב, שנה א׳', hint: 'מדע וטכנולוגיה ברכב (97006)', exams: ['97006'] },
  { id: 'mahat23', label: 'מה"ט – הנדסאי רכב, שנה ב׳ או ג׳', hint: 'אבחון תקלות במנוע וברכב (97007)', exams: ['97007'] },
  { id: 'yg', label: 'כיתה יג – משרד החינוך', hint: 'כל שאלוני יג', exams: ['737001', '737911', '737921'] },
  { id: 'yd', label: 'כיתה יד – משרד החינוך', hint: 'כל שאלוני יד', exams: ['737003', '737913', '737923'] },
  { id: 'all', label: 'מרצה / אחר', hint: 'כל השאלונים באתר', exams: [] },
];

export const HV_EXAM = '737919';

// מסגרת ושנה (שאלות ההרשמה) ← מסלול
export const FRAMEWORKS = [
  { id: 'moe', short: 'משרד החינוך', label: 'משרד החינוך – כיתות יג–יד', hint: 'כיתות יג–יד, תחבורה ואוטוטק' },
  { id: 'mahat', short: 'מה"ט', label: 'מה"ט – הנדסאי רכב', hint: 'הנדסאי רכב, מכללה טכנולוגית' },
  { id: 'other', short: 'אחר', label: 'אחר', hint: 'לימוד עצמאי, הסמכת מתח גבוה בלבד, או סתם סקרנות' },
] as const;
export const YEARS: Record<string, { id: string; label: string }[]> = {
  mahat: [{ id: '1', label: 'שנה א׳' }, { id: '2', label: 'שנה ב׳' }, { id: '3', label: 'שנה ג׳' }],
  moe: [{ id: 'yg', label: 'כיתה יג' }, { id: 'yd', label: 'כיתה יד' }],
};
export function pathOf(fw?: string, year?: string): PathId {
  if (fw === 'mahat') return year === '1' ? 'mahat1' : 'mahat23';
  if (fw === 'moe') return year === 'yd' ? 'yd' : 'yg';
  return 'all';
}

// השאלונים שהאתר משבץ לפי המסגרת והכיתה (מבחן המעבר 773701 לא משובץ לבד: מי שצריך מוסיף אותו ב"המסלול שלי")
export const defaultExams = (fw?: string, year?: string): string[] =>
  !fw || fw === 'other' || !year ? [] : [...(paths.find((p) => p.id === pathOf(fw, year))?.exams ?? [])];

// שם הכיתה שנשמר בגיליון לפי הבחירה, ובחזרה: משם הכיתה למסגרת ולשנה
export const NO_GROUP = 'ללא כיתה';
export function groupLabel(fw?: string, year?: string): string {
  if (fw === 'other') return 'לימוד עצמאי';
  const y = YEARS[fw ?? '']?.find((x) => x.id === year);
  return y ? (fw === 'mahat' ? 'מה"ט ' : '') + y.label : '';
}
export function placeOf(group?: string): { fw: string; year: string } | null {
  if (group === groupLabel('other')) return { fw: 'other', year: '' };
  for (const fw of Object.keys(YEARS)) for (const y of YEARS[fw]) if (group === groupLabel(fw, y.id)) return { fw, year: y.id };
  return null;
}
type Place = { group?: string; fw?: string; year?: string; path?: string; exams?: string[] };
// אחרי האימות: משבץ מסגרת, כיתה ושאלונים לפי הבחירה (שעברה בשדה group).
// סטודנט שכבר רשום באותה כיתה שומר על השאלונים שבחר; כיתה אחרת = השאלונים שלה. changed: צריך לשמור גם בשרת
export function placeStudent<T extends Place>(s: T): { s: T; changed: boolean } {
  const c = placeOf(s.group);
  if (c && (c.fw !== s.fw || c.year !== (s.year ?? ''))) {
    return { s: { ...s, ...c, path: pathOf(c.fw, c.year), exams: defaultExams(c.fw, c.year) }, changed: true };
  }
  const exams = defaultExams(s.fw, s.year);
  if (exams.length && !s.exams?.length) return { s: { ...s, path: pathOf(s.fw, s.year), exams }, changed: true };
  return { s, changed: false };
}

// השאלונים של הסטודנט: מה ששובץ או בחר, ואם אין – לפי המסלול; רשימה ריקה = הכול
export function myExams(path?: string, hv?: boolean, exams?: string[]): string[] {
  if (exams?.length) {
    const base = exams.filter((x) => x !== HV_EXAM);
    return hv ? [...base, HV_EXAM] : base;
  }
  const p = paths.find((x) => x.id === path);
  if (!p || p.id === 'all') return [];
  return hv ? [...p.exams, HV_EXAM] : p.exams;
}
