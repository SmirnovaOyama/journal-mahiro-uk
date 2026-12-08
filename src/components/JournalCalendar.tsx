import { Fragment, useMemo, useState, type ReactNode } from 'react';
import { SessionMark } from './SessionMark';
import { Link } from './Link';
import { dateLocale, tr } from '../lib/i18n';
import { blocksOf, byDay, dayKey, firstDayOf, monthKey, monthsOf, weeksOf, type Month } from '../lib/calendar';
import type { Session } from '../lib/journal';

/* The journal's log as a calendar, when that is chosen at the end of its
   first heading (lib/journal-look.ts): how often, and when, is easier seen
   than read. A month to a block, newest first, as the list runs. Under each
   day, the mark of the first session begun on it, as the list draws it
   (SessionMark), and "+n" when more began that day; a day without one is
   grey, and today is in the accent. A mark alone opens its session, as its
   row would; a mark with "+n" lays the day's rows out under its month.
   Months with nothing in them fold into one line, so a long record stays
   short. */

/** A mark's box (SessionMark). */
const MARK = 22;

/** A month's title, as the page's headings with a control at their end are
 *  set; the first has the choice of list or calendar there, and every title
 *  is as tall as that row, so they all sit alike. */
const TITLE_ROW = 'flex min-h-8 items-center justify-between gap-3 mb-4.5';
const WEEKDAYS = 'grid grid-cols-7 text-center text-[0.6875rem] leading-none font-medium text-[var(--text-muted)]';
const WEEKS = 'mt-5.5 grid grid-cols-7';
const CELL = 'flex flex-col items-center rounded-[var(--radius-md)] py-1.5';
const PRESSABLE = `${CELL} no-underline transition-colors hover:bg-[var(--surface-hover)] active:bg-[var(--surface-pressed)]`;
const FOLD = 'mt-0.5 mb-5 flex h-5 items-center text-[0.8125rem] leading-none text-[var(--text-muted)]';

/** Under a day's date, the room for its mark: every day keeps it, marked or
 *  not, so every week is as tall as any other. The mark's box has blank
 *  above and below its dots; its margins give some of it back, so the dots
 *  sit close under their date. */
function Band({ children }: { children?: ReactNode }) {
    return (
        <span aria-hidden className="-mt-0.5 -mb-1 flex items-center justify-center" style={{ height: MARK }}>
            {children}
        </span>
    );
}

const monthTitle = ({ y, m }: Month, locale: string) => new Date(y, m, 1).toLocaleDateString(locale, { year: 'numeric', month: 'long' });

/** "Friday 4 December", from its key ("2026-12-04"). */
function longDay(k: string, locale: string) {
    const [y, m, d] = k.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(locale, { weekday: 'long', month: 'long', day: 'numeric' });
}

/** "March 2025 – August 2025", each month as its heading writes it; or
 *  the one month a run of one is. */
function runTitle([from, to]: [Month, Month], locale: string) {
    return monthKey(from) === monthKey(to) ? monthTitle(from, locale) : `${monthTitle(from, locale)} – ${monthTitle(to, locale)}`;
}

