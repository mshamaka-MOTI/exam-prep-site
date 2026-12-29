// ציון ומשוב לנושא: משלב את התרגול (הסימון האחרון בכל שאלה) ואת בחינת ההתמצאות (הציון הגבוה).
// החישוב טהור (tests/grade.test.ts); readTopicGrade קורא את הנתונים מהדפדפן. המספרים: GRADE ב־src/data/learning.ts.
import { GRADE, MASTERY } from '../data/learning.ts';
import { quizHist, readHist, type Attempt, type Hist, type Mark } from './progress.ts';

export type GradeTopic = { id: string; qids: string[]; scored: boolean }; // scored: יש לנושא בחינת התמצאות עם ציון
export type TopicGrade = {
  answered: number; // שאלות שתורגלו בנושא (בלי שאלות שנענו רק בבחינת התמצאות)
  total: number;
  need: number; // כמה שאלות תרגול צריך כדי לסיים את הנושא
  practice: number | null; // 0–100
  quiz: number | null; // הציון הגבוה
  tries: number;
  grade: number | null; // ציון הנושא (סופי אם finished, אחרת ציון ביניים)
  state: 'none' | 'progress' | 'done';
  leftQuestions: number;
  leftQuiz: boolean;
  wrong: string[]; // שאלות שהסימון האחרון בהן הוא "לא הצלחתי" או "חלקית"
};

const POINTS: Record<Mark, number> = { good: 1, partial: MASTERY.partialWeight, bad: 0 };

export function gradeTopic(topic: GradeTopic, marks: Record<string, Mark | null | undefined>, hist: Hist, tries: Attempt[]): TopicGrade {
  const total = topic.qids.length;
  const marked = topic.qids.filter((id) => marks[id]);
  const practiced = marked.filter((id) => hist[id]?.[2] !== 'q');
  const need = Math.min(GRADE.minPractice, total);
  const pts = practiced.reduce((a, id) => a + POINTS[marks[id]!], 0);
  const practice = practiced.length ? Math.round((pts / practiced.length) * 100) : null;
  const quiz = topic.scored && tries.length ? Math.max(...tries.map((x) => x.score)) : null;
  // תשובה או שתיים עוד לא אומרות כלום: התרגול נכנס לציון רק מ־3 שאלות (או מכל השאלות, אם יש פחות)
  const p = practice !== null && practiced.length >= Math.min(GRADE.minForGrade, need) ? practice : null;
  const w = GRADE.practiceWeight;
  const grade = p === null ? quiz : quiz === null ? p : Math.round(p * w + quiz * (1 - w));
  const leftQuestions = Math.max(0, need - practiced.length);
  const leftQuiz = topic.scored && quiz === null;
  const touched = marked.length > 0 || quiz !== null;
  return {
    answered: practiced.length, total, need, practice, quiz, tries: topic.scored ? tries.length : 0, grade,
    state: !touched ? 'none' : !leftQuestions && !leftQuiz ? 'done' : 'progress',
    leftQuestions, leftQuiz,
    wrong: marked.filter((id) => marks[id] !== 'good'),
  };
}

/** מה נשאר כדי לסיים את הנושא, במילים. ריק = הנושא הושלם */
export function leftText(g: TopicGrade): string {
  const q = g.leftQuestions === 1 ? 'עוד שאלת תרגול אחת' : g.leftQuestions ? `עוד ${g.leftQuestions} שאלות תרגול` : '';
  return [q, g.leftQuiz ? 'בחינת התמצאות' : ''].filter(Boolean).join(' ו');
}

export type Feedback = { title: string; lines: string[]; band: number | null };
export function topicFeedback(g: TopicGrade): Feedback {
  const left = leftText(g);
  const lines: string[] = [];
  if (g.state === 'none') return { title: 'עוד לא התחלתם את הנושא', lines: [`בסיום מקבלים ציון ומשוב. כדי לסיים: ${left}.`], band: null };
  const band = g.grade === null ? null : GRADE.bands.find((b) => g.grade! >= b.min)!;
  if (g.state === 'done') lines.push(band!.text);
  else lines.push(`כדי לסיים את הנושא ולקבל ציון סופי: ${left}.`);
  if (g.practice !== null && g.quiz !== null && g.answered >= Math.min(GRADE.minForGrade, g.need)) {
    if (g.practice - g.quiz >= GRADE.gap) lines.push('בתרגול הצלחתם יותר מאשר בבחינה. נסו לתרגל בלי רמזים ובלי לפתוח את הפתרון.');
    else if (g.quiz - g.practice >= GRADE.gap) lines.push('בבחינה הצלחתם יותר מאשר בתרגול. פתרו שוב את שאלות התרגול שטעיתם בהן.');
  }
  return { title: g.state === 'done' ? band!.title : 'הנושא בתהליך', lines, band: band?.min ?? null };
}

/** הציון של נושא לפי מה ששמור בדפדפן (אחרי כניסה: גם מה ששוחזר מהחשבון) */
export function readTopicGrade(topic: GradeTopic, hist = readHist()): TopicGrade {
  const marks: Record<string, Mark | null> = {};
  for (const id of topic.qids) marks[id] = localStorage.getItem('rp:' + id) as Mark | null;
  return gradeTopic(topic, marks, hist, quizHist(topic.id));
}

/** סיכום לשאלון: כמה נושאים הושלמו, ממוצע הציונים שלהם, ובכמה כבר התחילו */
export function examSummary(grades: TopicGrade[]) {
  const done = grades.filter((g) => g.state === 'done');
  return {
    total: grades.length,
    done: done.length,
    progress: grades.filter((g) => g.state === 'progress').length,
    avg: done.length ? Math.round(done.reduce((a, g) => a + g.grade!, 0) / done.length) : null,
  };
}
