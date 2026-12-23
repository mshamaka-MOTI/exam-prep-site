import type { Exam } from '../data/exams';

// אילו שאלונים מקבלים דפי הדפסה (סיכומי נושאים ופתרונות). כרגע: שאלוני משרד החינוך לכיתות יג–יד.
export const printable = (exam: Pick<Exam, 'track' | 'active'>) => exam.track === 'college' && exam.active !== false;

// בחוברת הסיכומים כמה נושאים יושבים באותו דף, ולכן כותרות כמו "תפקיד" או "מבנה" מקבלות מאסטרו את אותו מזהה.
// כאן מוסיפים לכל מזהה כותרת קידומת של הנושא, ומעדכנים גם קישורים פנימיים (href="#…") שמפנים אליו.
export const scopeHeadingIds = (html: string, prefix: string) => {
  const renamed = new Set<string>();
  const out = html.replace(/<(h[1-6])(\s[^>]*?)?\sid="([^"]+)"/gi, (_m, tag: string, attrs = '', id: string) => {
    renamed.add(id);
    return `<${tag}${attrs} id="${prefix}${id}"`;
  });
  return out.replace(/href="#([^"]+)"/g, (m, id: string) => (renamed.has(id) ? `href="#${prefix}${id}"` : m));
};

// קידומת למזהים מתוך מזהה הנושא (למשל 737001/engine-block → 737001-engine-block-)
export const topicIdPrefix = (topicId: string) => topicId.replace(/[^\p{L}\p{N}_-]+/gu, '-') + '-';
