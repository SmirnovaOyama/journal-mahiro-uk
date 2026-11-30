import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { tr } from '../lib/i18n';
import { reloadForUpdate, useUpdateDue } from '../lib/update';
import { Retry } from './icons';

/* The site has been updated while this page of it was open (lib/update.ts):
   it has to be reloaded before it's used any further. Nothing closes this
   but the button, and the page behind it can't be reached meanwhile. It
   only comes up when nothing typed would be lost. */

export function UpdatePrompt() {
    const due = useUpdateDue();
    const [going, setGoing] = useState(false);
    const box = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!due) return;
        const root = document.getElementById('root');
        root?.setAttribute('inert', '');
        // The dialog itself, not its button, so no focus ring shows until Tab.
        box.current?.focus();
        // Escape and the like close nothing here.
        const keep = (e: KeyboardEvent) => {
            if (e.key === 'Escape') e.preventDefault();
        };
        window.addEventListener('keydown', keep, true);
        return () => {
            root?.removeAttribute('inert');
            window.removeEventListener('keydown', keep, true);
        };
    }, [due]);

    if (!due) return null;
    const reload = () => {
        setGoing(true);
        void reloadForUpdate();
    };

    return createPortal(
        <div
            className="fixed inset-0 z-[70] outline-none grid place-items-center bg-[var(--scrim)] px-6 font-sans text-[var(--text)] backdrop-blur-[var(--blur-scrim)]"
            ref={box}
            tabIndex={-1}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="update-title"
            aria-describedby="update-body"
        >
            <div className="w-full max-w-[var(--modal-width)] rounded-[1.75rem] bg-[var(--surface)] p-6 shadow-[var(--shadow-lg)]">
                <span className="grid size-11 place-items-center rounded-full bg-[var(--accent-subtle)] text-[var(--on-accent-subtle)]">
                    <Retry size={22} />
                </span>
                <h2 id="update-title" className="mt-4 font-display text-[1.5rem] font-semibold leading-tight tracking-[-0.02em]">
                    {tr('The site has been updated')}
                </h2>
                <p id="update-body" className="mt-2 text-[0.9375rem] leading-relaxed text-[var(--text-muted)]">
                    {tr('Reload it to keep going. Your journal is kept on this device, and reloading won’t lose it.')}
                </p>
                <button type="button" onClick={reload} disabled={going} className="btn-primary mt-6 w-full disabled:opacity-60">
                    {going ? tr('Reloading…') : tr('Reload')}
                </button>
            </div>
        </div>,
        document.body,
    );
}
