import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { tr } from '../lib/i18n';
import { reloadForUpdate, useUpdateDue } from '../lib/update';
import Doodle from './Doodle';
import { Check } from './icons';

/* The site has been updated while this page of it was open (lib/update.ts):
   it has to be reloaded before it's used any further. Nothing closes this
   but the button, and the page behind it can't be reached meanwhile. It
   only comes up when nothing typed would be lost. */

export function UpdatePrompt() {
    const due = useUpdateDue();
    const [going, setGoing] = useState(false);
    // On for the frame after it's drawn, so its words rise in as the
    // introduction's do.
    const [shown, setShown] = useState(false);
    const box = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!due) return;
        const root = document.getElementById('root');
        root?.setAttribute('inert', '');
        // The dialog itself, not its button, so no focus ring shows until Tab.
        box.current?.focus();
        const frame = requestAnimationFrame(() => setShown(true));
        // Escape and the like close nothing here.
        const keep = (e: KeyboardEvent) => {
            if (e.key === 'Escape') e.preventDefault();
        };
        window.addEventListener('keydown', keep, true);
        return () => {
            cancelAnimationFrame(frame);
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
            ref={box}
            tabIndex={-1}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="update-title"
            aria-describedby="update-body"
            className="fixed inset-0 z-[70] flex h-[100dvh] w-full select-none flex-col bg-[var(--bg)] font-sans text-[var(--text)] outline-none"
        >
            <div className="mx-auto flex w-full max-w-lg shrink-0 items-center gap-2.5 px-6 pt-[calc(0.875rem+env(safe-area-inset-top,0px))]">
                <img src="/logo.png" alt="" width={30} height={30} className="size-[30px] rounded-[8px]" />
                <span className="font-display text-[1.25rem] leading-none tracking-[-0.015em]">
                    <span className="font-normal text-[var(--text)]">{'Oyama'}</span>{' '}
                    <span className="font-light text-[var(--text-muted)]">{'Journal'}</span>
                </span>
            </div>

            {/* Drawn as the introduction draws a screen (pages/Onboarding.tsx):
                the stage, the words under it, the button at the foot. */}
            <div className="flex min-h-0 flex-1 flex-col justify-center">
                <section className="ob-screen mx-auto flex w-full max-w-lg flex-1 max-h-[40rem] flex-col px-6 pt-5" data-active={shown}>
                    <div className="ob-stage relative grid min-h-[15rem] flex-1 max-h-[24rem] place-items-center overflow-hidden rounded-[1.75rem] bg-[var(--surface-muted)] px-6 py-6">
                        <div className="flex w-full max-w-[20rem] flex-col items-center">
                            <span className="ob-pop">
                                <Doodle name="notebook" size={5.5} />
                            </span>
                            <ul className="mt-5 flex w-full flex-col gap-2.5">
                                {[tr('Your journal stays on this device'), tr('Saved items and settings stay too'), tr('Takes a moment')].map(t => (
                                    <li key={t} className="flex items-center gap-2.5 text-sm text-[var(--text)]">
                                        <span className="grid size-5 shrink-0 place-items-center rounded-full bg-[var(--accent-subtle)] text-[var(--accent-ink)]">
                                            <Check size={13} strokeWidth={2.4} />
                                        </span>
                                        {t}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                    <div className="pt-7 pb-4">
                        <p className="ob-rise text-sm font-semibold text-[var(--accent-ink)]" style={{ '--i': 0 } as CSSProperties}>
                            {tr('Update')}
                        </p>
                        <h1 id="update-title" className="ob-rise mt-2 font-display text-[2.125rem] font-semibold leading-[1.08] tracking-[-0.03em]" style={{ '--i': 1 } as CSSProperties}>
                            {tr('A new version is here.')}
                        </h1>
                        <p id="update-body" className="ob-rise mt-3 text-[0.9375rem] leading-relaxed text-[var(--text-muted)]" style={{ '--i': 2 } as CSSProperties}>
                            {tr('The site was updated while this page was open. Reload to carry on with the new version.')}
                        </p>
                    </div>
                </section>

                <div className="mx-auto w-full max-w-lg shrink-0 px-6 pt-2 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]">
                    <button type="button" onClick={reload} disabled={going} className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-50">
                        {going ? tr('Reloading…') : tr('Reload')}
                    </button>
                </div>
            </div>
        </div>,
        document.body,
    );
}
