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

function niceStep(span: number): number {
    // About 80 stops along the ruler: fine enough to land in any band, coarse
    // enough that the number doesn't churn through decimals while dragging.
    const raw = span / 80;
    const p = 10 ** Math.floor(Math.log10(raw));
    const n = raw / p;
    return (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * p;
}

/** What a drag along a row's rail moves the amount by: about a sixtieth of
 *  the least common dose, never finer than the source writes its own doses,
 *  nor coarser than the rail's span asks. */
export function stepOf(row: DoseRow, lo: number, hi: number): number {
    const common = row.segments?.common;
    const bySpan = niceStep((row.domain?.[1] ?? hi) - lo);
    const places10 = (n: number) => 10 ** -(String(n).split('.')[1]?.length ?? 0);
    return common ? Math.min(bySpan, Math.max(niceStep((common[0] / 60) * 80), Math.min(places10(common[0]), places10(common[1])))) : bySpan;
}

/** A row's levels as the rail draws them outside the ruler (the log form):
 *  each level's run of ticks in its colour, Threshold hatched, the scale
 *  broken past Extreme and long enough to show it. */
export function railOf(row: DoseRow): { zones: { from: number; color: string; hatch?: boolean }[]; domain: [number, number]; breakFrom?: number; threshold?: number; lo: number; hi: number; step: number } {
    const seg = row.segments ?? {};
    const extreme = extremeFrom(row);
    const t = parseFloat(row.threshold ?? '');
    const threshold = !row.says && Number.isFinite(t) && seg.light && t < seg.light[0] ? t : undefined;
    const zones = [
        ...(threshold != null ? [{ from: threshold, color: 'var(--tier-threshold)', hatch: true }] : []),
        ...(['light', 'common', 'strong', 'heavy'] as const).flatMap(b => (seg[b] ? [{ from: seg[b]![0], color: `var(--tier-${b})` }] : [])),
        ...(extreme != null ? [{ from: extreme, color: 'var(--tier-extreme)' }] : []),
    ];
    const lo = row.domain?.[0] ?? Math.max(0, (seg.light?.[0] ?? 0) * 0.8);
    const hi = extreme != null ? extreme * 3 : (row.domain?.[1] ?? seg.heavy?.[1] ?? (seg.strong?.[1] ?? seg.common?.[1] ?? 1) * 1.3);
    return { zones, domain: [Math.max(lo, hi / 400, 1e-6), hi], breakFrom: extreme ?? undefined, threshold, lo, hi, step: stepOf(row, lo, hi) };
}
