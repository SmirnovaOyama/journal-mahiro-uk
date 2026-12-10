import { useMemo, type ReactNode } from 'react';
import type { IndexEntry } from '../lib/data';
import { useHrt, useJournal, useWeights, type Session } from '../lib/journal';
import { useDetails } from '../lib/useIndex';
import { useFeature } from '../lib/features';
import { useWeight } from '../lib/store';
import { dateLocale, phraseList, tr } from '../lib/i18n';
import { levelAt } from '../lib/tolerance';
import { useSpring } from '../lib/spring';
import type { Route } from '../lib/routes';
import { planStatus } from '../hrt/plan';
import { Link } from './Link';
import { SessionChart, type ChartDose } from './SessionChart';
import { StackedBars, type Bucket } from './StackedBars';
import { toleranceRows } from './ToleranceChart';
import { ZONES } from './TolerancePanel';
import { amountOf as hrtAmount, drugName } from './HrtLog';
import { ChevronRight } from './icons';

/* The journal's first tab: each of its other tabs as one outlined block,
   a few to a row, flat (no shadow, nothing floats in). What's going on now
   and its curve; sessions this month; the highest tolerance; the last 30
   days as columns; HRT's next dose and the latest weight. A block opens
   its tab. The numbers count to their value on the charts' spring. */

const DAY = 86_400_000;
const muted = 'text-[var(--text-muted)]';
const on = 'text-[var(--text)]';
const LB_PER_KG = 2.20462;
const TILE = 'flex min-w-0 flex-col rounded-[var(--radius-lg)] border border-[var(--border)] p-4';
const HERO = 'font-display font-light text-[2rem] leading-none tracking-[-0.03em] tabular-nums text-[var(--text)]';

const dayText = (t: number) =>
    new Date(t).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', ...(new Date(t).getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) });

/** A block that opens a tab: its name at the top with a chevron, then what's in it. */
function Tile({ to, label, aside, className = '', children }: { to: Route; label: string; aside?: ReactNode; className?: string; children: ReactNode }) {
    return (
        <Link to={to} className={`${TILE} group no-underline hover:bg-[var(--surface-hover)] ${className}`}>
            <span className="flex items-center gap-2">
                <span className="group-heading flex-1 truncate">{label}</span>
                {aside && <span className={`text-xs tabular-nums ${muted}`}>{aside}</span>}
                <ChevronRight size={14} className={`${muted} shrink-0 opacity-60 rtl:-scale-x-100`} />
            </span>
            <span className="mt-auto flex min-w-0 flex-col pt-5">{children}</span>
        </Link>
    );
}

/** A block with a chart in it, which takes taps of its own: only its top
 *  line opens the tab. */
function Block({ to, label, aside, children }: { to: Route; label: string; aside?: ReactNode; children: ReactNode }) {
    return (
        <div className={`${TILE} col-span-2`}>
            <Link to={to} className="group -mx-1.5 -mt-1 flex items-center gap-2 rounded-[var(--radius-sm)] px-1.5 py-1 no-underline hover:bg-[var(--surface-hover)]">
                <span className="group-heading flex-1 truncate">{label}</span>
                {aside && <span className={`text-xs tabular-nums ${muted}`}>{aside}</span>}
                <ChevronRight size={14} className={`${muted} shrink-0 opacity-60 rtl:-scale-x-100`} />
            </Link>
            {children}
        </div>
    );
}

