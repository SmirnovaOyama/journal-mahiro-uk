/* The journal as a calendar (components/JournalCalendar.tsx): which months
   it covers, how each one lays out in weeks, and which day each session
   falls on. A session belongs to the day it began, as its row in the list
   says, by the device's own clock. A start no date can hold (a number past
   what JavaScript's Date can count) belongs to no day and no month, so it
   leaves the rest drawn. Nothing here touches the page, so
   tests/calendar.test.ts can read it as it is. */

/** A month: its year, and the month itself from 0 (January) to 11. */
export interface Month {
    y: number;
    m: number;
}

/** What the calendar draws, newest first: a month, or a run of months
 *  with nothing in them, folded into one summary (oldest and newest). */
export type Block = { month: Month } | { gap: [Month, Month] };

/** The first day of the week, 0 for Sunday to 6 for Saturday, as calendars
 *  set it where each of the site's languages is read (lib/i18n.ts,
 *  dateLocale): Sunday in Taiwan, Monday in mainland China and in the
 *  British English the site writes its dates in. */
export const firstDayOf = (locale: string) => (locale === 'zh-TW' ? 0 : 1);

const pad = (n: number) => String(n).padStart(2, '0');

/** Whether a moment is one a date can hold. */
const valid = (t: number) => Number.isFinite(new Date(t).getTime());

/** A day at noon by the device's clock, for any year: `new Date(y, m, d)`
 *  would read the years 0 to 99 as 1900 to 1999. Noon keeps it clear of a
 *  clock change at midnight. A month or day past the end runs on into the
 *  next, as the Date constructor's does. */
export function dateOf(y: number, m: number, d: number) {
    const t = new Date(0);
    t.setFullYear(y, m, d);
    t.setHours(12, 0, 0, 0);
    return t;
}

/** "2026-12": a month as a key. */
export const monthKey = ({ y, m }: Month) => `${y}-${pad(m + 1)}`;

/** "2026-12-04": the day a moment falls on, by the device's clock. */
export function dayKey(t: number | Date) {
    const d = new Date(t);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** "2026-12", from a day's key ("2026-12-04"), whatever the year's length. */
export const monthOfDay = (k: string) => k.slice(0, k.lastIndexOf('-'));

/** Each day's sessions, in the order they began. */
export function byDay<S extends { start: number }>(sessions: S[]): Map<string, S[]> {
    const out = new Map<string, S[]>();
    for (const s of sessions.filter(s => valid(s.start)).sort((a, b) => a.start - b.start)) {
        const k = dayKey(s.start);
        const list = out.get(k);
        if (list) list.push(s);
        else out.set(k, [s]);
    }
    return out;
}

/** Every month from the first session's to this one, newest first; to the
 *  last session's instead, if one was logged ahead of today. This month is
 *  always among them, whatever the starts are. */
export function monthsOf(starts: number[], now: number): Month[] {
    const index = (t: number) => {
        const d = new Date(t);
        return d.getFullYear() * 12 + d.getMonth();
    };
    // One pass, as a spread into Math.max runs out of room past some
    // hundred thousand starts.
    let first = index(now);
    let last = first;
    for (const t of starts) {
        if (!valid(t)) continue;
        const k = index(t);
        if (k < first) first = k;
        else if (k > last) last = k;
    }
    const out: Month[] = [];
    for (let k = last; k >= first; k--) out.push({ y: Math.floor(k / 12), m: ((k % 12) + 12) % 12 });
    return out;
}

/** A month as weeks of seven days: each day of the month by its number,
 *  and null for the places before the 1st and after the last day. */
export function weeksOf({ y, m }: Month, firstDay: number): (number | null)[][] {
    const lead = (dateOf(y, m, 1).getDay() - firstDay + 7) % 7;
    const days = dateOf(y, m + 1, 0).getDate();
    const cells: (number | null)[] = [...Array<null>(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
    while (cells.length % 7) cells.push(null);
    const weeks: (number | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
    return weeks;
}

/** The months to draw, newest first, with each run of months that have no
 *  session folded into one summary. This month is always drawn in full, so
 *  today can be found in it. */
export function blocksOf(months: Month[], has: (mo: Month) => boolean, now: number): Block[] {
    const current = monthKey({ y: new Date(now).getFullYear(), m: new Date(now).getMonth() });
    const out: Block[] = [];
    for (const mo of months) {
        if (has(mo) || monthKey(mo) === current) {
            out.push({ month: mo });
            continue;
        }
        const prev = out[out.length - 1];
        // Newest first: a month older than the run before it extends it.
        if (prev && 'gap' in prev) prev.gap[0] = mo;
        else out.push({ gap: [mo, mo] });
    }
    return out;
}
