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

// השאלונים של הסטודנט לפי המסלול; רשימה ריקה = הכול
export function myExams(path?: string, hv?: boolean): string[] {
  const p = paths.find((x) => x.id === path);
  if (!p || p.id === 'all') return [];
  return hv ? [...p.exams, HV_EXAM] : p.exams;
}