export function JournalCalendar({
    sessions,
    now,
    colors,
    names,
    row,
    action,
}: {
    sessions: Session[];
    now: number;
    /** A session's colours, one for each thing in it, as its mark has them. */
    colors: (s: Session) => string[];
    /** What was in a session, in words, for a screen reader. */
    names: (s: Session) => string;
    /** A session's row, as the list draws it. */
    row: (s: Session) => ReactNode;
    /** At the end of the first month's title: the choice of list or calendar. */
    action?: ReactNode;
}) {
    const locale = dateLocale();
    const firstDay = firstDayOf(locale);
    const days = useMemo(() => byDay(sessions), [sessions]);
    const blocks = useMemo(() => {
        const used = new Set([...days.keys()].map(k => k.slice(0, 7)));
        return blocksOf(monthsOf(sessions.map(s => s.start), now), mo => used.has(monthKey(mo)), now);
    }, [days, sessions, now]);
    // The weekdays' initials, from the first day of the week: 7 January
    // 2024 was a Sunday, and each day after it the next.
    const weekdays = useMemo(() => {
        const f = new Intl.DateTimeFormat(locale, { weekday: 'narrow' });
        return Array.from({ length: 7 }, (_, i) => f.format(new Date(2024, 0, 7 + ((firstDay + i) % 7))));
    }, [locale, firstDay]);
    // The day whose sessions are laid out under its month, if any.
    const [open, setOpen] = useState<string | null>(null);
    const today = dayKey(now);

    return (
        <>
            {blocks.map((b, n) => {
                if ('gap' in b)
                    return (
                        <p key={`gap:${monthKey(b.gap[0])}`} className={FOLD}>
                            {tr('{0}: {1}', { 0: runTitle(b.gap, locale), 1: tr('Nothing logged') })}
                        </p>
                    );
                const mo = b.month;
                const key = monthKey(mo);
                // Laid out only while the day has more than one session: with
                // Favourites on it may have one left, and be a link again.
                const opened = open?.startsWith(key + '-') ? days.get(open) : undefined;
                return (
                    <section key={key}>
                        <div className={TITLE_ROW}>
                            <h2 className="group-heading">{monthTitle(mo, locale)}</h2>
                            {n === 0 && action}
                        </div>
                        <div aria-hidden className={WEEKDAYS}>
                            {weekdays.map((w, i) => (
                                <span key={i}>{w}</span>
                            ))}
                        </div>
                        <div className={WEEKS}>
                            {weeksOf(mo, firstDay)
                                .flat()
                                .map((d, i) => {
                                    if (d === null) return <span key={`_${i}`} aria-hidden />;
                                    const k = `${key}-${String(d).padStart(2, '0')}`;
                                    const list = days.get(k);
                                    const number = (
                                        <span
                                            className={`text-sm leading-none tabular-nums ${
                                                k === today
                                                    ? 'font-semibold text-[var(--accent-ink)]'
                                                    : list
                                                      ? 'font-medium text-[var(--text)]'
                                                      : 'text-[var(--text-muted)]'
                                            }`}
                                        >
                                            {d}
                                        </span>
                                    );
                                    if (!list)
                                        return (
                                            <span key={k} aria-hidden className={CELL}>
                                                {number}
                                                <Band />
                                            </span>
                                        );
                                    // The first session's mark, and "+n" beside it when more began that day.
                                    const marks = (
                                        <Band>
                                            <SessionMark colors={colors(list[0])} size={MARK} tight={list.length > 1} />
                                            {list.length > 1 && (
                                                <span className="ms-1 text-[0.625rem] leading-none font-medium text-[var(--text-muted)] [text-box:trim-both_cap_alphabetic]">+{list.length - 1}</span>
                                            )}
                                        </Band>
                                    );
                                    const label = tr('{0}: {1}', {
                                        0: longDay(k, locale),
                                        1: tr('{0}, {1}', {
                                            0: list.length === 1 ? tr('1 session') : tr('{0} sessions', { 0: list.length }),
                                            1: list.map(names).join(tr(', ')),
                                        }),
                                    });
                                    if (list.length === 1)
                                        return (
                                            <Link key={k} to={{ page: 'journal', session: list[0].id }} aria-label={label} data-day={k} className={PRESSABLE}>
                                                {number}
                                                {marks}
                                            </Link>
                                        );
                                    return (
                                        <button
                                            key={k}
                                            type="button"
                                            data-day={k}
                                            aria-label={label}
                                            aria-expanded={open === k}
                                            onClick={() => setOpen(o => (o === k ? null : k))}
                                            className={`${PRESSABLE} ${open === k ? 'bg-[var(--surface-hover)]' : ''}`}
                                        >
                                            {number}
                                            {marks}
                                        </button>
                                    );
                                })}
                        </div>
                        {/* The open day's sessions, each row naming its day as in the list. */}
                        {opened && opened.length > 1 && (
                            <div className="settings-section pb-4">
                                {opened.map(s => (
                                    <Fragment key={s.id}>{row(s)}</Fragment>
                                ))}
                            </div>
                        )}
                    </section>
                );
            })}
        </>
    );
}
