import { Roll } from './RollText';
import { useEffect, useId, useRef, useState } from 'react';
import { useScrub } from './scrub';
import { reducedMotion, springTo, useSpring } from '../lib/spring';
import { dateLocale, tr } from '../lib/i18n';

/* The hormone level over time, as the HRT Tracker draws it: the estimate as
   one line up to now, what the plan would make of the days ahead as a
   dashed one, the reference band shaded behind, and each blood test a dot
   where it was measured. Read by sliding along it. */

export interface LevelPoint {
    /** ms since 1970 */
    t: number;
    v: number;
}

/** A line's value at any time, straight between its points and level
 *  beyond its ends. */
function valueAt(pts: LevelPoint[], t: number): number {
    if (!pts.length) return 0;
    if (t <= pts[0].t) return pts[0].v;
    let lo = 0;
    let hi = pts.length - 1;
    if (t >= pts[hi].t) return pts[hi].v;
    while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (pts[mid].t <= t) lo = mid;
        else hi = mid;
    }
    const a = pts[lo];
    const b = pts[hi];
    return b.t === a.t ? b.v : a.v + ((b.v - a.v) * (t - a.t)) / (b.t - a.t);
}

const dayOf = (t: number) => new Date(t).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' });
const clockOf = (t: number) => new Date(t).toLocaleTimeString(dateLocale(), { hour: '2-digit', minute: '2-digit', hour12: false });

