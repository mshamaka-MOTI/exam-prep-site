// בחינת התמצאות לכל נושא: 10 שאלות סגורות שנבחרות באקראי מהמאגר של הנושא.
import { getCollection } from 'astro:content';

export const QUIZ_SIZE = 10;

export async function quizPool(topicId: string) {
  return (await getCollection('questions', (q) => q.data.topic === topicId && q.data.kind === 'closed'))
    .filter((q) => q.data.options?.length && q.data.answer)
    .sort((a, b) => a.data.order - b.data.order);
}

// מילות משוב לפי הציון
export const bands = [
  { min: 90, title: 'מצוין!', text: 'אתם שולטים בנושא. אפשר לעבור לנושא הבא, או לתרגל שאלות פתוחות בנושא הזה.' },
  { min: 75, title: 'טוב מאוד', text: 'הבסיס חזק. עברו על השאלות שטעיתם בהן וקראו את ההסבר, ואז נסו בחינה חדשה.' },
  { min: 55, title: 'עובר, אבל יש מה לחזק', text: 'חזרו על הסיכום של הנושא, בעיקר על החלקים של השאלות שטעיתם בהן, ונסו שוב.' },
  { min: 0, title: 'כדאי לחזור על הנושא', text: 'קראו שוב את הסיכום ואת "מה צריך לדעת לבחינה", תרגלו כמה שאלות עם פתרון, ורק אז נסו בחינה חדשה.' },
];
