import type { Exam } from '../data/exams';

// אילו שאלונים מקבלים דפי הדפסה (סיכומי נושאים ופתרונות). כרגע: שאלוני משרד החינוך לכיתות יג–יד.
export const printable = (exam: Pick<Exam, 'track' | 'active'>) => exam.track === 'college' && exam.active !== false;
