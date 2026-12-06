import { useEffect, useRef, useState } from 'react';
import { useScrub } from './scrub';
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

const dayOf = (t: number) => new Date(t).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' });
const clockOf = (t: number) => new Date(t).toLocaleTimeString(dateLocale(), { hour: '2-digit', minute: '2-digit', hour12: false });

export function HrtChart({
    past,
    ahead,
    labs,
    band,
    unit,
    decimals,
    now,
    from,
    to,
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
}) {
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

    const H = 200;
    const LEFT = 44;
    const RIGHT = 20;
    const TOP = 14;
    const BASE = H - 26;
    const plotW = W - LEFT - RIGHT;
    const all = [...past, ...ahead];
    const seen = labs.filter(l => l.t >= from && l.t <= to);
    const top = Math.max(band.high * 1.15, ...all.map(p => p.v), ...seen.map(p => p.v)) * 1.08;
    const x = (t: number) => LEFT + ((t - from) / Math.max(1, to - from)) * plotW;
    const y = (v: number) => BASE - (Math.min(v, top) / top) * (BASE - TOP);
    const path = (pts: LevelPoint[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
    // Three rounded lines across: nothing, the band's two ends when they fit.
    const grid = [0, band.low, band.high].filter(g => g <= top);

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

    return (
        <div ref={box} className="relative -mx-4 md:-mx-6 cursor-crosshair" style={{ touchAction: 'pan-y' }} {...scrub.handlers}>
            <svg width={W} height={H} className="block tabular-nums select-none" role="img" aria-label={tr('Estimated level over time; press and slide along it to read it')}>
                <rect x={LEFT} width={plotW} y={y(band.high)} height={Math.max(0, y(band.low) - y(band.high))} fill="var(--accent)" opacity={0.09} />
                {grid.map(g => (
                    <g key={g}>
                        <line x1={LEFT} x2={LEFT + plotW} y1={y(g)} y2={y(g)} className="tl-grid" />
                        <text x={LEFT - 6} y={y(g) + 4} className="tl-axis" textAnchor="end">
                            {Math.round(g)}
                        </text>
                    </g>
                ))}
                <text x={LEFT} y={H - 8} className="tl-axis" textAnchor="start">
                    {dayOf(from)}
                </text>
                {/* Not when "Now" stands where it would. */}
                {(now <= from || LEFT + plotW - x(now) > 90) && (
                    <text x={LEFT + plotW} y={H - 8} className="tl-axis" textAnchor="end">
                        {dayOf(to)}
                    </text>
                )}
                {now > from && now < to && (
                    <>
                        <line x1={x(now)} x2={x(now)} y1={TOP} y2={BASE} stroke="var(--text-muted)" strokeWidth={1} strokeDasharray="2 3" />
                        <text x={x(now)} y={H - 8} className="tl-axis" textAnchor="middle">
                            {tr('Now')}
                        </text>
                    </>
                )}
                {ahead.length > 1 && (
                    <path d={path(ahead)} fill="none" stroke="var(--accent)" strokeWidth={2} strokeDasharray="1 5" strokeLinecap="round" opacity={0.75} />
                )}
                {past.length > 1 && <path d={path(past)} fill="none" stroke="var(--accent)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="chart-appear" />}
                {seen.map(l => (
                    <circle key={`${l.t}:${l.v}`} cx={x(l.t)} cy={y(l.v)} r={4} fill="var(--bg)" stroke="var(--text)" strokeWidth={2} />
                ))}
                {hit && (
                    <g>
                        <line x1={hx} x2={hx} y1={TOP} y2={BASE} stroke="var(--text)" strokeWidth={1} opacity={0.5} />
                        <circle cx={hx} cy={y(hit.v)} r={5} fill="var(--accent)" stroke="var(--bg)" strokeWidth={2} />
                    </g>
                )}
            </svg>
            {hit && (
                <div className="chart-readout pointer-events-none absolute top-1" style={onRight ? { left: hx + 10 } : { right: W - hx + 10 }} aria-live="polite">
                    <p className="font-medium tabular-nums text-[var(--text)]">{`${fmt(hit.v)} ${unit}`}</p>
                    <p className="whitespace-nowrap text-[var(--text-muted)]">{`${dayOf(hit.t)}, ${clockOf(hit.t)}${hit.t > now ? ` · ${tr('if the plan is kept')}` : ''}`}</p>
                </div>
            )}
        </div>
    );
}
