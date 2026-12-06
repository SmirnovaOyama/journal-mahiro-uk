import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Check } from './icons';
import { tr } from '../lib/i18n';
import type { HrtMode } from '../lib/hrtData';

/* The introduction to HRT, shown once when the feature has been turned on
   and its tab is first opened. One screen and one question, which hormone,
   then the two ways to begin: writing down a plan, or bringing the records
   over from Oyama's HRT Tracker. */

const SEEN_KEY = 'journal.hrt.intro.v1';

export const hrtIntroSeen = () => {
    try {
        return localStorage.getItem(SEEN_KEY) === 'true';
    } catch {
        return true;
    }
};
export const markHrtIntroSeen = () => {
    try {
        localStorage.setItem(SEEN_KEY, 'true');
    } catch {
        /* for this visit only */
    }
};

/* One injection a week at steady state: up fast, down slow, four times. */
const KA = 9;
const KE = 1.9;
const W = 300;
const H = 120;
const one = (t: number) => Math.exp(-KE * t) / (1 - Math.exp(-KE)) - Math.exp(-KA * t) / (1 - Math.exp(-KA));
const CURVE = (() => {
    const pts: string[] = [];
    for (let i = 0; i <= 160; i++) {
        const u = (i / 160) * 4;
        pts.push(`${i ? 'L' : 'M'}${((u / 4) * W).toFixed(1)},${(H - 14 - (one(u % 1) / 0.72) * (H - 34)).toFixed(1)}`);
    }
    return pts.join(' ');
})();

function CurveStage() {
    return (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[20rem] overflow-visible" aria-hidden="true">
            <rect x={0} y={44} width={W} height={38} rx={4} fill="var(--accent)" opacity={0.1} />
            <line x1={0} x2={W} y1={H - 14} y2={H - 14} className="tl-grid" />
            <path d={CURVE} fill="none" stroke="var(--accent)" strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round" pathLength={1} className="hrt-intro-draw" />
            {[0, 1, 2, 3].map(k => (
                <circle key={k} cx={(k / 4) * W + 3} cy={H - 14} r={3.5} fill="var(--bg)" stroke="var(--accent)" strokeWidth={2} />
            ))}
        </svg>
    );
}

export function HrtIntro({
    mode,
    onMode,
    onPlan,
    onImport,
    onClose,
}: {
    mode: HrtMode;
    onMode: (m: HrtMode) => void;
    /** Done, and straight to writing down the plan. */
    onPlan: () => void;
    /** Done, and to choosing a file from the HRT Tracker. */
    onImport: () => void;
    onClose: () => void;
}) {
    useEffect(() => {
        const on = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', on);
        return () => window.removeEventListener('keydown', on);
    });
    const row = (id: HrtMode, name: string, kind: string) => {
        const sel = mode === id;
        return (
            <button type="button" role="radio" aria-checked={sel} onClick={() => onMode(id)} className="flex w-full items-center gap-3 py-3.5 text-start">
                <span className={`text-[1.0625rem] ${sel ? 'font-semibold text-[var(--text)]' : 'text-[var(--text)]'}`}>{name}</span>
                <span className="text-sm text-[var(--text-muted)]">{kind}</span>
                <span className={`ms-auto text-[var(--accent-ink)] ${sel ? '' : 'invisible'}`}>
                    <Check size={20} />
                </span>
            </button>
        );
    };

    // On the body: the page it is opened from slides, and a thing fixed inside it would slide too.
    return createPortal(
        <div role="dialog" aria-modal="true" aria-label={tr('HRT')} className="fixed inset-0 z-50 flex h-[100dvh] w-full flex-col overflow-y-auto bg-[var(--bg)] font-sans text-[var(--text)]">
            <div className="mx-auto flex w-full max-w-lg shrink-0 items-center justify-between px-6 pt-[calc(0.875rem+env(safe-area-inset-top,0px))]">
                <span className="font-display text-[1.25rem] leading-none tracking-[-0.015em]">
                    <span className="font-normal text-[var(--text)]">{'Oyama'}</span> <span className="font-light text-[var(--text-muted)]">{'HRT'}</span>
                </span>
                <button type="button" className="link-button text-sm" onClick={onClose}>
                    {tr('Skip')}
                </button>
            </div>
            <div className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-6 py-6">
                <div className="grid h-44 place-items-center rounded-[1.75rem] bg-[var(--surface-muted)] px-6">
                    <CurveStage />
                </div>
                <h1 className="mt-8 font-display text-[2rem] font-semibold leading-[1.1] tracking-[-0.03em]">{tr('Which hormone do you take?')}</h1>
                <div role="radiogroup" aria-label={tr('Which hormone do you take?')} className="mt-4 divide-y-(length:--hairline) divide-[var(--border)] border-y-(length:--hairline) border-[var(--border)]">
                    {row('transfem', tr('Estradiol'), tr('Feminizing'))}
                    {row('transmasc', tr('Testosterone'), tr('Masculinizing'))}
                </div>
                <p className="mt-4 text-sm leading-relaxed text-[var(--text-muted)]">{tr('The level drawn is an estimate from your doses, not a blood test and not medical advice.')}</p>
            </div>
            <div className="mx-auto w-full max-w-lg shrink-0 px-6 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]">
                <button type="button" onClick={onPlan} className="btn-primary w-full">
                    {tr('Write down your plan')}
                </button>
                <button type="button" className="link-button mt-4 w-full text-center text-sm" onClick={onImport}>
                    {tr('Import from Oyama’s HRT Tracker')}
                </button>
            </div>
        </div>,
        document.body,
    );
}
