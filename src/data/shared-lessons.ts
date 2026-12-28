// שיעור שכתוב פעם אחת ומופיע במפת הנושאים של כמה שאלונים.
// המפתח: מזהה הנושא (שאלון הבית). הערך: השאלונים והקורסים הנוספים שבהם השיעור רלוונטי (קורס מתוך exams.ts).
// השיעור, התרגול והציונים נשארים תחת שאלון הבית. ההופעה בתיכון נקבעת ב־hs3710.ts (שדה lessons).
export type SharedAt = { exam: string; course: string };

export const SHARED_LESSONS: Record<string, SharedAt[]> = {
  '97006/two-stroke': [{ exam: '773701', course: 'engine' }, { exam: '737911', course: 'engines' }, { exam: '737921', course: 'engines' }],
  '97006/engine-curves': [{ exam: '737001', course: 'science' }, { exam: '737913', course: 'engines' }, { exam: '737921', course: 'engines' }, { exam: '737923', course: 'engines' }],
  '97006/multimeter': [{ exam: '97007', course: 'method' }, { exam: '773701', course: 'electrical' }, { exam: '737001', course: 'systems' }, { exam: '737003', course: 'systems' }],
  '97006/fuses': [{ exam: '97007', course: 'electrical' }, { exam: '773701', course: 'electrical' }, { exam: '737001', course: 'systems' }],
  '97007/starter-bench': [{ exam: '97006', course: 'electrical' }, { exam: '737911', course: 'comms' }],
  '97006/annual-test': [{ exam: '97007', course: 'vehicle' }, { exam: '737003', course: 'infra' }],
  '97007/network-history': [{ exam: '737911', course: 'comms' }, { exam: '737913', course: 'comms' }, { exam: '737921', course: 'hybrid' }, { exam: '737923', course: 'comms' }],
};

export const sharedIn = (exam: string, course: string) =>
  Object.keys(SHARED_LESSONS).filter((id) => SHARED_LESSONS[id].some((s) => s.exam === exam && s.course === course));
