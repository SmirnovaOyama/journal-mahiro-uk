import { useId, useMemo, useState } from 'react';
import type { IndexEntry } from '../lib/data';
import { useJournal } from '../lib/journal';
import { useDetails } from '../lib/useIndex';
import { dataText, dateLocale, phraseList, tr } from '../lib/i18n';
import { ASSUMED_BUILD, dayNo, levelAt, runOf, seriesOf, untilLevel } from '../lib/tolerance';
import { toleranceRows } from './ToleranceChart';
import { HrtChart } from './HrtChart';
import LevelRail from './LevelRail';
import { ChevronDown } from './icons';

/* The journal's Tolerance tab: for one active ingredient at a time, how
   tolerant the doses so far are estimated to have left you (lib/tolerance.ts),
   laid out as the HRT tab lays out a hormone level. The number now on a
   scale whose upper half is "above half"; the level over the last weeks and
   how it fades from here if nothing more is taken; the days it passes half
   and is gone; the days it was used, as a calendar; and what the data
   itself says about building and fading. */

const DAY = 86_400_000;
const muted = 'text-[var(--text-muted)]';
const on = 'text-[var(--text)]';
const RANGES = [
    { id: '30', label: '30 d' },
    { id: '90', label: '90 d' },
] as const;
const WEEKS = 12;

/* The scale's four quarters, in the dose ruler's colours: little, some,
   above half, near full. The classes are written out for Tailwind to find. */
const ZONES = [
    { from: 0, color: 'var(--tier-light)', tone: 'text-[var(--tier-light)]' },
    { from: 25, color: 'var(--tier-common)', tone: 'text-[var(--tier-common)]' },
    { from: 50, color: 'var(--tier-strong)', tone: 'text-[var(--tier-strong)]' },
    { from: 75, color: 'var(--tier-heavy)', tone: 'text-[var(--tier-heavy)]' },
];
const zoneOf = (pct: number) => [...ZONES].reverse().find(z => pct >= z.from) ?? ZONES[0];

const dayText = (t: number, now: number) =>
    new Date(t).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', ...(new Date(t).getFullYear() !== new Date(now).getFullYear() ? { year: 'numeric' } : {}) });
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The days something was used, the last twelve weeks: a column a week,
 *  Monday at the top, today the last square. */
function UseCalendar({ times, now }: { times: number[]; now: number }) {
    const used = new Map<number, number>();
    for (const t of times) used.set(dayNo(t), (used.get(dayNo(t)) ?? 0) + 1);
    const today = dayNo(now);
    // Monday of this week, then back.
    const weekday = (new Date(now).getDay() + 6) % 7;
    const first = today - weekday - (WEEKS - 1) * 7;
    const midnight = new Date(now);
    midnight.setHours(0, 0, 0, 0);
    const dateOf = (d: number) => new Date(midnight.getTime() + (d - today) * DAY + DAY / 2);
    return (
        <div dir="ltr" className="grid gap-1" style={{ gridTemplateColumns: `repeat(${WEEKS}, minmax(0, 1fr))` }} role="img" aria-label={tr('The days it was used in the last twelve weeks')}>
            {Array.from({ length: WEEKS }, (_, w) => {
                const monday = dateOf(first + w * 7);
                const sunday = dateOf(first + w * 7 + 6);
                // The week a month begins in says so.
                const month = w === 0 || sunday.getDate() <= 7 ? (sunday.getDate() <= 7 ? sunday : monday).toLocaleDateString(dateLocale(), { month: 'short' }) : '';
                return (
                    <div key={w} className="flex flex-col gap-1">
                        <span className={`h-4 whitespace-nowrap text-xs leading-none ${muted}`}>{month}</span>
                        {Array.from({ length: 7 }, (_, i) => {
                            const d = first + w * 7 + i;
                            const n = used.get(d) ?? 0;
                            return (
                                <span
                                    key={i}
                                    className={`aspect-square rounded-[3px] ${d > today ? '' : n ? 'bg-[var(--accent)]' : 'bg-[var(--surface-muted)]'} ${d === today ? 'outline outline-1 outline-offset-1 outline-[var(--text-muted)]' : ''}`}
                                    style={n ? { opacity: n > 1 ? 1 : 0.6 } : undefined}
                                />
                            );
                        })}
                    </div>
                );
            })}
        </div>
    );
}

