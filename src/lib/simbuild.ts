// הרכבת בחינה במחולל (src/pages/sim): מבחן קצר, ומבחן מנושאים שהסטודנט בחר.
// המבנה נגזר מהבחינה האמיתית: אותם חלקים, אותו ניקוד לשאלה, ואותו יחס בין השאלות שמופיעות לשאלות שעונים עליהן.
// קובץ בלי DOM ובלי astro, כדי שאפשר יהיה לבדוק אותו ב־node --test.

export type Slot = { kind: string; topic: string; part: string; sec: number };
export type Sec = { part: string; kind: string; take: number | null; pts: number; cap: number | null };
export type Row = [string, string, number]; // מזהה, נושא, 1 = סגורה

const shuffle = <T>(a: T[], rand: () => number): T[] => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
};
const half = (n: number) => Math.ceil(n / 2);

/** כמה שאלות יש בכל חלק של הבחינה, במבחן מלא או קצר */
export const targets = (template: Slot[], secs: Sec[], short: boolean): number[] =>
  secs.map((_, i) => template.filter((s) => s.sec === i).length).map((n) => (short ? half(n) : n));

/** מבחן קצר: אילו מקומות בבחינה נשארים. לפחות מקום אחד מכל פרק, והשאר ביחס לגודל הפרק */
export function shortSlots(template: Slot[], secs: Sec[], rand: () => number = Math.random): number[] {
  const out: number[] = [];
  targets(template, secs, true).forEach((want, si) => {
    const parts = new Map<string, number[]>();
    template.forEach((s, i) => { if (s.sec === si) parts.set(s.part, [...(parts.get(s.part) ?? []), i]); });
    const lists = [...parts.values()];
    const total = lists.reduce((n, l) => n + l.length, 0);
    const quota = lists.map((l) => Math.max(1, Math.floor((want * l.length) / total)));
    // מה שנשאר אחרי העיגול הולך לפרקים שחסר להם הכי הרבה
    while (quota.reduce((a, b) => a + b, 0) < want) {
      const gap = lists.map((l, k) => (quota[k] < l.length ? (want * l.length) / total - quota[k] : -Infinity));
      quota[gap.indexOf(Math.max(...gap))]++;
    }
    lists.forEach((l, k) => out.push(...shuffle(l, rand).slice(0, quota[k])));
  });
  return out.sort((a, b) => a - b);
}

const kindOfSec = (template: Slot[], secs: Sec[], si: number): 0 | 1 =>
  secs[si].kind === 'closed' ? 1 : secs[si].kind === 'open' ? 0 : template.some((s) => s.sec === si && s.kind === 'open') ? 0 : 1;

/** כמה שאלות יהיו בפועל בכל חלק, כשבוחרים נושאים: לא יותר ממה שיש במאגר בנושאים האלה */
export function pickedCounts(template: Slot[], secs: Sec[], index: Row[], topics: string[], short: boolean): number[] {
  return targets(template, secs, short).map((want, si) => {
    const kind = kindOfSec(template, secs, si);
    const have = index.filter(([, t, k]) => topics.includes(t) && (secs[si].kind === 'any' || k === kind)).length;
    return Math.min(want, have);
  });
}

/** מבחן מנושאים שנבחרו: בכל חלק סבב בין הנושאים, וקודם שאלות שעוד לא נענו. בחלק בלי סוג קבוע, קודם שאלות מהסוג שבבחינה */
export function pickFromTopics(template: Slot[], secs: Sec[], index: Row[], topics: string[], short: boolean, seen: (id: string) => boolean = () => false, rand: () => number = Math.random): { id: string; topic: string; sec: number }[] {
  const used = new Set<string>();
  return pickedCounts(template, secs, index, topics, short).flatMap((want, si) => {
    const kind = kindOfSec(template, secs, si);
    const lists = shuffle(topics, rand).map((t) =>
      shuffle(index.filter(([id, tt, k]) => tt === t && !used.has(id) && (secs[si].kind === 'any' || k === kind)), rand)
        .sort((a, b) => Number(a[2] !== kind) - Number(b[2] !== kind) || Number(seen(a[0])) - Number(seen(b[0]))));
    const out: { id: string; topic: string; sec: number }[] = [];
    for (let i = 0; out.length < want && lists.some((l) => i < l.length); i++)
      for (const l of lists) if (i < l.length && out.length < want) { used.add(l[i][0]); out.push({ id: l[i][0], topic: l[i][1], sec: si }); }
    return out;
  });
}

/** כללי הניקוד למבחן עם פחות שאלות: מספר השאלות שעונים עליהן והתקרה קטנים באותו יחס */
export function scaleSecs(template: Slot[], secs: Sec[], counts: number[]): Sec[] {
  const full = targets(template, secs, false);
  return secs.map((s, i) => {
    const r = full[i] ? counts[i] / full[i] : 0;
    return {
      ...s,
      take: s.take === null ? null : counts[i] && Math.min(counts[i], Math.max(1, Math.round(s.take * r))),
      cap: s.cap === null ? null : Math.round((s.cap * r) / s.pts) * s.pts,
    };
  });
}

/** הניקוד המרבי של כל חלק */
export const maxPoints = (secs: Sec[], counts: number[]): number[] =>
  secs.map((s, i) => { const m = Math.min(s.take ?? counts[i], counts[i]) * s.pts; return s.cap === null ? m : Math.min(m, s.cap); });

/** זמן הבחינה, ביחס לניקוד שלה מתוך הבחינה המלאה, מעוגל לחמש דקות */
export function scaleMinutes(minutes: number, template: Slot[], secs: Sec[], counts: number[]): number {
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  const full = sum(maxPoints(secs, targets(template, secs, false)));
  const now = sum(maxPoints(scaleSecs(template, secs, counts), counts));
  return full ? Math.max(5, Math.round((minutes * now) / full / 5) * 5) : minutes;
}

/** "שעתיים", "שעה ו־50 דקות" */
export function timeText(min: number): string {
  const h = Math.floor(min / 60), m = min % 60;
  const hs = h === 1 ? 'שעה' : h === 2 ? 'שעתיים' : `${h} שעות`;
  return !h ? `${m} דקות` : !m ? hs : `${hs} ו־${m} דקות`;
}
