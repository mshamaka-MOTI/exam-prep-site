import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// דף נושא: קובץ Markdown אחד לכל נושא. גוף הקובץ = הסיכום.
const topics = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/topics' }),
  schema: z.object({
    title: z.string(),
    exam: z.string(), // סמל שאלון, למשל 97006
    course: z.string(), // מזהה קורס מתוך src/data/exams.ts
    chapters: z.string().optional(), // פרקים בתכנית הלימודים, למשל "12, 15"
    order: z.number(),
    mustKnow: z.array(z.string()).default([]), // "מה צריך לדעת לבחינה"
    draft: z.boolean().default(false), // true = הסיכום עדיין טיוטה
  }),
});

// שאלה: קובץ Markdown אחד לכל שאלה (או סעיף).
// גוף הקובץ: נוסח השאלה, ואחריו <!-- solution --> ואחריו הפתרון.
// אופציונלי: <!-- model-answer --> ואחריו תשובת מודל.
const questions = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/questions' }),
  schema: z.object({
    title: z.string(),
    exam: z.string(),
    topic: z.string(), // מזהה דף הנושא, למשל 97006/brakes
    source: z.object({
      label: z.string(), // למשל "מה"ט 97006, קיץ 2025 מועד א, שאלה 3"
      url: z.string().url().optional(), // קישור לשאלון המקורי
    }),
    kind: z.enum(['open', 'closed']).default('open'),
    type: z.enum(['חישוב', 'הסבר', 'שרטוט', 'אבחון']),
    difficulty: z.number().int().min(1).max(3),
    points: z.number().optional(),
    hints: z.array(z.string()).default([]),
    video: z.string().url().optional(),
    order: z.number().default(0),
  }),
});

export const collections = { topics, questions };
