// בחינת התמצאות לכל נושא: 10 שאלות סגורות שנבחרות באקראי מהמאגר של הנושא.
import { getCollection, getEntry } from 'astro:content';
import { dedupe } from './dedupe';

export const QUIZ_SIZE = 10;

// המאגר: השאלות הסגורות של הנושא, ועוד השאלות של נושאים קרובים (quizFrom בדף הנושא)
export async function quizPool(topicId: string) {
  const topic = await getEntry('topics', topicId);
  const ids = new Set([topicId, ...(topic?.data.quizFrom ?? [])]);
  return dedupe(await getCollection('questions', (q) => ids.has(q.data.topic) && q.data.kind === 'closed')).list
    .filter((q) => q.data.options?.length && q.data.answer)
    .sort((a, b) => Number(b.data.topic === topicId) - Number(a.data.topic === topicId) || a.data.order - b.data.order);
}

// מילות משוב לפי הציון
export const bands = [
  { min: 90, title: 'מצוין!', text: 'אתם שולטים בנושא. אפשר לעבור לנושא הבא, או לתרגל שאלות פתוחות בנושא הזה.' },
  { min: 75, title: 'טוב מאוד', text: 'הבסיס חזק. עברו על השאלות שטעיתם בהן וקראו את ההסבר, ואז נסו בחינה חדשה.' },
  { min: 55, title: 'עובר, אבל יש מה לחזק', text: 'חזרו על הסיכום של הנושא, בעיקר על החלקים של השאלות שטעיתם בהן, ונסו שוב.' },
  { min: 0, title: 'כדאי לחזור על הנושא', text: 'קראו שוב את הסיכום ואת "מה צריך לדעת לבחינה", תרגלו כמה שאלות עם פתרון, ורק אז נסו בחינה חדשה.' },
];
