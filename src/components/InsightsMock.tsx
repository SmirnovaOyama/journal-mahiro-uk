/* MOCK ONLY, not for commit: three looks for usage trends and intervals. */
import { useMemo } from 'react';
import { colorOf, useJournal, type Ingestion } from '../lib/journal';
import { nameOf as shownName, type IndexEntry, fmtDose } from '../lib/data';

const DAY = 86_400_000;
const WEEKS = 12;
const muted = 'text-[var(--text-muted)]';
const on = 'text-[var(--text)]';

export const mockLook = () => (typeof localStorage !== 'undefined' ? localStorage.getItem('mock.insights') : null);

interface Use {
    t: number;
    sum: number | null;
    unit: string;
}

/** Doses of one substance less than 12 h apart count as one use. */
function usesOf(list: Ingestion[], id: string): Use[] {
    const ds = list.filter(i => i.substance === id).sort((a, b) => a.time - b.time);
    const out: (Use & { last: number })[] = [];
    for (const i of ds) {
        const cur = out[out.length - 1];
        if (cur && i.time - cur.last < 12 * 3600_000) {
            cur.last = i.time;
            if (i.dose != null) cur.sum = (cur.sum ?? 0) + i.dose;
        } else out.push({ t: i.time, last: i.time, sum: i.dose, unit: i.unit });
    }
    return out;
}

function trendOf(list: Ingestion[], id: string, now: number) {
    const uses = usesOf(list, id);
    const from = now - WEEKS * 7 * DAY;
    const inSpan = uses.filter(u => u.t >= from);
    const gaps = inSpan.map(u => {
        const k = uses.indexOf(u);
        return k > 0 ? { t: u.t, d: (u.t - uses[k - 1].t) / DAY } : null;
    }).filter(Boolean) as { t: number; d: number }[];
    const split = now - 28 * DAY;
    const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
    const recent = avg(gaps.filter(g => g.t >= split).map(g => g.d));
    const before = avg(gaps.filter(g => g.t < split).map(g => g.d));
    const weeks = Array.from({ length: WEEKS }, (_, k) => {
        const s = from + k * 7 * DAY;
        const e = s + 7 * DAY;
        const us = inSpan.filter(u => u.t >= s && u.t < e);
        return { start: s, n: us.length, sum: us.reduce((a, u) => a + (u.sum ?? 0), 0) };
    });
    const unit = inSpan.find(u => u.sum != null)?.unit ?? '';
    const change = recent == null || before == null ? 'same' : recent < before * 0.75 ? 'shorter' : recent > before * 1.33 ? 'longer' : 'same';
    return { uses: inSpan, gaps, recent, before, weeks, unit, from, change } as const;
}

const days = (d: number | null) => (d == null ? '–' : d < 1.5 ? `${d < 1 ? '不到 1' : '1'} 天` : `${Math.round(d * 10) / 10} 天`);
const md = (t: number) => {
    const d = new Date(t);
    return `${d.getMonth() + 1}月${d.getDate()}日`;
};
const CHANGE = { shorter: '间隔变短', longer: '间隔变长', same: '间隔持平' } as const;
const CHANGE_TONE = { shorter: 'text-[oklch(58%_0.15_25)]', longer: muted, same: muted } as const;

function useRows(byId: Map<string, IndexEntry>, now: number) {
    const { data } = useJournal();
    return useMemo(() => {
        const ids = [...new Set(data.ingestions.filter(i => i.time >= now - WEEKS * 7 * DAY).map(i => i.substance))];
        return ids
            .map(id => {
                const e = byId.get(id);
                const name = (e && shownName(e)) || data.ingestions.find(i => i.substance === id)?.name || id;
                return { id, name, color: colorOf(data, id), ...trendOf(data.ingestions, id, now) };
            })
            .sort((a, b) => b.uses.length - a.uses.length);
    }, [data, byId, now]);
}

/* ── B: one row a substance on Overview ─────────────────────────────── */

