import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { COMMAND_IDS } from './data/commands';
import { HELD_QUESTIONS } from './data/held-questions';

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
    labs: z.array(z.enum(['hv-bonding', 'rlc', 'rlc-ac', 'compression-ratio', 'valve-timing', 'wiring', 'scope', 'voltage-drop', 'brakes', 'hv-disconnect', 'hybrid-flow', 'insulation', 'charging', 'handshake-ac', 'handshake-dc', 'inverter', 'suspension', 'alignment', 'vvt', 'engine-3d', 'motor-3d', 'ev-3d', 'airbrake-3d', 'ckp-3d', 'leaf-3d', 'abs-3d', 'misfire', 'vref', 'cat-eff', 'dpf', 'turbo', 'turbo-3d', 'gearbox-3d', 'dc-charge-3d', 'ev-thermal-3d', 'planetary-3d', 'steering-geo', 'suspension-types', 'common-rail', 'differential', 'tc-3d', 'clutch-3d', 'starter', 'alternator', 'lead-acid', 'crank-forces', 'thermo-pv', 'network-topo', 'differential-3d', 'smr-3d', 'adas-3d', 'eps-3d', 'imu-3d', 'ev-drive', 'gear-saw', 'piston-kin', 'mollier', 'obd-dlc', 'brake-booster', 'ev-brake-blend', 'control-loop', 'susp-active', 'comp-circuit', 'crank-current', 'ev-hvac-jam', 'lift-hydraulic', 'oil-system', 'oil-wedge', 'inertia-orders', 'circuit-diag', 'motor-types', 'radiation', 'smart-mobility', 'engineer-calc', 'business-fin', 'garage-setup', 'service-mgmt', 'law-cases', 'fluid-symbols', 'tech-reading', 'starter-solenoid', 'v2x-junction', 'pareto-abc', 'ebs-flow', 'can-arb', 'hv-roles', 'body-current', 'venturi', 'fuel-intro', 'defog', 'ev-reduction', 'cv-joint', 'water-pump', 'resistor-net', 'cat-chem', 'pn-junction', 'otto-diesel', 'wankel', 'vvl-rocker', 'ml-learn', 'bore-stroke', 'logic-gates', 'road-load', 'stress-strain', 'spring-rate', 'coolant', 'headlight-level', 'combustion', 'cyber-gateway', 'srs-airbag', 'xil-v', 'flow-walk', 'sae-levels', 'ohm-power', 'fault-sim', 'periodic-table', 'knock-sensor', 'battery-volta', 'battery-lead', 'battery-lithium', 'battery-next', 'em-wave', 'em-spectrum', 'em-mains', 'resolver', 'resolver-service'])).default([]), // מעבדות אינטראקטיביות (src/components/labs). מקום בסיכום: <div data-lab-slot="id"></div>
    quizFrom: z.array(z.string()).default([]), // נושאים נוספים שמהם בחינת ההתמצאות שואבת שאלות סגורות
  }),
});

// שאלה: קובץ Markdown אחד לכל שאלה (או סעיף).
// גוף הקובץ: נוסח השאלה, ואחריו <!-- solution --> ואחריו הפתרון.
// אופציונלי: <!-- model-answer --> ואחריו תשובת מודל.
const questions = defineCollection({
  // שאלות שהנספח שלהן חסר לא נטענות (src/data/held-questions.ts)
  loader: glob({ pattern: ['**/*.md', ...HELD_QUESTIONS.map((id) => `!${id}.md`)], base: './src/content/questions' }),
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
    // שאלה סגורה: ארבע תשובות, ומספר התשובה הנכונה (1–4)
    options: z.array(z.string()).optional(),
    answer: z.number().int().min(1).max(4).optional(),
    // איור: נתיב בתוך public/figures, למשל "97006/2025-summer-b/q01.png"
    figure: z.string().optional(),
    // שיוך למבחן מלא: מזהה המועד (מתוך src/data/exams.ts) ומספר השאלה בשאלון
    sitting: z.string().optional(),
    number: z.number().int().optional(),
    // פרק בשאלון (בשאלוני משרד החינוך), למשל 'פרק ראשון: מנועים'
    part: z.string().optional(),
    // ---- שדות למידה (כולם אופציונליים, ראו README) ----
    command: z.enum(COMMAND_IDS).optional(), // מילת ההוראה: מה השאלה דורשת (src/data/commands.ts)
    optionNotes: z.array(z.string()).length(4).optional(), // שאלה סגורה: למה כל תשובה נכונה או שגויה, לפי הסדר א-ד
    terms: z.array(reference('glossary')).default([]), // מונחים ממילון המונחים, למשל 97006/compression-ratio
    hintAr: z.string().optional(), // רמז בערבית (טיוטה עד שהמרצה בודק)
  }),
});

// מילון מונחים: קובץ אחד לכל מונח, src/content/glossary/<סמל>/<id>.md
// גוף הקובץ: הגדרה קצרה בעברית, ואחרי <!-- ar --> הסבר בערבית.
const glossary = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/glossary' }),
  schema: z.object({
    he: z.string(),
    ar: z.string().optional(),
    en: z.string().optional(),
    abbr: z.string().optional(), // קיצור מקובל באנגלית, למשל TDC
    exampleEn: z.string().optional(), // משפט דוגמה מהמוסך (M9)
    topics: z.array(z.string()).default([]),
    figure: z.string().optional(),
    reviewed: z.boolean().default(false), // false = נכתב בעזרת AI, מוצג עם "טרם נבדק"
  }),
});

// דף עזר לבחינות ההתמחות: קטע אחד לכל תחום, מוצג בערכת הבחינה (src/pages/guide) של כל שאלון שמופיע ב-exams
const sheets = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/sheets' }),
  schema: z.object({ title: z.string(), exams: z.array(z.string()), order: z.number() }),
});

export const collections = { topics, questions, glossary, sheets };
