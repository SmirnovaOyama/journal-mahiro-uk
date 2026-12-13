import { Fragment, useEffect, useId, useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { SessionMark } from './SessionMark';
import { Link } from './Link';
import { dateLocale, tr } from '../lib/i18n';
import { blocksOf, byDay, dateOf, dayKey, firstDayOf, monthKey, monthOfDay, monthsOf, weeksOf, type Month } from '../lib/calendar';
import type { Session } from '../lib/journal';

/* The journal's log as a calendar, when that is chosen at the end of its
   first history or month heading (lib/journal-look.ts): how often, and
   when, is easier seen than read. A month to a block, newest first, as the
   list runs. Under each day, the mark of the first session begun on it, as
   the list draws it (SessionMark), and "+n" when more began that day; a day
   without one is grey, and today is in the accent. A mark alone opens its
   session, as its row would; a mark with "+n" lays the day's rows out under
   its month. Months with nothing in them fold into one summary, so a long
   record stays short. Days, months and their names are the device's, by
   its time zone as it is now. */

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
const FOLD = 'mt-0.5 mb-5 flex min-h-5 items-center text-[0.8125rem] leading-snug text-[var(--text-muted)]';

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

/** How the calendar writes its dates, made once for the page's language
 *  and the device's time zone: "December 2026", "Friday 4 December 2026"
 *  (a day's name for a screen reader, with its year, as months of other
 *  years have the same days), and the weekdays' initials. */
function formats(locale: string) {
    return {
        month: new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long' }),
        day: new Intl.DateTimeFormat(locale, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
        weekday: new Intl.DateTimeFormat(locale, { weekday: 'narrow' }),
        peek: new Intl.DateTimeFormat(locale, { month: 'long', day: 'numeric', weekday: 'short' }),
        clock: new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }),
    };
}
type Formats = ReturnType<typeof formats>;

const monthTitle = ({ y, m }: Month, f: Formats) => f.month.format(dateOf(y, m, 1));

/** "March 2025 – August 2025", each month as its heading writes it; or
 *  the one month a run of one is. */
function runTitle([from, to]: [Month, Month], f: Formats) {
    return monthKey(from) === monthKey(to) ? monthTitle(from, f) : `${monthTitle(from, f)} – ${monthTitle(to, f)}`;
}

