import { Roll } from './RollText';
import { useEffect, useMemo, useRef, useState } from 'react';
import { colorOf, type JournalData, type Session } from '../lib/journal';
import { dateLocale, isZh, tr } from '../lib/i18n';
import { go } from '../lib/router';
import { SessionMark } from './SessionMark';
import { ChevronLeft, ChevronRight } from './icons';
import { headerAction } from './PageHeader';

/* The journal's sessions two more ways than a list: by the day on a month's
   calendar, and by where they were on a map. Each mark is the session's own
   (SessionMark, its substances' colours), and a tap opens it. */

const muted = 'text-[var(--text-muted)]';
const DAY = 86_400_000;
const dayKey = (t: number) => {
    const d = new Date(t);
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};
const colorsOf = (s: Session, data: JournalData) => [...new Set(s.ingestions.map(i => i.substance))].map(x => colorOf(data, x));

/* ── calendar ───────────────────────────────────────────────────────── */

/** A month at a time, Monday first, each day with the sessions begun on it. */
export function SessionCalendar({ sessions, data }: { sessions: Session[]; data: JournalData }) {
    const latest = sessions[0]?.start ?? Date.now();
    const [month, setMonth] = useState(() => {
        const d = new Date(latest);
        return new Date(d.getFullYear(), d.getMonth(), 1).getTime();
    });
    const byDay = useMemo(() => {
        const m = new Map<string, Session[]>();
        for (const s of sessions) m.set(dayKey(s.start), [...(m.get(dayKey(s.start)) ?? []), s]);
        return m;
    }, [sessions]);
    const first = new Date(month);
    const y = first.getFullYear();
    const mo = first.getMonth();
    const days = new Date(y, mo + 1, 0).getDate();
    const lead = (first.getDay() + 6) % 7;
    const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, k) => new Date(y, mo, k + 1).getTime())];
    while (cells.length % 7) cells.push(null);
    const today = dayKey(Date.now());
    const inMonth = sessions.filter(s => s.start >= month && s.start < new Date(y, mo + 1, 1).getTime()).length;
    const weekdays = Array.from({ length: 7 }, (_, k) => new Date(2024, 0, 1 + k).toLocaleDateString(dateLocale(), { weekday: isZh() ? 'narrow' : 'short' }));
    const step = (n: number) => setMonth(new Date(y, mo + n, 1).getTime());
    return (
        <section className="mb-8">
            <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="group-heading">{first.toLocaleDateString(dateLocale(), { year: 'numeric', month: 'long' })}</h2>
                <div className="flex items-center gap-1">
                    <Roll className={`me-1 text-xs tabular-nums ${muted}`} text={inMonth === 1 ? tr('1 session') : tr('{0} sessions', { 0: inMonth })} />
                    <button type="button" className={headerAction} aria-label={tr('Previous month')} onClick={() => step(-1)}>
                        <ChevronLeft size={16} />
                    </button>
                    <button type="button" className={headerAction} aria-label={tr('Next month')} onClick={() => step(1)} disabled={month > Date.now()}>
                        <ChevronRight size={16} />
                    </button>
                </div>
            </div>
            <div className="grid grid-cols-7 gap-y-1 text-center" role="grid">
                {weekdays.map(w => (
                    <span key={w} className={`pb-1 text-xs ${muted}`} role="columnheader">
                        {w}
                    </span>
                ))}
                {cells.map((t, k) => {
                    if (t == null) return <span key={`x${k}`} aria-hidden="true" />;
                    const here = byDay.get(dayKey(t)) ?? [];
                    const d = new Date(t).getDate();
                    const label = new Date(t).toLocaleDateString(dateLocale(), { month: 'long', day: 'numeric' });
                    const isToday = dayKey(t) === today;
                    const inner = (
                        <>
                            <span className={`text-xs tabular-nums ${isToday ? 'font-semibold text-[var(--accent-ink)]' : here.length ? 'text-[var(--text)]' : muted}`}>{d}</span>
                            <span className="flex h-5 items-center justify-center">{here.length > 0 && <SessionMark colors={here.flatMap(s => colorsOf(s, data)).slice(0, 4)} size={16} />}</span>
                        </>
                    );
                    return here.length ? (
                        <button
                            type="button"
                            key={t}
                            role="gridcell"
                            className="flex flex-col items-center gap-0.5 rounded-lg py-1.5 hover:bg-[var(--surface-hover)]"
                            aria-label={`${label}, ${here.length === 1 ? tr('1 session') : tr('{0} sessions', { 0: here.length })}`}
                            onClick={() => go({ page: 'journal', session: here[here.length - 1].id })}
                        >
                            {inner}
                        </button>
                    ) : (
                        <span key={t} role="gridcell" className="flex flex-col items-center gap-0.5 py-1.5" aria-label={label}>
                            {inner}
                        </span>
                    );
                })}
            </div>
        </section>
    );
}

/* ── map ────────────────────────────────────────────────────────────── */

const TILE = 256;
/** OpenStreetMap's own tiles, under its tile usage policy: a few, on request, with its credit shown. */
const tileUrl = (z: number, x: number, y: number) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
const worldX = (lon: number, z: number) => ((lon + 180) / 360) * TILE * 2 ** z;
const worldY = (lat: number, z: number) => {
    const r = (Math.max(-85, Math.min(85, lat)) * Math.PI) / 180;
    return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * TILE * 2 ** z;
};

