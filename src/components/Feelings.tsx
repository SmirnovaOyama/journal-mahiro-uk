import { useState } from 'react';
import { RATINGS, feelsOf, useFeels, type Feeling, type Session } from '../lib/journal';
import { dateLocale, tr } from '../lib/i18n';
import { Plus, Trash } from './icons';

/* How it felt along the way: a mark on Shulgin's scale, a few words, or
   both, written down at the moment and drawn on the session's chart where
   it was felt, so what was felt reads against what the doses were doing.
   The scale is the one the session's own rating uses. (That feelings belong
   beside the curve is an idea owed to Valence; the way of writing them here
   is the journal's own.) */

const muted = 'text-[var(--text-muted)]';
const on = 'text-[var(--text)]';

const clock = (t: number) => new Date(t).toLocaleTimeString(dateLocale(), { hour: '2-digit', minute: '2-digit', hour12: false });
/** "2025-11-25T21:40", local time, as datetime-local reads and writes it. */
function toLocalInput(t: number) {
    const d = new Date(t);
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** A session's feelings, oldest first. */
export function useSessionFeels(s: Session | undefined, sessions: Session[]): Feeling[] {
    const { feels } = useFeels();
    return s ? feelsOf(s, sessions, feels) : [];
}

export function Feelings({ s, sessions, live }: { s: Session; sessions: Session[]; live: boolean }) {
    const { feels, add, remove } = useFeels();
    const mine = feelsOf(s, sessions, feels);
    const [open, setOpen] = useState(false);
    const [rating, setRating] = useState<string>();
    const [note, setNote] = useState('');
    // A session still going is written at this moment; one that's over, at a time given.
    const [time, setTime] = useState(() => s.end);
    const save = () => {
        const words = note.trim();
        if (!rating && !words) return;
        add({ time: live ? Date.now() : time, ...(rating ? { rating } : {}), ...(words ? { note: words } : {}) });
        setRating(undefined);
        setNote('');
        setOpen(false);
    };
    return (
        <section className="mt-8">
            <h2 className="group-heading mb-1">{tr('Along the way')}</h2>
            {mine.length > 0 && (
                <div className="settings-section">
                    {mine.map(f => (
                        <div key={f.id} className="flex items-baseline gap-3 py-2.5">
                            <span className={`w-11 shrink-0 text-xs tabular-nums ${muted}`}>{clock(f.time)}</span>
                            {f.rating && <span className={`shrink-0 text-sm font-medium tabular-nums ${on}`}>{f.rating}</span>}
                            <span className={`min-w-0 flex-1 break-words text-sm ${on}`}>{f.note}</span>
                            <button type="button" className={`tap-target shrink-0 self-center ${muted} hover:text-[var(--danger)]`} aria-label={tr('Delete')} onClick={() => remove(f.id)}>
                                <Trash size={16} />
                            </button>
                        </div>
                    ))}
                </div>
            )}
            {!open ? (
                <button
                    type="button"
                    className="mt-1 inline-flex h-8 items-center gap-1 px-2.5 -ms-2.5 text-sm font-medium rounded-full text-[var(--accent-ink)] hover:bg-[var(--accent-subtle)]"
                    onClick={() => setOpen(true)}
                >
                    <Plus size={16} />
                    {live ? tr('How it feels now') : tr('How it felt')}
                </button>
            ) : (
                <div className="pt-3 m-appear">
                    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={tr('Shulgin rating')}>
                        {RATINGS.map(r => (
                            <button
                                type="button"
                                key={r}
                                role="radio"
                                aria-checked={rating === r}
                                className={`chip tabular-nums min-w-11 justify-center ${rating === r ? 'bg-[var(--accent-subtle)] text-[var(--accent-ink)]' : 'chip-static text-[var(--text-muted)] hover:text-[var(--text)]'}`}
                                onClick={() => setRating(rating === r ? undefined : r)}
                            >
                                {r}
                            </button>
                        ))}
                    </div>
                    <input
                        className={`input-base mt-4 w-full ${note ? 'is-inked' : ''}`}
                        placeholder={tr('A few words')}
                        aria-label={tr('A few words')}
                        value={note}
                        onChange={e => setNote(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && save()}
                    />
                    {!live && (
                        <input
                            type="datetime-local"
                            className="input-base mt-4 w-auto text-sm tabular-nums is-inked"
                            aria-label={tr('When')}
                            value={toLocalInput(time)}
                            onChange={e => {
                                const t = new Date(e.target.value).getTime();
                                if (Number.isFinite(t)) setTime(t);
                            }}
                        />
                    )}
                    <div className="mt-4 flex gap-2">
                        <button type="button" className="btn-primary" disabled={!rating && !note.trim()} onClick={save}>
                            {tr('Save')}
                        </button>
                        <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>
                            {tr('Cancel')}
                        </button>
                    </div>
                </div>
            )}
        </section>
    );
}
