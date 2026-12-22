import { stackStage, type CurveDose } from './curve';

/* A session as A Borrowed Spring has it, a small year: the wind rising, the
   blossom opening, the cicadas singing, the leaves coming down. Each stage of
   a curve is one of them, drawn under it in lines of its own: the wind in
   waves across, the blossom in lines rising, the cicadas' song standing
   straight up, the leaves falling. The same drawing as the Android app's
   (ui/Charts.kt there). */

export type Season = 'wind' | 'blossom' | 'cicadas' | 'leaves';

const SEASON_OF: Partial<Record<ReturnType<typeof stackStage>, Season>> = {
    starting: 'wind',
    'coming up': 'blossom',
    peak: 'cicadas',
    'wearing off': 'leaves',
};

const MIN = 60_000;

/** Which season a stack's curve is in, from its first dose to its end:
 *  [from, to, season], in order, with nothing where no dose is at work. */
export function seasonsAlong(ds: CurveDose[]): [number, number, Season][] {
    // The stage only changes where some dose passes from one to its next.
    const turns = [
        ...new Set(
            ds.flatMap(d => (d.course ? [0, d.course.firstEffects, d.course.peakStart, d.course.peakEnd, d.course.over].map(m => d.time + m * MIN) : [])),
        ),
    ].sort((a, b) => a - b);
    const out: [number, number, Season][] = [];
    for (let k = 1; k < turns.length; k++) {
        const [from, to] = [turns[k - 1], turns[k]];
        const season = SEASON_OF[stackStage(ds, (from + to) / 2)];
        if (!season) continue;
        const last = out[out.length - 1];
        if (last && last[1] === from && last[2] === season) last[1] = to;
        else out.push([from, to, season]);
    }
    return out;
}

/** How far apart the waves and the lines are, px. */
const GAP = 6;
/** Along the axis: as far apart across as the slanting lines, so no season reads heavier than another. */
const STEP = GAP * Math.SQRT2;

const n = (v: number) => Math.round(v * 100) / 100;

/** A season's lines over a strip from `a` to `b`, `top` to `base`, as one
 *  path. On one grid for every curve, so the lines of two line up. They run
 *  a little past the strip: it is for the caller to cut them to it. */
export function seasonLines(season: Season, a: number, b: number, top: number, base: number): string {
    const tall = base - top;
    const out: string[] = [];
    if (season === 'wind') {
        for (let y = top + GAP / 2; y < base; y += GAP * 1.2) {
            for (let x = a; x <= b + 2; x += 2) out.push(`${x === a ? 'M' : 'L'}${n(x)} ${n(y + 1.4 * Math.sin((x / 18) * 2 * Math.PI))}`);
        }
    } else if (season === 'cicadas') {
        for (let x = Math.ceil(a / STEP) * STEP; x <= b; x += STEP) out.push(`M${n(x)} ${n(top)}V${n(base)}`);
    } else {
        const [from, to] = season === 'blossom' ? [base, top] : [top, base];
        for (let x = Math.floor((a - tall) / STEP) * STEP; x <= b; x += STEP) out.push(`M${n(x)} ${n(from)}L${n(x + tall)} ${n(to)}`);
    }
    return out.join('');
}