export function JournalCalendar({
    sessions,
    now,
    colors,
    names,
    row,
    action,
    onlyStarred = false,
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
    /** Only favourites are shown: a run of months folded has none of them. */
    onlyStarred?: boolean;
}) {
    const locale = dateLocale();
    const firstDay = firstDayOf(locale);
    // The device's time zone as it is now: now ticks every minute and when
    // the page comes back into view, so a change of zone while the page is
    // open moves the days, and the dates' names, with it.
    const zone = `${Intl.DateTimeFormat().resolvedOptions().timeZone} ${new Date(now).getTimezoneOffset()}`;
    const f = useMemo(() => formats(locale), [locale, zone]);
    const days = useMemo(() => byDay(sessions), [sessions, zone]);
    // Laid out again when the month turns, not every minute.
    const thisMonth = monthOfDay(dayKey(now));
    const blocks = useMemo(() => {
        const used = new Set([...days.keys()].map(monthOfDay));
        return blocksOf(monthsOf(sessions.map(s => s.start), now), mo => used.has(monthKey(mo)), now);
    }, [days, sessions, thisMonth]);
    // The weekdays' initials, from the first day of the week: 7 January
    // 2024 was a Sunday, and each day after it the next.
    const weekdays = useMemo(() => Array.from({ length: 7 }, (_, i) => f.weekday.format(dateOf(2024, 0, 7 + ((firstDay + i) % 7)))), [f, firstDay]);
    // The day whose sessions are laid out under its month, if any. Turning
    // Favourites on or off closes it, and so does its having one session or
    // none left; it doesn't open again by itself.
    const [open, setOpen] = useState<string | null>(null);
    const [filter, setFilter] = useState(onlyStarred);
    if (filter !== onlyStarred) {
        setFilter(onlyStarred);
        setOpen(null);
    } else if (open && (days.get(open)?.length ?? 0) < 2) setOpen(null);
    // The rows a day lays out, named for its button (aria-controls).
    const panel = useId();
    const today = dayKey(now);
    const peek = usePeek();

    const peeked = peek.at ? days.get(peek.at.k) : undefined;
    return (
        <div ref={peek.frame} className="relative">
            {blocks.map((b, n) => {
                if ('gap' in b)
                    return (
                        <p key={`gap:${monthKey(b.gap[0])}`} className={FOLD}>
                            {tr('{0}: {1}', { 0: runTitle(b.gap, f), 1: onlyStarred ? tr('No favourites') : tr('Nothing logged') })}
                        </p>
                    );
                const mo = b.month;
                const key = monthKey(mo);
                const opened = open?.startsWith(key + '-') ? days.get(open) : undefined;
                return (
                    <section key={key}>
                        <div className={TITLE_ROW}>
                            <h2 className="group-heading">{monthTitle(mo, f)}</h2>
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
                                    // Its name for a screen reader: with its year, and on today, "Today".
                                    const date = f.day.format(dateOf(mo.y, mo.m, d));
                                    const name = k === today ? tr('{0}, {1}', { 0: tr('Today'), 1: date }) : date;
                                    const number = (
                                        <span
                                            aria-hidden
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
                                            <span key={k} aria-hidden={k !== today || undefined} className={CELL}>
                                                {/* Today is read out, even with nothing in it. */}
                                                {k === today && <span className="sr-only">{name}</span>}
                                                {number}
                                                <Band />
                                            </span>
                                        );
                                    // The first session's mark, and "+n" beside it when more began that day:
                                    // "9+" past nine, to fit the narrowest day; its name has the count.
                                    const more = list.length - 1;
                                    const marks = (
                                        <Band>
                                            <SessionMark colors={colors(list[0])} size={MARK} tight={list.length > 1} />
                                            {list.length > 1 && (
                                                <span className="ms-1 text-[0.625rem] leading-none font-medium text-[var(--text-muted)] [text-box:trim-both_cap_alphabetic]">{more > 9 ? '9+' : `+${more}`}</span>
                                            )}
                                        </Band>
                                    );
                                    const label = tr('{0}: {1}', {
                                        0: name,
                                        1: tr('{0}, {1}', {
                                            0: list.length === 1 ? tr('1 session') : tr('{0} sessions', { 0: list.length }),
                                            1: list.map(names).join(tr(', ')),
                                        }),
                                    });
                                    if (list.length === 1)
                                        return (
                                            <Link key={k} to={{ page: 'journal', session: list[0].id }} aria-label={label} data-day={k} className={PRESSABLE} {...peek.on(k)}>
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
                                            aria-controls={open === k ? panel + k : undefined}
                                            {...peek.on(k)}
                                            onClick={() => {
                                                peek.hide(true);
                                                setOpen(o => (o === k ? null : k));
                                            }}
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
                            <div id={panel + open} className="settings-section pb-4">
                                {opened.map(s => (
                                    <Fragment key={s.id}>{row(s)}</Fragment>
                                ))}
                            </div>
                        )}
                    </section>
                );
            })}
            {peek.at && peeked && (
                <Peek at={peek.at} gliding={peek.gliding} leaving={peek.leaving}>
                    <p className="mb-1.5 text-xs font-medium text-[var(--text-muted)]">{f.peek.format(new Date(peeked[0].start))}</p>
                    {peeked.slice(0, PEEK_ROWS).map(s => (
                        <p key={s.id} className="flex min-h-7 items-center gap-2 text-sm text-[var(--text)]">
                            <SessionMark colors={colors(s)} size={20} />
                            <span className="min-w-0 flex-1 truncate">{names(s)}</span>
                            <span className="shrink-0 text-xs tabular-nums text-[var(--text-muted)]">{f.clock.format(new Date(s.start))}</span>
                        </p>
                    ))}
                    {peeked.length > PEEK_ROWS && <p className="mt-0.5 ps-7 text-xs text-[var(--text-muted)]">+{peeked.length - PEEK_ROWS}</p>}
                </Peek>
            )}
        </div>
    );
}

