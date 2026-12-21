// מסלולי לימוד שהסטודנט בוחר בכניסה הראשונה, והשאלונים שכל מסלול פותח.
// מתח גבוה (737919) הוא תוספת שכל אחד יכול לסמן.
export type PathId = 'mahat1' | 'mahat23' | 'yg' | 'yd' | 'all';

export const paths: { id: PathId; label: string; hint: string; exams: string[] }[] = [
  { id: 'mahat1', label: 'מה"ט – הנדסאי רכב, שנה א׳', hint: 'מדע וטכנולוגיה ברכב (97006)', exams: ['97006'] },
  { id: 'mahat23', label: 'מה"ט – הנדסאי רכב, שנה ב׳ או ג׳', hint: 'אבחון תקלות במנוע וברכב (97007)', exams: ['97007'] },
  { id: 'yg', label: 'כיתה יג – משרד החינוך', hint: 'כל שאלוני יג ומבחן המעבר', exams: ['737001', '737911', '737921', '773701'] },
  { id: 'yd', label: 'כיתה יד – משרד החינוך', hint: 'כל שאלוני יד', exams: ['737003', '737913', '737923'] },
  { id: 'all', label: 'מרצה / אחר', hint: 'כל השאלונים באתר', exams: [] },
];

export const HV_EXAM = '737919';

// מסגרת ושנה (שאלות ההרשמה) ← מסלול
export const FRAMEWORKS = [
  { id: 'mahat', label: 'מה"ט – הנדסאי רכב', hint: 'מכללה טכנולוגית, בחינות גמר של מה"ט' },
  { id: 'moe', label: 'משרד החינוך – כיתות יג–יד', hint: 'תחבורה מתקדמת ואוטוטק' },
  { id: 'other', label: 'אחר', hint: 'לימוד עצמאי, הסמכת מתח גבוה בלבד, או סתם סקרנות' },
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

// השאלונים של הסטודנט: מה שסימן בהרשמה, ואם אין – לפי המסלול; רשימה ריקה = הכול
export function myExams(path?: string, hv?: boolean, exams?: string[]): string[] {
  if (exams?.length) {
    const base = exams.filter((x) => x !== HV_EXAM);
    return hv ? [...base, HV_EXAM] : base;
  }
  const p = paths.find((x) => x.id === path);
  if (!p || p.id === 'all') return [];
  return hv ? [...p.exams, HV_EXAM] : p.exams;
}
