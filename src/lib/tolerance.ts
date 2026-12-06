/* How tolerant the doses so far have left someone, as one number over time:
   an estimate drawn from the three things the data gives for a substance.

   - Building: "Full tolerance within 1 - 4 days of daily use" is taken as
     each day of use adding a quarter, up to full. Where it comes at once (a
     psychedelic) one dose is full. Where the data only says "with prolonged
     use", no number says how long: ASSUMED_BUILD days is used, and the page
     says so.
   - Fading: from full it is down to half after the data's "Half tolerance"
     and gone after its "Baseline", in two straight runs. From anywhere
     lower it follows the same line from that height.

   It is an estimate of a pattern, not a measurement of anyone. */

export interface Tol {
    /** ms from full down to half, and down to none. */
    half: number;
    reset: number;
    /** Days of use in a row to full: 0 at once, null where no number is given. */
    build: number | null;
}

export const ASSUMED_BUILD = 14;

/** A level right after a dose. */
export interface Step {
    t: number;
    level: number;
}

const DAY = 86_400_000;

/** The day a time falls on, counted from 1970 in the reader's own time. */
export const dayNo = (t: number) => {
    const d = new Date(t);
    return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
};

/** How long after full the fading line is at this level. */
const clockOf = (level: number, tol: Tol) => (level >= 0.5 ? ((1 - level) / 0.5) * tol.half : tol.half + ((0.5 - level) / 0.5) * (tol.reset - tol.half));

const levelOn = (c: number, tol: Tol) => (c <= 0 ? 1 : c < tol.half ? 1 - (0.5 * c) / tol.half : c < tol.reset ? 0.5 * (1 - (c - tol.half) / (tol.reset - tol.half)) : 0);

/** A level, dt later with nothing taken. */
export const fade = (level: number, dt: number, tol: Tol) => (level <= 0 ? 0 : levelOn(clockOf(level, tol) + Math.max(0, dt), tol));

/** How long a level takes to fade to a lower one. */
export const untilLevel = (level: number, target: number, tol: Tol) => (level <= target ? 0 : clockOf(target, tol) - clockOf(level, tol));

/** The level right after each dose. A day's first dose adds that day's
 *  share; more the same day only bring it back up to where that left it. */
export function stepsOf(times: number[], tol: Tol): Step[] {
    const add = tol.build === 0 ? 1 : 1 / (tol.build ?? ASSUMED_BUILD);
    const out: Step[] = [];
    let level = 0;
    let last = 0;
    let day = -1;
    let peak = 0;
    for (const t of [...times].sort((a, b) => a - b)) {
        const faded = out.length ? fade(level, t - last, tol) : 0;
        if (dayNo(t) !== day) {
            level = Math.min(1, faded + add);
            day = dayNo(t);
            peak = level;
        } else level = Math.max(faded, peak);
        last = t;
        out.push({ t, level });
    }
    return out;
}

/** The level at a time: the last dose's, faded since. */
export function levelAt(steps: Step[], tol: Tol, t: number): number {
    let s: Step | null = null;
    for (const x of steps) {
        if (x.t > t) break;
        s = x;
    }
    return s ? fade(s.level, t - s.t, tol) : 0;
}

/** The level from one time to another as points to draw: evenly spaced,
 *  with each dose's jump and each bend of the fading line exactly where it is. */
export function seriesOf(steps: Step[], tol: Tol, from: number, to: number, n = 160): { t: number; v: number }[] {
    const ts = new Set<number>();
    for (let i = 0; i <= n; i++) ts.add(Math.round(from + ((to - from) * i) / n));
    for (const s of steps) {
        for (const t of [s.t - 1, s.t, s.t + untilLevel(s.level, 0.5, tol), s.t + untilLevel(s.level, 0, tol)]) if (t >= from && t <= to) ts.add(Math.round(t));
    }
    return [...ts].sort((a, b) => a - b).map(t => ({ t, v: levelAt(steps, tol, t) * 100 }));
}

/** Days of use in a row up to the day t falls on (0 when nothing that day). */
export function runOf(times: number[], t: number): number {
    const days = new Set(times.map(dayNo));
    let n = 0;
    for (let d = dayNo(t); days.has(d); d--) n++;
    return n;
}