export function TolerancePanel({
    byId,
    now,
    names,
    since,
}: {
    byId: Map<string, IndexEntry>;
    now: number;
    names: (substance: string) => string;
    /** "3 h", "5 days". */
    since: (t: number, now: number) => string;
}) {
    const { data } = useJournal();
    const [range, setRange] = useState<(typeof RANGES)[number]['id']>('30');
    const [picked, setPicked] = useState<string | null>(null);
    const [what, setWhat] = useState(false);
    const whatId = useId();
    // Far enough back for the slowest to have faded (2.5 months) before the
    // chart's first day.
    const doses = useMemo(() => data.ingestions.filter(i => i.time <= now && i.time >= now - 200 * DAY), [data.ingestions, now]);
    const ids = useMemo(() => [...new Set(doses.map(i => i.substance).filter(s => byId.has(s)))], [doses, byId]);
    const details = useDetails(ids);

    const { rows: all, unknown } = useMemo(() => toleranceRows(doses, details, now), [doses, details, now]);
    const rows = all
        .map(r => ({ ...r, level: levelAt(r.steps, r.tol, now), last: r.times[r.times.length - 1] }))
        .filter(r => r.level > 0 || r.last >= now - 90 * DAY)
        .sort((a, b) => b.level - a.level || b.last - a.last);
    const r = rows.find(x => x.id === picked) ?? rows[0];

    if (!r)
        return (
            <p className={`text-sm ${muted}`}>
                {unknown.length ? tr('No tolerance is documented for {0}.', { 0: phraseList(unknown.map(names)) }) : tr('Nothing logged in this period.')}
            </p>
        );

    const pct = Math.round(r.level * 100);
    const lastStep = r.steps[r.steps.length - 1];
    const halfOn = lastStep.t + untilLevel(lastStep.level, 0.5, r.tol);
    const goneOn = lastStep.t + untilLevel(lastStep.level, 0, r.tol);
    // Days in a row up to today, or up to yesterday while today has none yet.
    const run = Math.max(runOf(r.times, now), runOf(r.times, now - DAY));
    const days = Number(range);
    const from = now - days * DAY;
    const to = now + Math.max(7, days / 3) * DAY;
    const past = seriesOf(r.steps, r.tol, from, now);
    const ahead = seriesOf(r.steps, r.tol, now, to, 60);
    const usedDays = new Set(r.times.filter(t => t >= now - 30 * DAY).map(dayNo)).size;
    const status = r.level > 0.5 ? tr('Above half') : r.level > 0 ? tr('Some left') : tr('Back to normal');

    const t = details[r.id]?.tolerance ?? r.sources.map(x => details[x]?.tolerance).find(Boolean);
    const stage = (label: string) => t?.milestones?.find(m => m.label === label)?.value;
    const after = (v: string) => (/\d/.test(v) ? tr('After about {0}', { 0: dataText(v) }) : cap(dataText(v)));
    const buildText = stage('Full tolerance') ?? t?.buildUp;
    const halfText = stage('Half tolerance');
    const resetText = stage('Baseline') ?? t?.reset;
    const cross = (t?.crossTolerances ?? []).flatMap(c => c.items);

    const facts: [string, string][] = [
        ...(r.level > 0.5 ? [[tr('Down to half'), dayText(halfOn, now)] as [string, string]] : []),
        r.level > 0 ? [tr('Back to normal'), dayText(goneOn, now)] : [tr('Back to normal'), tr('since {0}', { 0: dayText(goneOn, now) })],
        [tr('Last taken'), tr('{0} ago', { 0: since(r.last, now) })],
        [tr('Last 30 days'), usedDays === 1 ? tr('1 day') : tr('{0} days', { 0: usedDays })],
        ...(r.sources.length > 1 || r.sources[0] !== r.id ? [[tr('Source'), phraseList(r.sources.map(names))] as [string, string]] : []),
    ];

    return (
        <div>
            {/* Every ingredient's level side by side, and the way to choose one. */}
            {rows.length > 1 && (
                <div className="mb-8 flex flex-col" role="tablist" aria-label={tr('Substance')}>
                    {rows.map(x => {
                        const sel = x.id === r.id;
                        return (
                            <button key={x.id} type="button" role="tab" aria-selected={sel} onClick={() => setPicked(x.id)} className="tap-target flex items-center gap-3 py-2 text-start">
                                <span className={`w-20 shrink-0 truncate text-sm ${sel ? `font-medium ${on}` : muted}`}>{names(x.id)}</span>
                                <span className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-muted)]">
                                    <span className="absolute inset-y-0 start-0 rounded-full" style={{ width: `${Math.round(x.level * 100)}%`, background: zoneOf(x.level * 100).color, opacity: sel ? 1 : 0.5 }} />
                                </span>
                                <span className={`w-10 shrink-0 text-end text-sm tabular-nums ${sel ? on : muted}`}>{Math.round(x.level * 100)}%</span>
                            </button>
                        );
                    })}
                </div>
            )}

            <section className="mb-8">
                <p className={`text-sm ${muted}`}>{tr('Estimated tolerance')}</p>
                <div className="mt-3 flex items-baseline gap-2">
                    <span className={`text-[44px] leading-none font-light tracking-tight tabular-nums ${on}`}>{pct}</span>
                    <span className={`text-sm ${muted}`}>%</span>
                    {run > 0 && (
                        <span className={`ms-auto whitespace-nowrap text-sm tabular-nums ${muted}`}>
                            {tr('Streak')} <span className={on}>{run === 1 ? tr('1 day') : tr('{0} days', { 0: run })}</span>
                        </span>
                    )}
                </div>
                <div className="mt-7">
                    <LevelRail key={r.id} linear value={pct} band={{ low: 50, high: 100 }} domain={[0, 100]} label={status} tone={zoneOf(pct).tone} zones={ZONES} />
                </div>
                <button
                    type="button"
                    className={`mt-3 inline-flex h-8 items-center gap-1 -ms-2.5 px-2.5 text-xs font-medium rounded-full ${muted} hover:bg-[var(--surface-hover)]`}
                    aria-expanded={what}
                    aria-controls={whatId}
                    onClick={() => setWhat(o => !o)}
                >
                    {tr('What tolerance means')}
                    <ChevronDown size={14} className={`chev ${what ? 'rotate-180' : ''}`} />
                </button>
                <div className="disclosure" data-open={what} id={whatId} {...(what ? {} : { inert: '' })}>
                    <div className="disclosure-inner">
                        <ul className={`pt-1 pb-1 space-y-2 text-sm leading-relaxed ${on}`}>
                            <li>{tr('Tolerance is a reduced response to the same dose after repeated or continued exposure to a substance, so that a higher dose is needed for the original effect. It arises from pharmacodynamic adaptation, such as receptor downregulation and desensitisation, and from pharmacokinetic adaptation, such as induction of metabolising enzymes.')}</li>
                            <li>{tr('The higher the tolerance, the weaker the effect of a given dose and the larger the dose needed for the original effect. The lower the tolerance, the more sensitive the body is to the substance and the closer the effect of a given dose is to that of first use.')}</li>
                            <li>{tr('Tolerance does not develop at the same rate for every effect. Tolerance to the subjective effects may not be matched by tolerance to the toxic ones, so raising the dose narrows the margin of safety.')}</li>
                            <li>{tr('Tolerance recedes with abstinence, after which the previous dose can cause an overdose.')}</li>
                            <li>{tr('The percentage here is an estimate derived from published data, where 0% denotes no tolerance and 100% full tolerance. It is not an individual measurement.')}</li>
                        </ul>
                    </div>
                </div>
            </section>

            <section className="mb-9 border-t-(length:--hairline) border-[var(--border)] pt-6">
                <div className="flex items-center justify-between gap-3">
                    <h2 className={`text-base font-medium ${on}`}>{tr('Tolerance (predicted)')}</h2>
                    <div role="group" aria-label={tr('How far back')} className="inline-flex shrink-0 gap-0.5">
                        {RANGES.map(o => (
                            <button
                                key={o.id}
                                type="button"
                                aria-pressed={o.id === range}
                                onClick={() => setRange(o.id)}
                                className={`h-7 rounded-full px-3 text-xs font-medium tabular-nums transition-colors ${o.id === range ? 'bg-[var(--surface-muted)] text-[var(--text)]' : muted}`}
                            >
                                {o.label}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="mt-3">
                    <HrtChart
                        key={`${r.id}:${range}`}
                        past={past}
                        ahead={ahead}
                        labs={[]}
                        band={{ low: 50, high: 100 }}
                        unit="%"
                        decimals={0}
                        now={now}
                        from={from}
                        to={to}
                        max={100}
                        aheadNote={tr('if nothing more is taken')}
                        label={tr('Estimated tolerance over time; press and slide along it to read it')}
                    />
                </div>
            </section>

            <section className="mb-9 border-t-(length:--hairline) border-[var(--border)]">
                {facts.map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between gap-4 border-b-(length:--hairline) border-[var(--border)] py-4">
                        <span className={`text-sm ${on}`}>{k}</span>
                        <span className={`text-end text-sm tabular-nums ${muted}`}>{v}</span>
                    </div>
                ))}
            </section>

            <section className="mb-9">
                <h2 className={`mb-4 text-base font-medium ${on}`}>{tr('Calendar')}</h2>
                <UseCalendar times={r.times} now={now} />
            </section>

            {(buildText || halfText || resetText || cross.length > 0) && (
                <section className="mb-4">
                    <h2 className={`mb-1 text-base font-medium ${on}`}>{tr('Reference')}</h2>
                    <dl>
                        {buildText && (
                            <div className="fact-row">
                                <dt>{tr('Builds up')}</dt>
                                <dd>{cap(dataText(buildText))}</dd>
                            </div>
                        )}
                        {halfText && (
                            <div className="fact-row">
                                <dt>{tr('Down to half')}</dt>
                                <dd>{after(halfText)}</dd>
                            </div>
                        )}
                        {resetText && (
                            <div className="fact-row">
                                <dt>{tr('Back to normal')}</dt>
                                <dd>{after(resetText)}</dd>
                            </div>
                        )}
                        {cross.length > 0 && (
                            <div className="fact-row">
                                <dt>{tr('Also lowers the effect of')}</dt>
                                <dd>{cross.map(dataText).join(tr(', '))}</dd>
                            </div>
                        )}
                    </dl>
                    {r.tol.build === null && (
                        <p className={`mt-3 text-xs ${muted}`}>{tr('No build-up time in the data: {0} days assumed.', { 0: ASSUMED_BUILD })}</p>
                    )}
                </section>
            )}
            {unknown.length > 0 && <p className={`mt-6 text-xs ${muted}`}>{tr('No tolerance is documented for {0}.', { 0: phraseList(unknown.map(names)) })}</p>}
        </div>
    );
}
