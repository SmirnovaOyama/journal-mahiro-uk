import { useMemo, type ReactNode } from 'react';
import { fmtDose, unitText, type IndexEntry } from '../lib/data';
import { colorOf, useHrt, useJournal, useWeights, type Session } from '../lib/journal';
import { useDetails } from '../lib/useIndex';
import { useFeature } from '../lib/features';
import { useWeight } from '../lib/store';
import { dateLocale, tr } from '../lib/i18n';
import { useSpring } from '../lib/spring';
import type { Route } from '../lib/routes';
import { planStatus } from '../hrt/plan';
import { Link } from './Link';
import { rowBleed } from './SettingsListItem';
import { SessionChart, type ChartDose } from './SessionChart';
import { StackedBars, type Bucket } from './StackedBars';
import { ToleranceChart } from './ToleranceChart';
import { amountOf as hrtAmount, drugName } from './HrtLog';
import { ChevronRight } from './icons';

/* The journal's first tab, after PsychonautWiki Journal's: the session
   going on and its curve; the last 30 days as one column a day; tolerance
   from every dose up to today, one row a substance; what was taken in
   those 30 days and when last; the latest sessions; and HRT and weight as
   one row each. Built of the site's own parts (group headings, divided
   rows, the Stats columns, the session tolerance chart), so it reads as
   the tabs it leads to. Each section's heading opens the tab it sums up. */

const DAY = 86_400_000;
const muted = 'text-[var(--text-muted)]';
const on = 'text-[var(--text)]';
const LB_PER_KG = 2.20462;

const dayText = (t: number) =>
    new Date(t).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', ...(new Date(t).getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) });

/** A section's heading, with "All" on the right to open its tab. */
function Heading({ label, to }: { label: string; to?: Route }) {
    return (
        <div className="mb-1 flex min-h-8 items-center justify-between gap-3">
            <h2 className="group-heading">{label}</h2>
            {to && (
                <Link to={to} className={`-me-2 inline-flex h-8 items-center gap-0.5 rounded-full px-2 text-xs font-medium no-underline ${muted} hover:bg-[var(--surface-hover)] hover:text-[var(--text)]`}>
                    {tr('All')}
                    <ChevronRight size={13} className="rtl:-scale-x-100" />
                </Link>
            )}
        </div>
    );
}

/** One divided row that opens somewhere: a name, a line under it, a value at the end. */
function Row({ to, title, sub, value }: { to: Route; title: ReactNode; sub?: ReactNode; value?: ReactNode }) {
    return (
        <Link to={to} className={`w-full min-h-14 flex items-center gap-3 py-2.5 no-underline ${rowBleed}`}>
            <span className="flex-1 min-w-0">
                <span className={`block truncate text-sm font-medium ${on}`}>{title}</span>
                {sub && <span className={`mt-0.5 block truncate text-xs ${muted}`}>{sub}</span>}
            </span>
            {value != null && <span className={`shrink-0 text-sm tabular-nums ${on}`}>{value}</span>}
            <ChevronRight size={16} className={`${muted} shrink-0 opacity-70 rtl:-scale-x-100`} />
        </Link>
    );
}

