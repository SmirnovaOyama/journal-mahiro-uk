import { useMemo, type ReactNode } from 'react';
import { useHrt, useWeights } from '../lib/journal';
import { useFeature } from '../lib/features';
import { useWeight } from '../lib/store';
import { dateLocale, tr } from '../lib/i18n';
import type { Route } from '../lib/routes';
import { planStatus } from '../hrt/plan';
import { Link } from './Link';
import { rowBleed } from './SettingsListItem';
import { amountOf as hrtAmount, drugName } from './HrtLog';
import { ChevronRight } from './icons';
import { Odometer } from './Odometer';
import { RollText } from './RollText';
import { WeightChart, type RangeId } from './WeightLog';

/* The journal's first tab, after PsychonautWiki Journal's: the session
   going on (only here, not under Log), HRT as one row, then the numbers that
   were the Stats tab: sessions over time and a card a substance, and last
   the weight on a chart over the same range (OverviewWeight). Each
   thing is in one place only: the session list is Log's, a substance's
   tolerance in detail the Tolerance tab's. */

const muted = 'text-[var(--text-muted)]';
const on = 'text-[var(--text)]';
const LB_PER_KG = 2.20462;

const dayText = (t: number) =>
    new Date(t).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', ...(new Date(t).getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) });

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
    now,
    current,
    stats,
}: {
    now: number;
    /** The session going on, with its curve and what goes with it. */
    current: ReactNode;
    /** Sessions over a span, the most used and each substance. */
    stats: ReactNode;
}) {
    const hrtOn = useFeature('hrt');
    const { hrt } = useHrt();

    // HRT: what is due first, or else the next dose day.
    const nowH = now / 3_600_000;
    const next = useMemo(() => {
        const items = hrt.plan.map(item => ({ item, st: planStatus(item, hrt.doses, nowH) }));
        const rank = (x: (typeof items)[number]) => (x.st.kind === 'due' ? 0 : x.st.kind === 'rest' ? x.st.nextH : Infinity);
        return items.sort((a, b) => rank(a) - rank(b))[0];
    }, [hrt.plan, hrt.doses, nowH]);

    return (
        <div>
            {current}

            {hrtOn && next && (
                <section className="mb-9">
                    <div className="settings-section">
                        <Row
                            to={{ page: 'journal', view: 'hrt' }}
                            title={tr('HRT')}
                            sub={`${drugName(next.item.ester)} ${hrtAmount(next.item)}`}
                            value={<RollText dir={1} text={next.st.kind === 'due' ? tr('Due today') : next.st.kind === 'rest' ? dayText(next.st.nextH * 3_600_000) : tr('Done for today')} />}
                        />
                    </div>
                </section>
            )}

            {stats}
        </div>
    );
}

/** Overview's last section: the latest weight as a big number, opening the
    Weight tab, over its chart for the page's range. */
export function OverviewWeight({ range }: { range: RangeId }) {
    const { weights } = useWeights();
    const { unit } = useWeight();
    const latest = weights[weights.length - 1];
    if (!latest) return null;
    const shown = (Math.round((unit === 'lb' ? latest.kg * LB_PER_KG : latest.kg) * 10) / 10).toFixed(1);
    return (
        <section className="mt-9">
            <h2 className="group-heading mb-1">{tr('Weight')}</h2>
            <Link to={{ page: 'journal', view: 'weight' }} className="flex items-baseline gap-2 no-underline">
                <span className="inline-flex items-baseline gap-[0.25em] text-[var(--text)]">
                    <span className="font-display font-light text-[2.5rem] leading-none tracking-[-0.03em] tabular-nums">
                        <Odometer value={Number(shown)} decimals={1} places={shown.length - 1} bounce />
                    </span>
                    <RollText dir={unit === 'lb' ? 1 : -1} className="text-sm" text={unit} />
                </span>
                <RollText dir={1} className={`flex-1 min-w-0 truncate text-sm ${muted}`} text={dayText(latest.time)} />
                <ChevronRight size={16} className={`${muted} shrink-0 self-center opacity-70 rtl:-scale-x-100`} />
            </Link>
            <div className="mt-4">
                <WeightChart weights={weights} unit={unit} range={range} />
            </div>
        </section>
    );
}
