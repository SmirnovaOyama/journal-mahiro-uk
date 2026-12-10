import { useMemo, type ReactNode } from 'react';
import type { IndexEntry } from '../lib/data';
import { colorOf, useHrt, useJournal, useWeights } from '../lib/journal';
import { useDetails } from '../lib/useIndex';
import { useFeature } from '../lib/features';
import { useWeight } from '../lib/store';
import { dateLocale, tr } from '../lib/i18n';
import type { Route } from '../lib/routes';
import { planStatus } from '../hrt/plan';
import { Link } from './Link';
import { rowBleed } from './SettingsListItem';
import { ToleranceChart } from './ToleranceChart';
import { amountOf as hrtAmount, drugName } from './HrtLog';
import { ChevronRight } from './icons';

/* The journal's first tab, after PsychonautWiki Journal's: the session
   going on (only here, not under Log), the numbers that were the Stats tab,
   tolerance from every dose up to today with one row a substance, and HRT
   and weight as one row each. Each thing is in one place only: the session
   list is Log's, a substance's detail the Tolerance tab's. */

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
    current,
    stats,
    names,
}: {
    byId: Map<string, IndexEntry>;
    now: number;
    /** The session going on, with its curve and what goes with it. */
    current: ReactNode;
    /** Sessions over a span, the most used and each substance. */
    stats: ReactNode;
    names: (substance: string) => string;
}) {
    const { data } = useJournal();
    const hrtOn = useFeature('hrt');
    const { hrt } = useHrt();
    const { weights } = useWeights();
    const { unit } = useWeight();
    const color = (x: string) => colorOf(data, x);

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
            {current}

            {((hrtOn && next) || latest) && (
                <section className="mb-9">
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

            {ids.length > 0 && (
                <section className="mb-9">
                    <Heading label={tr('Tolerance')} to={{ page: 'journal', view: 'tolerance' }} />
                    <div className="mt-2">
                        <ToleranceChart doses={doses} details={details} here={now} now={now} days={30} colors={color} names={names} atNow />
                    </div>
                </section>
            )}

            {stats}
        </div>
    );
}
