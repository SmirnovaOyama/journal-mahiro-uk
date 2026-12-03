import type { DoseRow } from './data';

/* Sources whose levels are what people take for the effects, not what a
   label gives: "Common" on zolpidem is 20 to 30 mg, its label's most 10. */
export const RECREATIONAL = /PsychonautWiki|TripSit|FreeODwiki/;

/** Where "Extreme" begins on a row's ruler, in the row's unit. No source
 *  has such a level: theirs stop at Heavy, open-ended ("700 mg+"). It is
 *  put at twice where Heavy starts, or at Heavy's own upper end where the
 *  source gives one that is higher, and the ruler says so under its levels.
 *  Only on recreational ladders, and not where a row words its own levels
 *  (a drink's cans, decaf coffee). */
export function extremeFrom(row: DoseRow): number | null {
    const heavy = row.segments?.heavy;
    if (!heavy || row.says || !RECREATIONAL.test(row.source ?? '')) return null;
    return row.heavy?.endsWith('+') ? heavy[0] * 2 : Math.max(heavy[0] * 2, heavy[1]);
}

/** Each level's colour (oyama-tokens.css, --tier-*), as a text colour class. */
export const TIER_TONE = {
    below: 'text-[var(--text-muted)]',
    threshold: 'text-[var(--tier-threshold)]',
    light: 'text-[var(--tier-light)]',
    common: 'text-[var(--tier-common)]',
    strong: 'text-[var(--tier-strong)]',
    heavy: 'text-[var(--tier-heavy)]',
    extreme: 'text-[var(--tier-extreme)]',
} as const;
