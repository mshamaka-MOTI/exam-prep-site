// נתוני אינדקס הנושאים לדף /topics/: העץ, הקישורים והשאלות של כל נושא. נבנה בכל בנייה מהתוכן של האתר.
import type { APIRoute } from 'astro';
import { topicData } from '../../lib/topic-data';

export const GET: APIRoute = async () => new Response(JSON.stringify(await topicData()), { headers: { 'Content-Type': 'application/json' } });