export function JournalOverview({
    byId,
    now,
    sessions,
    live,
    liveDoses,
    buckets,
    names,
    since,
}: {
    byId: Map<string, IndexEntry>;
    now: number;
    /** Newest first. */
    sessions: Session[];
    live: Session | null;
    liveDoses: ChartDose[];
    buckets: Bucket[];
    names: (substance: string) => string;
    since: (t: number, now: number) => string;
}) {
    const { data } = useJournal();
    const hrtOn = useFeature('hrt');
    const { hrt } = useHrt();
    const { weights } = useWeights();
    const { unit } = useWeight();

    // This month's sessions.
    const monthStart = new Date(new Date(now).getFullYear(), new Date(now).getMonth(), 1).getTime();
    const month = sessions.filter(s => s.start >= monthStart && s.start <= now).length;
    const monthShown = Math.round(useSpring(month));

    // The highest tolerance now, as the Tolerance tab works it out.
    const doses = useMemo(() => data.ingestions.filter(i => i.time <= now && i.time >= now - 200 * DAY), [data.ingestions, now]);
    const ids = useMemo(() => [...new Set(doses.map(i => i.substance).filter(s => byId.has(s)))], [doses, byId]);
    const details = useDetails(ids);
    const top = useMemo(() => {
        const { rows } = toleranceRows(doses, details, now);
        return rows.map(r => ({ id: r.id, level: levelAt(r.steps, r.tol, now) })).sort((a, b) => b.level - a.level)[0];
    }, [doses, details, now]);
    const level = useSpring(top?.level ?? 0);
    const pct = Math.round(level * 100);

    // HRT: what is due first, or else the next dose day.
    const nowH = now / 3_600_000;
    const next = useMemo(() => {
        const items = hrt.plan.map(item => ({ item, st: planStatus(item, hrt.doses, nowH) }));
        const rank = (x: (typeof items)[number]) => (x.st.kind === 'due' ? 0 : x.st.kind === 'rest' ? x.st.nextH : Infinity);
        return items.sort((a, b) => rank(a) - rank(b))[0];
    }, [hrt.plan, hrt.doses, nowH]);
    const showHrt = hrtOn && !!next;

    // The latest weighing, in the unit Settings keeps.
    const latest = weights[weights.length - 1];
    const weightShown = useSpring(latest ? Math.round((unit === 'lb' ? latest.kg * LB_PER_KG : latest.kg) * 10) / 10 : 0);

    const last = live ?? sessions[0];
    const tolTile = top && (
        <Tile to={{ page: 'journal', view: 'tolerance' }} label={tr('Tolerance')}>
            <span className={HERO}>
                {pct}
                <span className="text-[1.25rem]">%</span>
            </span>
            <span className={`mt-1.5 truncate text-xs ${muted}`}>{names(top.id)}</span>
            {/* The scale in its four colours, filled up to the level. */}
            <span className="mt-3 flex h-1.5 gap-0.5" dir="ltr" aria-hidden="true">
                {ZONES.map((z, k) => {
                    const end = ZONES[k + 1]?.from ?? 100;
                    const fill = Math.max(0, Math.min(1, (level * 100 - z.from) / (end - z.from)));
                    return (
                        <span key={z.from} className="relative flex-1 overflow-hidden rounded-full bg-[var(--surface-muted)]">
                            <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${fill * 100}%`, background: z.color }} />
                        </span>
                    );
                })}
            </span>
        </Tile>
    );

    return (
        <div className="grid grid-cols-2 gap-3">
            {live ? (
                <Block to={{ page: 'journal', session: live.id }} label={tr('Current')} aside={since(live.start, now)}>
                    <span className={`mt-1 truncate text-sm font-medium ${on}`}>{phraseList([...new Set(live.ingestions.map(i => i.substance))].map(names))}</span>
                    <div className="mt-3">
                        <SessionChart doses={liveDoses} now={now} height={140} />
                    </div>
                </Block>
            ) : (
                last && (
                    <Tile to={{ page: 'journal', session: last.id }} label={tr('Last session')} className="col-span-2">
                        <span className={HERO}>{since(last.start, now)}</span>
                        <span className={`mt-1.5 truncate text-xs ${muted}`}>{phraseList([...new Set(last.ingestions.map(i => i.substance))].map(names))}</span>
                    </Tile>
                )
            )}

            <Tile to={{ page: 'journal', view: 'log' }} label={tr('This month')} className={!top ? 'col-span-2' : ''}>
                <span className={HERO}>{monthShown}</span>
                <span className={`mt-1.5 text-xs ${muted}`}>{tr('sessions')}</span>
            </Tile>
            {tolTile}

            <Block to={{ page: 'journal', view: 'stats' }} label={tr('Last 30 days')}>
                <div className="mt-2">
                    <StackedBars buckets={buckets} names={names} idle={'\u00a0'} />
                </div>
            </Block>

            {showHrt && (
                <Tile to={{ page: 'journal', view: 'hrt' }} label={tr('HRT')} className={latest ? '' : 'col-span-2'}>
                    <span className={`${HERO} !text-[1.5rem] truncate`}>
                        {next.st.kind === 'due' ? tr('Today') : next.st.kind === 'rest' ? dayText(next.st.nextH * 3_600_000) : tr('Done for today')}
                    </span>
                    <span className={`mt-1.5 truncate text-xs ${muted}`}>{`${drugName(next.item.ester)} ${hrtAmount(next.item)}`}</span>
                </Tile>
            )}
            {latest && (
                <Tile to={{ page: 'journal', view: 'weight' }} label={tr('Weight')} className={showHrt ? '' : 'col-span-2'}>
                    <span className={HERO}>
                        {weightShown.toFixed(1)}
                        <span className={`ms-1 text-sm ${muted}`}>{unit}</span>
                    </span>
                    <span className={`mt-1.5 text-xs ${muted}`}>{dayText(latest.time)}</span>
                </Tile>
            )}
        </div>
    );
}
