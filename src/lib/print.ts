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

// הסיכומים נכתבו לדף הנושא (/topic/<סמל>/<נושא>/), ולכן קישור יחסי בהם (איור, נושא אחר, מילון) נשבר
// בדף הדפסה שיושב בנתיב אחר. כאן הופכים כל קישור יחסי לנתיב מלא לפי כתובת דף הנושא.
// קישור לשאלה (href="#q-…") מפנה לדף הנושא, כי בדפי ההדפסה לשאלות אין מזהים.
export const rebaseLinks = (html: string, topicPath: string) => {
  const origin = 'http://x';
  const resolve = (v: string) => {
    const u = new URL(v, origin + topicPath);
    return u.pathname + u.search + u.hash;
  };
  return html.replace(/(\s(?:href|src))="([^"]+)"/g, (m, attr: string, v: string) => {
    if (v.startsWith('#')) return v.startsWith('#q-') ? `${attr}="${topicPath}${v}"` : m;
    if (/^(\/|[a-z][a-z0-9+.-]*:)/i.test(v)) return m;
    return `${attr}="${resolve(v)}"`;
  });
};

// קידומת למזהים מתוך מזהה הנושא (למשל 737001/engine-block → 737001-engine-block-)
export const topicIdPrefix = (topicId: string) => topicId.replace(/[^\p{L}\p{N}_-]+/gu, '-') + '-';