/* ── the hover preview ─────────────────────────────────────────────────────
   With a mouse, resting on a day with sessions shows them in a card under
   it: each one's mark, what was in it and when it began. The card fades in
   where it stands as it grows to size, then glides from day to day while the
   pointer moves along the month, both on a spring's curve (motion.css,
   .cal-peek), and fades out once the pointer has left the days. A finger
   has no hover, so a tap still only opens the day. */

/** Rows shown before "+n". */
const PEEK_ROWS = 6;
const PEEK_WIDTH = 256;
/** How long the pointer rests on the first day before the card shows, and
 *  how long it may be off the days before the card goes. */
const PEEK_DELAY = 140;
const PEEK_LINGER = 120;
/** The fade out's length (motion.css). */
const PEEK_OUT = 140;

type PeekAt = { k: string; x: number; y: number; above: boolean };

function usePeek() {
    const frame = useRef<HTMLDivElement>(null);
    const [at, setAt] = useState<PeekAt | null>(null);
    const [leaving, setLeaving] = useState(false);
    // Moving from one day to the next glides; the first day of a hover doesn't.
    const [gliding, setGliding] = useState(false);
    const timer = useRef<number>(0);
    const shown = useRef(false);
    useEffect(() => () => clearTimeout(timer.current), []);

    const place = (k: string, cell: HTMLElement): PeekAt | null => {
        const box = frame.current?.getBoundingClientRect();
        if (!box) return null;
        const r = cell.getBoundingClientRect();
        const centre = r.left + r.width / 2 - box.left;
        const x = Math.min(Math.max(centre - PEEK_WIDTH / 2, 0), Math.max(box.width - PEEK_WIDTH, 0));
        // Under the day, or over it when the day is low in the window.
        const above = r.bottom > window.innerHeight - 220;
        return { k, x, y: (above ? r.top - 6 : r.bottom + 6) - box.top, above };
    };
    const hide = (now = false) => {
        clearTimeout(timer.current);
        if (!shown.current) return setAt(null);
        const out = () => {
            shown.current = false;
            setLeaving(true);
            timer.current = window.setTimeout(() => {
                setAt(null);
                setLeaving(false);
                setGliding(false);
            }, PEEK_OUT);
        };
        if (now) out();
        else timer.current = window.setTimeout(out, PEEK_LINGER);
    };
    const on = (k: string) => ({
        onPointerEnter: (e: PointerEvent<HTMLElement>) => {
            if (e.pointerType !== 'mouse') return;
            const cell = e.currentTarget;
            clearTimeout(timer.current);
            if (shown.current) {
                setGliding(true);
                setLeaving(false);
                setAt(place(k, cell));
                return;
            }
            timer.current = window.setTimeout(() => {
                shown.current = true;
                setGliding(false);
                setLeaving(false);
                setAt(place(k, cell));
            }, PEEK_DELAY);
        },
        onPointerLeave: (e: PointerEvent<HTMLElement>) => {
            if (e.pointerType === 'mouse') hide();
        },
    });
    return { frame, at, leaving, gliding, on, hide };
}

function Peek({ at, gliding, leaving, children }: { at: PeekAt; gliding: boolean; leaving: boolean; children: ReactNode }) {
    return (
        <div
            aria-hidden
            className="cal-peek pointer-events-none absolute top-0 left-0 z-20"
            data-gliding={gliding || undefined}
            data-leaving={leaving || undefined}
            style={{ width: PEEK_WIDTH, transform: `translate(${at.x}px, ${at.y}px)` }}
        >
            <div
                className="cal-peek-card rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--bg)] px-3.5 pt-2.5 pb-2"
                style={{ transformOrigin: at.above ? 'bottom center' : 'top center', translate: at.above ? '0 -100%' : undefined }}
            >
                {children}
            </div>
        </div>
    );
}
