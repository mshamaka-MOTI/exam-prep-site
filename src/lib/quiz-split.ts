// בחינת התמצאות: אילו שאלות נכנסות לציון, ואילו מוצגות רק כ"אתגר" נפרד בלי ציון.
// בשאלונים שב־SCORE_SAME_EXAM נכנסות לציון רק שאלות מאותו שאלון. שאלות משאלון אחר (למשל 97007 בנושא של 97006)
// עוברות לאתגר. בשאלוני משרד החינוך המאגר נשאר מעורב: רוב השאלות הסגורות שלהם באות מהמאגר של מה"ט.
// קובץ בלי astro:content, כדי שאפשר יהיה לבדוק אותו ב־node --test.
export const QUIZ_SIZE = 10;
export const CHALLENGE_SIZE = 5; // אתגר אחרי בחינה עם ציון
export const SCORE_SAME_EXAM = new Set(['97006']);

type Q = { data: { exam: string } };
export type QuizMode = 'scored' | 'challenge' | null; // challenge = אין מספיק שאלות לציון, יש רק אתגר

export function splitPool<T extends Q>(pool: T[], topicExam: string) {
  if (!SCORE_SAME_EXAM.has(topicExam)) return { scored: pool, challenge: [] as T[] };
  return {
    scored: pool.filter((q) => q.data.exam === topicExam),
    challenge: pool.filter((q) => q.data.exam !== topicExam),
  };
}

export function quizMode(scored: number, challenge: number): QuizMode {
  if (scored >= QUIZ_SIZE) return 'scored';
  if (challenge >= QUIZ_SIZE) return 'challenge';
  return null;
}

/** השאלונים שמהם באות שאלות האתגר, למשל "97007" */
export const challengeExams = (challenge: Q[]) => [...new Set(challenge.map((q) => q.data.exam))].sort();
