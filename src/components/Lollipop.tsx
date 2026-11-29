import { useEffect, useRef, useState } from 'react';
import { sparkleFrom } from '../lib/eggs';
import { tr } from '../lib/i18n';
import { xunxunName } from '../lib/xunxun';
import { Lollipop as LollipopIcon } from './icons';
import { Odometer } from './Odometer';

/* A lollipop for 寻寻, on her page (pages/Xunxun.tsx): a rounded square
   with the sweet drawn in it, and beside it how many have been given, by
   everyone (worker/api.ts, /api/lollipop). A tap gives one at once, here,
   and the taps of a burst go to the server together a moment after the
   last, which answers the count as it now is. If the server can't be
   reached the taps are kept and tried again with the next. */

const SEND_AFTER = 700;
const MAX_SEND = 30;

export function Lollipop() {
    const [count, setCount] = useState<number | null>(null);
    const [pop, setPop] = useState(0);
    const pending = useRef(0);
    const timer = useRef<number | undefined>(undefined);
    const button = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        let live = true;
        fetch('/api/lollipop', { cache: 'no-store' })
            .then(r => (r.ok ? r.json() : null))
            .then((b: { count?: number } | null) => {
                if (live && b && typeof b.count === 'number') setCount(b.count + pending.current);
            })
            .catch(() => {});
        return () => {
            live = false;
            window.clearTimeout(timer.current);
        };
    }, []);

    const send = async () => {
        const n = Math.min(MAX_SEND, pending.current);
        if (n < 1) return;
        pending.current -= n;
        try {
            const r = await fetch('/api/lollipop', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ n }),
                cache: 'no-store',
            });
            const b = r.ok ? ((await r.json()) as { count?: number }) : null;
            if (b && typeof b.count === 'number') setCount(b.count + pending.current);
            else if (r.status !== 429) pending.current += n;
        } catch {
            pending.current += n;
        }
        if (pending.current > 0) timer.current = window.setTimeout(send, SEND_AFTER);
    };

    const give = () => {
        pending.current += 1;
        setCount(c => (c ?? 0) + 1);
        setPop(p => p + 1);
        sparkleFrom(button.current);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(send, SEND_AFTER);
    };

    const shown = count ?? 0;

    return (
        <div className="flex items-center justify-center gap-3 py-2">
            <button
                ref={button}
                type="button"
                onClick={give}
                aria-label={tr('Give {0} a lollipop', { 0: xunxunName() })}
                className="lollipop-button tap-target grid place-items-center size-12 rounded-[15px] border-[1.5px] border-[var(--accent-ink)] bg-[var(--accent-subtle)] text-[var(--accent-ink)] transition-transform active:scale-90"
            >
                <span key={pop} className={pop ? 'lollipop-pop' : undefined}>
                    <LollipopIcon size={26} strokeWidth={1.75} />
                </span>
            </button>
            <span
                className={`text-xl font-medium tabular-nums text-[var(--accent-ink)] min-w-[3ch] transition-opacity ${count === null ? 'opacity-0' : ''}`}
                role="status"
                aria-label={tr('{0} lollipops', { 0: shown })}
            >
                <Odometer value={shown} decimals={0} places={String(shown).length} />
            </span>
        </div>
    );
}