/** The sessions pinned to a place, on a map that's loaded only when asked:
 *  its tiles come from OpenStreetMap, which then sees roughly where they are. */
export function SessionMap({ sessions, data }: { sessions: Session[]; data: JournalData }) {
    const pinned = useMemo(
        () =>
            sessions
                .map(s => ({ s, m: data.meta?.[s.id] }))
                .filter((x): x is { s: Session; m: NonNullable<typeof x.m> & { lat: number; lon: number } } => x.m?.lat != null && x.m?.lon != null),
        [sessions, data.meta],
    );
    const [shown, setShown] = useState(false);
    const box = useRef<HTMLDivElement>(null);
    const [w, setW] = useState(360);
    useEffect(() => {
        const el = box.current;
        if (!el) return;
        const ro = new ResizeObserver(() => setW(el.clientWidth || 360));
        ro.observe(el);
        return () => ro.disconnect();
    }, []);
    const h = Math.round(Math.min(420, Math.max(260, w * 0.75)));
    // The closest zoom that fits every pin, with a margin, no closer than a neighbourhood.
    const view = useMemo(() => {
        if (!pinned.length) return null;
        const lats = pinned.map(p => p.m.lat);
        const lons = pinned.map(p => p.m.lon);
        let z = 16;
        while (z > 1) {
            const dx = worldX(Math.max(...lons), z) - worldX(Math.min(...lons), z);
            const dy = worldY(Math.min(...lats), z) - worldY(Math.max(...lats), z);
            if (dx < w - 64 && dy < h - 64) break;
            z--;
        }
        const cx = (worldX(Math.max(...lons), z) + worldX(Math.min(...lons), z)) / 2;
        const cy = (worldY(Math.min(...lats), z) + worldY(Math.max(...lats), z)) / 2;
        return { z, left: cx - w / 2, top: cy - h / 2 };
    }, [pinned, w, h]);

    if (!pinned.length)
        return (
            <section className="mb-8" ref={box}>
                <p className={`text-sm ${muted}`}>{tr('No session is pinned to a place yet. On a session’s page, Pin location records where you are.')}</p>
            </section>
        );
    const tiles: { x: number; y: number; src: string; key: string }[] = [];
    if (view && shown) {
        const n = 2 ** view.z;
        for (let ty = Math.floor(view.top / TILE); ty <= Math.floor((view.top + h) / TILE); ty++)
            for (let tx = Math.floor(view.left / TILE); tx <= Math.floor((view.left + w) / TILE); tx++) {
                if (ty < 0 || ty >= n) continue;
                tiles.push({ x: tx * TILE - view.left, y: ty * TILE - view.top, src: tileUrl(view.z, ((tx % n) + n) % n, ty), key: `${tx}/${ty}` });
            }
    }
    return (
        <section className="mb-8">
            <div ref={box} className="relative overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]" style={{ height: h }}>
                {shown ? (
                    <>
                        {tiles.map(t => (
                            <img
                                key={t.key}
                                src={t.src}
                                alt=""
                                width={TILE}
                                height={TILE}
                                className="absolute max-w-none select-none dark:opacity-80"
                                style={{ left: t.x, top: t.y }}
                                draggable={false}
                                // A tile that can't load leaves the plain ground, not a broken picture.
                                onError={e => (e.currentTarget.style.visibility = 'hidden')}
                            />
                        ))}
                        {view &&
                            pinned.map(({ s, m }) => (
                                <button
                                    type="button"
                                    key={s.id}
                                    className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--surface)] p-0.5"
                                    style={{ left: worldX(m.lon, view.z) - view.left, top: worldY(m.lat, view.z) - view.top }}
                                    aria-label={m.title || m.place || new Date(s.start).toLocaleDateString(dateLocale())}
                                    title={m.title || m.place || new Date(s.start).toLocaleDateString(dateLocale())}
                                    onClick={() => go({ page: 'journal', session: s.id })}
                                >
                                    <SessionMark colors={colorsOf(s, data).slice(0, 4)} size={18} />
                                </button>
                            ))}
                        <a
                            href="https://www.openstreetmap.org/copyright"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="absolute bottom-0 end-0 bg-[var(--surface)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)] no-underline"
                        >
                            © OpenStreetMap
                        </a>
                    </>
                ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
                        <p className={`text-sm ${muted}`}>
                            {pinned.length === 1 ? tr('1 session is pinned to a place.') : tr('{0} sessions are pinned to a place.', { 0: pinned.length })}{' '}
                            {tr('The map is drawn from OpenStreetMap, which then sees roughly where they are.')}
                        </p>
                        <button type="button" className="btn-secondary" onClick={() => setShown(true)}>
                            {tr('Show the map')}
                        </button>
                    </div>
                )}
            </div>
            <div className="settings-section mt-4">
                {pinned.map(({ s, m }) => (
                    <button
                        type="button"
                        key={s.id}
                        className="flex min-h-12 w-full items-center gap-3 py-2.5 text-start"
                        onClick={() => go({ page: 'journal', session: s.id })}
                    >
                        <SessionMark colors={colorsOf(s, data).slice(0, 4)} size={18} />
                        <span className="min-w-0 flex-1 truncate text-sm text-[var(--text)]">{m.place || m.title || tr('Pinned')}</span>
                        <span className={`text-xs tabular-nums ${muted}`}>{new Date(s.start).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: Date.now() - s.start > 300 * DAY ? 'numeric' : undefined })}</span>
                    </button>
                ))}
            </div>
        </section>
    );
}
