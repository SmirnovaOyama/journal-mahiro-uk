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

/* The journal's first tab, after PsychonautWiki Journal's: the session
   going on (only here, not under Log), HRT and weight as one row each, then
   the numbers that were the Stats tab: sessions over time, and one row a
   substance with its own columns, its count and its tolerance now. Each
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
    const { weights } = useWeights();
    const { unit } = useWeight();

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
                                value={<RollText dir={1} text={next.st.kind === 'due' ? tr('Due today') : next.st.kind === 'rest' ? dayText(next.st.nextH * 3_600_000) : tr('Done for today')} />}
                            />
                        )}
                        {latest && (
                            <Row
                                to={{ page: 'journal', view: 'weight' }} title={tr('Weight')} sub={dayText(latest.time)} value={
                                    <span className="inline-flex items-baseline gap-[0.25em]">
                                        <Odometer value={Number(shown(latest.kg))} decimals={1} places={shown(latest.kg).length - 1} bounce />
                                        <RollText dir={unit === 'lb' ? 1 : -1} text={unit} />
                                    </span>
                                }
                            />
                        )}
                    </div>
                </section>
            )}

            {stats}
        </div>
    );
}