export function JournalOverview({
    byId,
    now,
    sessions,
    live,
    liveRow,
    liveDoses,
    recent,
    buckets,
    names,
    ago,
}: {
    byId: Map<string, IndexEntry>;
    now: number;
    /** Newest first. */
    sessions: Session[];
    live: Session | null;
    /** The live session's row, as the Log tab draws it. */
    liveRow: ReactNode;
    liveDoses: ChartDose[];
    /** The latest past sessions' rows, as the Log tab draws them. */
    recent: ReactNode;
    buckets: Bucket[];
    names: (substance: string) => string;
    /** "3 days ago". */
    ago: (t: number, now: number) => string;
}) {
    const { data } = useJournal();
    const hrtOn = useFeature('hrt');
    const { hrt } = useHrt();
    const { weights } = useWeights();
    const { unit } = useWeight();
    const color = (x: string) => colorOf(data, x);

    // The last 30 days: how many sessions, and each substance in them.
    const from = now - 30 * DAY;
    const month = sessions.filter(s => s.start >= from && s.start <= now);
    const count = Math.round(useSpring(month.length));
    const rows = useMemo(() => {
        const m = new Map<string, { n: number; sum: number; unit: string; mixed: boolean; last: number }>();
        for (const i of data.ingestions) {
            if (i.time < from || i.time > now) continue;
            const r = m.get(i.substance) ?? { n: 0, sum: 0, unit: '', mixed: false, last: 0 };
            r.n++;
            if (i.dose != null) {
                if (r.sum && r.unit !== i.unit) r.mixed = true;
                r.sum += i.dose;
                r.unit = i.unit;
            }
            r.last = Math.max(r.last, i.time);
            m.set(i.substance, r);
        }
        return [...m.entries()].sort((a, b) => b[1].last - a[1].last);
    }, [data.ingestions, from, now]);

    // Tolerance: every dose far enough back for the slowest to have faded.
    const doses = useMemo(() => data.ingestions.filter(i => i.time <= now && i.time >= now - (30 + 80) * DAY), [data.ingestions, now]);
    const ids = useMemo(() => [...new Set(doses.map(i => i.substance).filter(s => byId.has(s)))], [doses, byId]);
    const details = useDetails(ids);

    // HRT: what is due first, or else the next dose day.
    const nowH = now / 3_600_000;
    const next = useMemo(() => {
        const items = hrt.plan.map(item => ({ item, st: planStatus(item, hrt.doses, nowH) }));
        const rank = (x: (typeof items)[number]) => (x.st.kind === 'due' ? 0 : x.st.kind === 'rest' ? x.st.nextH : Infinity);
        return items.sort((a, b) => rank(a) - rank(b))[0];
    }, [hrt.plan, hrt.doses, nowH]);
    const latest = weights[weights.length - 1];
    const shown = (kg: number) => (Math.round((unit === 'lb' ? kg * LB_PER_KG : kg) * 10) / 10).toFixed(1);

    return (
        <div>
            {live && (
                <section className="mb-9">
                    <Heading label={tr('Current')} />
                    <div className="settings-section">{liveRow}</div>
                    <div className="mt-3">
                        <SessionChart doses={liveDoses} now={now} />
                    </div>
                </section>
            )}

            <section className="mb-9">
                <Heading label={tr('Last 30 days')} to={{ page: 'journal', view: 'stats' }} />
                <p className="flex items-baseline gap-2">
                    <span className="font-display font-light text-[2.5rem] leading-none tracking-[-0.03em] tabular-nums text-[var(--text)]">{count}</span>
                    <span className={`text-sm ${muted}`}>{month.length === 1 ? tr('session') : tr('sessions')}</span>
                </p>
                <div className="mt-4">
                    <StackedBars buckets={buckets} names={names} idle={'\u00a0'} />
                </div>
            </section>

            {ids.length > 0 && (
                <section className="mb-9">
                    <Heading label={tr('Tolerance')} to={{ page: 'journal', view: 'tolerance' }} />
                    <div className="mt-2">
                        <ToleranceChart doses={doses} details={details} here={now} now={now} days={30} colors={color} names={names} atNow />
                    </div>
                </section>
            )}

            {rows.length > 0 && (
                <section className="mb-9">
                    <Heading label={tr('Substances')} to={{ page: 'journal', view: 'stats' }} />
                    <div className="settings-section">
                        {rows.slice(0, 5).map(([k, r]) => (
                            <Row
                                key={k}
                                to={{ page: 'journal', substance: k }}
                                title={names(k)}
                                sub={tr('{0}, last {1}', { 0: r.n === 1 ? tr('1 dose') : tr('{0} doses', { 0: r.n }), 1: ago(r.last, now) })}
                                value={r.sum && !r.mixed ? `${fmtDose(r.sum)} ${unitText(r.unit)}` : undefined}
                            />
                        ))}
                    </div>
                </section>
            )}

            <section className="mb-9">
                <Heading label={tr('Sessions')} to={{ page: 'journal', view: 'log' }} />
                <div className="settings-section">{recent}</div>
            </section>

            {((hrtOn && next) || latest) && (
                <section>
                    <div className="settings-section">
                        {hrtOn && next && (
                            <Row
                                to={{ page: 'journal', view: 'hrt' }}
                                title={tr('HRT')}
                                sub={`${drugName(next.item.ester)} ${hrtAmount(next.item)}`}
                                value={next.st.kind === 'due' ? tr('Due today') : next.st.kind === 'rest' ? dayText(next.st.nextH * 3_600_000) : tr('Done for today')}
                            />
                        )}
                        {latest && <Row to={{ page: 'journal', view: 'weight' }} title={tr('Weight')} sub={dayText(latest.time)} value={`${shown(latest.kg)} ${unit}`} />}
                    </div>
                </section>
            )}
        </div>
    );
}