export function TrendRows({ byId, now }: { byId: Map<string, IndexEntry>; now: number }) {
    const rows = useRows(byId, now);
    return (
        <section className="mt-9">
            <h2 className="group-heading mb-1">用量趋势</h2>
            <div className="settings-section">
                {rows.map(r => {
                    const peak = Math.max(1, ...r.weeks.map(w => w.sum || w.n));
                    return (
                        <div key={r.id} className="flex min-h-16 items-center gap-3 py-3">
                            <span className="min-w-0 flex-1">
                                <span className={`block truncate text-sm font-medium ${on}`}>{r.name}</span>
                                <span className={`mt-0.5 block text-xs tabular-nums ${muted}`}>近 4 周每 {days(r.recent).replace(' 天', '')} 天一次</span>
                            </span>
                            <span className="flex h-8 w-[72px] shrink-0 items-end gap-[2px]" aria-hidden="true">
                                {r.weeks.map((w, k) => (
                                    <span
                                        key={k}
                                        className="min-w-0 flex-1 rounded-[2px]"
                                        style={{
                                            height: `${Math.max(8, ((w.sum || w.n) / peak) * 100)}%`,
                                            background: w.n ? `color-mix(in oklch, ${r.color} ${k >= WEEKS - 4 ? 100 : 45}%, transparent)` : 'var(--chart-grid)',
                                        }}
                                    />
                                ))}
                            </span>
                            <span className="w-[4.5rem] shrink-0 text-right">
                                <span className={`block text-xs font-medium ${CHANGE_TONE[r.change]}`}>{CHANGE[r.change]}</span>
                                <span className={`mt-0.5 block text-xs tabular-nums ${muted}`}>此前 {days(r.before)}</span>
                            </span>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}

/* ── C: a strip of uses a substance on Overview ─────────────────────── */

export function UseStrips({ byId, now }: { byId: Map<string, IndexEntry>; now: number }) {
    const rows = useRows(byId, now);
    const from = now - WEEKS * 7 * DAY;
    const x = (t: number) => ((t - from) / (now - from)) * 100;
    const months = Array.from({ length: 4 }, (_, k) => {
        const d = new Date(now);
        return new Date(d.getFullYear(), d.getMonth() - k, 1).getTime();
    }).filter(t => t > from);
    return (
        <section className="mt-9">
            <div className="mb-3 flex items-baseline justify-between">
                <h2 className="group-heading">使用间隔</h2>
                <span className={`text-xs ${muted}`}>近 12 周</span>
            </div>
            <div className="grid grid-cols-[minmax(0,5rem)_minmax(0,1fr)_3.5rem] items-center gap-x-3 gap-y-4">
                {rows.map(r => {
                    const peak = Math.max(1, ...r.uses.map(u => u.sum ?? 0));
                    return (
                        <div key={r.id} className="contents">
                            <span className={`truncate text-sm ${on}`}>{r.name}</span>
                            <span className="relative h-7" aria-hidden="true">
                                <span className="absolute inset-x-0 bottom-0 h-px bg-[var(--chart-grid)]" />
                                {r.uses.map(u => (
                                    <span
                                        key={u.t}
                                        className="absolute bottom-0 w-[2px] -translate-x-1/2"
                                        style={{ left: `${x(u.t)}%`, height: `${u.sum ? 45 + 55 * (u.sum / peak) : 60}%`, background: r.color }}
                                    />
                                ))}
                            </span>
                            <span className="text-right">
                                <span className={`block font-display text-[1.25rem] font-light leading-none tabular-nums ${r.change === 'shorter' ? CHANGE_TONE.shorter : on}`}>
                                    {r.recent == null ? '–' : r.recent < 1 ? '<1' : Math.round(r.recent * 10) / 10}
                                    <span className="ml-0.5 text-xs">天</span>
                                </span>
                                <span className={`mt-1 block text-[11px] ${muted}`}>{CHANGE[r.change].replace('间隔', '')}</span>
                            </span>
                        </div>
                    );
                })}
                <span />
                <span className={`relative h-4 text-[11px] ${muted}`}>
                    {months.map(t => (
                        <span key={t} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${x(t)}%` }}>
                            {new Date(t).getMonth() + 1}月
                        </span>
                    ))}
                </span>
                <span />
            </div>
        </section>
    );
}

/* ── A: on one substance's page ─────────────────────────────────────── */

export function SubstanceTrend({ id, byId, now }: { id: string; byId: Map<string, IndexEntry>; now: number }) {
    const rows = useRows(byId, now);
    const r = rows.find(x => x.id === id);
    if (!r) return null;
    const peak = Math.max(1, ...r.weeks.map(w => w.sum));
    const lastWeek = r.weeks[r.weeks.length - 1];
    const W = 340;
    const H = 132;
    const top = Math.max(7, Math.ceil(Math.max(...r.gaps.map(g => g.d)) / 7) * 7);
    const gx = (t: number) => 8 + ((t - r.from) / (now - r.from)) * (W - 16);
    const gy = (d: number) => 20 + (1 - d / top) * (H - 40);
    const path = r.gaps.map((g, k) => `${k ? 'L' : 'M'}${gx(g.t).toFixed(1)},${gy(g.d).toFixed(1)}`).join(' ');
    const figures = [
        [days(r.recent), '近 4 周间隔'],
        [days(r.before), '此前间隔'],
        [r.unit ? `${fmtDose(r.weeks.slice(-4).reduce((a, w) => a + w.sum, 0) / 4)} ${r.unit}` : String(lastWeek.n), '近 4 周周均'],
    ];
    return (
        <>
            <section className="mb-9">
                <div className="mb-3 flex items-baseline justify-between">
                    <h2 className="group-heading">间隔</h2>
                    <span className={`text-xs font-medium ${CHANGE_TONE[r.change]}`}>{CHANGE[r.change]}</span>
                </div>
                <div className="mb-5 grid grid-cols-3 gap-3">
                    {figures.map(([v, l]) => (
                        <div key={l}>
                            <div className="whitespace-nowrap font-display text-[1.5rem] font-light leading-tight tracking-[-0.02em] tabular-nums text-[var(--text)]">{v}</div>
                            <div className={`mt-0.5 text-xs ${muted}`}>{l}</div>
                        </div>
                    ))}
                </div>
                <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" aria-hidden="true">
                    {Array.from({ length: top / 7 + 1 }, (_, k) => k * 7).map(d => (
                        <g key={d}>
                            <line x1={8} x2={W - 8} y1={gy(d)} y2={gy(d)} stroke="var(--chart-grid)" strokeWidth={1} />
                            <text x={W - 8} y={gy(d) - 4} textAnchor="end" fontSize={10} fill="var(--text-muted)">{d ? `${d} 天` : ''}</text>
                        </g>
                    ))}
                    <rect x={gx(now - 28 * DAY)} y={6} width={gx(now) - gx(now - 28 * DAY)} height={H - 22} fill={`color-mix(in oklch, ${r.color} 8%, transparent)`} />
                    <path d={path} fill="none" stroke={r.color} strokeWidth={1.5} strokeLinejoin="round" />
                    {r.gaps.map(g => (
                        <circle key={g.t} cx={gx(g.t)} cy={gy(g.d)} r={3.2} fill={r.color} />
                    ))}
                    <text x={8} y={H - 2} fontSize={10} fill="var(--text-muted)">{md(r.from)}</text>
                    <text x={gx(now - 28 * DAY) + 4} y={H - 2} fontSize={10} fill="var(--text-muted)">近 4 周</text>
                    <text x={W - 8} y={H - 2} textAnchor="end" fontSize={10} fill="var(--text-muted)">今天</text>
                </svg>
            </section>
            <section className="mb-9">
                <div className="mb-3 flex items-baseline justify-between">
                    <h2 className="group-heading">每周用量</h2>
                    <span className={`text-xs ${muted}`}>近 12 周</span>
                </div>
                <div className="flex h-28 items-end gap-[3px]">
                    {r.weeks.map((w, k) => (
                        <span key={k} className="relative flex h-full min-w-0 flex-1 flex-col justify-end">
                            {k === r.weeks.length - 1 && w.sum > 0 && (
                                <span className={`mb-1 text-center text-[10px] tabular-nums ${on}`}>{fmtDose(w.sum)}</span>
                            )}
                            <span
                                className="rounded-[3px]"
                                style={{ height: `${w.sum ? Math.max(4, (w.sum / peak) * 82) : 2}%`, background: w.sum ? `color-mix(in oklch, ${r.color} ${k >= WEEKS - 4 ? 100 : 50}%, transparent)` : 'var(--chart-grid)' }}
                            />
                        </span>
                    ))}
                </div>
                <div className={`mt-1.5 flex justify-between text-[11px] ${muted}`}>
                    <span>{md(r.weeks[0].start)}</span>
                    <span>{r.unit}</span>
                    <span>本周</span>
                </div>
            </section>
        </>
    );
}