export function HrtChart({
    past: pastProp,
    ahead: aheadProp,
    labs,
    band,
    unit,
    decimals,
    now,
    from: fromProp,
    to: toProp,
    max,
    aheadNote,
    label,
    zones,
    glide,
    morph,
}: {
    past: LevelPoint[];
    ahead: LevelPoint[];
    labs: LevelPoint[];
    band: { low: number; high: number };
    unit: string;
    decimals: number;
    now: number;
    from: number;
    to: number;
    /** The top of the scale, where it is fixed (a percentage). */
    max?: number;
    /** What a reading ahead of now is said to depend on, and the chart's name,
     *  where they aren't the HRT plan's and level's. */
    aheadNote?: string;
    label?: string;
    /** Stretches of the scale in colours of their own, each from a value up
     *  to the next one's: the line takes the colour of the stretch it is in,
     *  and each is tinted behind it in the band's place. */
    zones?: { from: number; color: string }[];
    /** Slide to a new from/to rather than jump there. The lines given must
     *  already reach past both the old window and the new one. */
    glide?: boolean;
    /** Bend the lines drawn into new ones given over the same days, point
     *  for point, rather than redraw them. Give each line a stable identity
     *  while it doesn't change. */
    morph?: boolean;
}) {
    const gradId = useId();
    const box = useRef<HTMLDivElement>(null);
    const [W, setW] = useState(600);
    const scrub = useScrub();
    useEffect(() => {
        const el = box.current;
        if (!el) return;
        const ro = new ResizeObserver(([e]) => setW(Math.max(240, Math.round(e.contentRect.width))));
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    // A new stretch of time (30 d to 90 d and back) is reached by sliding the
    // window's ends there, so the curve already drawn squeezes or spreads
    // into place instead of being drawn again. Lines outside it are clipped.
    const [view, setView] = useState({ from: fromProp, to: toProp });
    const shown = useRef(view);
    shown.current = view;
    useEffect(() => {
        const a = shown.current;
        const from = fromProp;
        const to = toProp;
        if (a.from === from && a.to === to) return;
        if (!glide || reducedMotion()) {
            setView({ from, to });
            return;
        }
        // A critically damped spring: off quickly, then settling slowly
        // into place with no overshoot.
        return springTo(e => setView({ from: a.from + (from - a.from) * e, to: a.to + (to - a.to) * e }));
    }, [fromProp, toProp, glide]);
    const { from, to } = view;
    const clipId = useId();

    // New lines over the same days (another substance's) are reached by
    // bending the old ones into them, each point moving up or down to its
    // new value on the same spring, rather than drawn again.
    const [lines, setLines] = useState({ past: pastProp, ahead: aheadProp });
    const drawn = useRef(lines);
    drawn.current = lines;
    useEffect(() => {
        const a = drawn.current;
        if (a.past === pastProp && a.ahead === aheadProp) return;
        if (!morph || reducedMotion() || !a.past.length || !pastProp.length) {
            setLines({ past: pastProp, ahead: aheadProp });
            return;
        }
        // Each line is straight between its points, so on every point of
        // either the two can be blended exactly.
        const mix = (p: LevelPoint[], q: LevelPoint[]) => {
            const ts = [...new Set([...p.map(o => o.t), ...q.map(o => o.t)])].sort((m, n) => m - n);
            const pv = ts.map(t => valueAt(p, t));
            const qv = ts.map(t => valueAt(q, t));
            return (e: number) => ts.map((t, i) => ({ t, v: pv[i] + (qv[i] - pv[i]) * e }));
        };
        const past = mix(a.past, pastProp);
        const ahead = mix(a.ahead, aheadProp);
        return springTo(e => setLines(e === 1 ? { past: pastProp, ahead: aheadProp } : { past: past(e), ahead: ahead(e) }));
    }, [pastProp, aheadProp, morph]);
    const { past, ahead } = morph ? lines : { past: pastProp, ahead: aheadProp };

    const H = 250;
    const LEFT = 40;
    const RIGHT = 20;
    const TOP = 14;
    const BASE = H - 26;
    const plotW = W - LEFT - RIGHT;
    const all = [...past, ...ahead].filter(p => p.t >= from && p.t <= to);
    const seen = labs.filter(l => l.t >= from && l.t <= to);
    // The scale ends on a round number a little over the highest thing drawn
    // in the window it is going to, and springs there with the window.
    const goal = (a: number, b: number) => {
        let hi = band.high * 1.1;
        for (const p of past) if (p.t >= a && p.t <= b && p.v > hi) hi = p.v;
        for (const p of ahead) if (p.t >= a && p.t <= b && p.v > hi) hi = p.v;
        for (const p of labs) if (p.t >= a && p.t <= b && p.v > hi) hi = p.v;
        return hi;
    };
    const peak = max ?? goal(fromProp, toProp);
    const step = [10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000].find(s => peak / s <= 4.5) ?? 5000;
    const topGoal = Math.ceil(peak / step) * step;
    const topSpring = useSpring(topGoal);
    const top = glide ? topSpring : topGoal;
    const grid = Array.from({ length: Math.round(topGoal / step) + 1 }, (_, i) => i * step);
    const x = (t: number) => LEFT + ((t - from) / Math.max(1, to - from)) * plotW;
    const y = (v: number) => BASE - (Math.min(v, top) / top) * (BASE - TOP);
    const path = (pts: LevelPoint[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');

    // Days along the bottom, as many as fit without touching.
    const DAY = 86400_000;
    const days = (to - from) / DAY;
    const every = [1, 2, 3, 5, 7, 10, 14, 21, 30, 60, 90].find(n => days / n <= Math.max(2, Math.floor(plotW / 60))) ?? 120;
    // Counted out from the start of today both ways, so the dates stay put
    // while the window's ends slide.
    const first = new Date(now);
    first.setHours(0, 0, 0, 0);
    const back = Math.floor((first.getTime() - from) / (every * DAY));
    const ticks: number[] = [];
    for (let t = first.getTime() - back * every * DAY; t < to; t += every * DAY) if (Math.abs(x(t) - x(now)) > 30 && x(t) > LEFT + 18 && x(t) < LEFT + plotW - 18) ticks.push(t);

    // Doses taken every day swing up and down each day: over a long stretch
    // that is a scribble, so there each day is drawn as its span, trough to
    // peak, with a line through its average.
    let turns = 0;
    const pastIn = past.filter(p => p.t >= from - DAY && p.t <= to);
    const aheadIn = ahead.filter(p => p.t >= from && p.t <= to + DAY);
    const both = [...pastIn, ...aheadIn];
    for (let i = 2; i < both.length; i++) if ((both[i].v - both[i - 1].v) * (both[i - 1].v - both[i - 2].v) < 0) turns++;
    const dense = turns > 2 && plotW / (turns / 2) < 12;
    const spans = (pts: LevelPoint[]) => {
        const out: { t: number; lo: number; hi: number; mean: number }[] = [];
        const bucket = Math.max(DAY, ((to - from) / plotW) * 3);
        let i = 0;
        while (i < pts.length) {
            const start = pts[i].t;
            let lo = Infinity;
            let hi = -Infinity;
            let sum = 0;
            let n = 0;
            let last = start;
            while (i < pts.length && pts[i].t < start + bucket) {
                lo = Math.min(lo, pts[i].v);
                hi = Math.max(hi, pts[i].v);
                sum += pts[i].v;
                last = pts[i].t;
                n++;
                i++;
            }
            out.push({ t: (start + last) / 2, lo, hi, mean: sum / n });
        }
        return out;
    };
    const area = (sp: ReturnType<typeof spans>) =>
        sp.length < 2
            ? ''
            : `${sp.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.hi).toFixed(1)}`).join(' ')} ${[...sp]
                  .reverse()
                  .map(p => `L${x(p.t).toFixed(1)},${y(p.lo).toFixed(1)}`)
                  .join(' ')} Z`;
    const mean = (sp: ReturnType<typeof spans>) => sp.map(p => ({ t: p.t, v: p.mean }));
    const pastSpans = dense ? spans(pastIn) : [];
    const aheadSpans = dense ? spans(aheadIn) : [];
    const pastLine = dense ? mean(pastSpans) : pastIn;
    const aheadLine = dense ? mean(aheadSpans) : aheadIn;

    const cx = scrub.x === null ? null : Math.min(LEFT + plotW, Math.max(LEFT, scrub.x));
    let hit: LevelPoint | null = null;
    if (cx !== null && all.length) {
        let best = Infinity;
        for (const p of all) {
            const d = Math.abs(x(p.t) - cx);
            if (d < best) {
                best = d;
                hit = p;
            }
        }
    }
    const hx = hit ? x(hit.t) : 0;
    const onRight = hx < W / 2;
    const fmt = (v: number) => v.toFixed(decimals);
    const ink = zones ? `url(#${gradId})` : 'var(--accent)';
    const inkAt = (v: number) => (zones ? ([...zones].reverse().find(z => v >= z.from) ?? zones[0]).color : 'var(--accent)');

    return (
        <div ref={box} className="relative -mx-4 md:-mx-6 cursor-crosshair" style={{ touchAction: 'pan-y' }} {...scrub.handlers}>
            <svg width={W} height={H} className="block tabular-nums select-none" style={{ overflow: 'visible' }} role="img" aria-label={label ?? tr('Estimated level over time; press and slide along it to read it')}>
                {zones ? (
                    <>
                        <defs>
                            {/* Top of the scale down to zero, a hard edge at each stretch's start. */}
                            <linearGradient id={gradId} gradientUnits="userSpaceOnUse" x1={0} x2={0} y1={y(top)} y2={y(0)}>
                                {zones.flatMap((z, i) => {
                                    const lo = 1 - z.from / top;
                                    const hi = 1 - (zones[i + 1]?.from ?? top) / top;
                                    return [<stop key={`${i}b`} offset={lo} stopColor={z.color} />, <stop key={`${i}a`} offset={hi} stopColor={z.color} />];
                                }).reverse()}
                            </linearGradient>
                        </defs>
                        {zones.map((z, i) => {
                            const hi = zones[i + 1]?.from ?? top;
                            return <rect key={z.from} x={LEFT} width={plotW} y={y(hi)} height={Math.max(0, y(z.from) - y(hi))} fill={z.color} opacity={0.08} />;
                        })}
                    </>
                ) : (
                    <rect x={LEFT} width={plotW} y={y(band.high)} height={Math.max(0, y(band.low) - y(band.high))} fill="var(--accent)" opacity={0.07} />
                )}
                {grid.filter(g => g <= top * 1.001).map(g => (
                    <g key={g} className="tl-tick">
                        <line x1={LEFT} x2={LEFT + plotW} y1={y(g)} y2={y(g)} className="tl-grid" opacity={g === 0 ? 1 : 0.55} />
                        <text x={LEFT - 8} y={y(g) + 4} className="tl-axis" textAnchor="end">
                            {g}
                        </text>
                    </g>
                ))}
                {ticks.map(t => (
                    <text key={t} x={x(t)} y={H - 8} className="tl-axis tl-tick" textAnchor="middle">
                        {dayOf(t)}
                    </text>
                ))}
                {now > from && now < to && (
                    <>
                        <line x1={x(now)} x2={x(now)} y1={TOP} y2={BASE} stroke="var(--text-muted)" strokeWidth={1} strokeDasharray="2 3" opacity={0.7} />
                        <text x={x(now)} y={H - 8} className="tl-axis" textAnchor="middle" fill="var(--text)">
                            {tr('Now')}
                        </text>
                    </>
                )}
                <clipPath id={clipId}>
                    <rect x={LEFT} y={0} width={plotW} height={H} />
                </clipPath>
                <g clipPath={`url(#${clipId})`}>
                {dense && <path d={area(pastSpans)} fill={ink} opacity={0.2} />}
                {dense && <path d={area(aheadSpans)} fill={ink} opacity={0.1} />}
                {aheadLine.length > 1 && (
                    <path d={path(aheadLine)} fill="none" stroke={ink} strokeWidth={1.75} strokeDasharray="4 4" strokeLinecap="round" strokeLinejoin="round" opacity={0.7} />
                )}
                {pastLine.length > 1 && (
                    <path d={path(pastLine)} fill="none" stroke={ink} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className="chart-appear" />
                )}
                </g>
                {now > from && now < to && pastLine.length > 0 && <circle cx={x(now)} cy={y(past[past.length - 1].v)} r={3.5} fill={inkAt(past[past.length - 1].v)} />}
                {seen.map(l => (
                    <rect key={`${l.t}:${l.v}`} x={-4} y={-4} width={8} height={8} transform={`translate(${x(l.t)} ${y(l.v)}) rotate(45)`} fill="var(--bg)" stroke="var(--accent)" strokeWidth={1.75} />
                ))}
                {hit && (
                    <g>
                        <line x1={hx} x2={hx} y1={TOP} y2={BASE} stroke="var(--text)" strokeWidth={1} opacity={0.5} />
                        <circle cx={hx} cy={y(hit.v)} r={5} fill={inkAt(hit.v)} stroke="var(--bg)" strokeWidth={2} />
                    </g>
                )}
            </svg>
            {hit && (
                <div className="chart-readout pointer-events-none absolute top-1" style={onRight ? { left: hx + 10 } : { right: W - hx + 10 }} aria-live="polite">
                    <p className="font-medium tabular-nums text-[var(--text)]"><Roll text={`${fmt(hit.v)} ${unit}`} />
                    </p>
                    <p className="whitespace-nowrap text-[var(--text-muted)]">{`${dayOf(hit.t)}, ${clockOf(hit.t)}${hit.t > now ? `, ${aheadNote ?? tr('if the plan is kept')}` : ''}`}</p>
                </div>
            )}
        </div>
    );
}
