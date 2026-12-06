import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import Doodle, { type DoodleName } from './Doodle';
import LevelRail from './LevelRail';
import { ChevronLeft } from './icons';
import { tr } from '../lib/i18n';
import type { HrtMode } from '../lib/hrtData';

/* The introduction to HRT, shown once when the feature has been turned on
   and its tab is first opened. Laid out as the site's own introduction
   (pages/Onboarding.tsx): a stage, a kicker, a title and a few words, a
   bar of steps and Next. It asks one thing, which kind of HRT, and ends on
   the two ways to begin: writing down a plan, or bringing the records over
   from Oyama's HRT Tracker. */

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
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[20rem]" aria-hidden="true">
            <rect x={0} y={44} width={W} height={38} rx={4} fill="var(--accent)" opacity={0.1} />
            <line x1={0} x2={W} y1={H - 14} y2={H - 14} className="tl-grid" />
            <path d={CURVE} fill="none" stroke="var(--accent)" strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round" pathLength={1} className="hrt-intro-draw" />
            {[0, 1, 2, 3].map(k => (
                <circle key={k} cx={(k / 4) * W + 3} cy={H - 14} r={3.5} fill="var(--bg)" stroke="var(--accent)" strokeWidth={2} />
            ))}
        </svg>
    );
}

function ModeStage({ mode, onChange }: { mode: HrtMode; onChange: (m: HrtMode) => void }) {
    const card = (id: HrtMode, title: string, sub: string, doodle: 'oral' | 'injection') => {
        const sel = mode === id;
        return (
            <button
                type="button"
                aria-pressed={sel}
                onClick={() => onChange(id)}
                className={`flex w-full items-center gap-4 rounded-[1.25rem] bg-[var(--bg)] px-4 py-4 text-start outline-offset-0 ${sel ? 'outline-2 outline-[var(--accent)]' : 'outline-1 outline-[var(--border)]'}`}
                style={{ outlineStyle: 'solid' }}
            >
                <Doodle name={doodle as DoodleName} size={2.75} asleep={!sel} />
                <span className="min-w-0">
                    <span className={`block text-base font-semibold ${sel ? 'text-[var(--accent-ink)]' : 'text-[var(--text)]'}`}>{title}</span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-[var(--text-muted)]">{sub}</span>
                </span>
            </button>
        );
    };
    return (
        <div className="flex w-full max-w-[22rem] flex-col gap-3">
            {card('transfem', tr('Feminizing'), tr('Estradiol by injection, tablet, under the tongue, gel or patch, with cyproterone and other anti-androgens.'), 'oral')}
            {card('transmasc', tr('Masculinizing'), tr('Testosterone by injection (cypionate, enanthate, undecanoate), gel or patch.'), 'injection')}
        </div>
    );
}

function EstimateStage({ mode }: { mode: HrtMode }) {
    const masc = mode === 'transmasc';
    return (
        <div className="w-full max-w-[20rem]">
            <p className="text-xs font-medium text-[var(--text-muted)]">{masc ? tr('Estimated total testosterone') : tr('Estimated estradiol')}</p>
            <p className="mt-1 flex items-baseline gap-2">
                <span className="text-[44px] font-light leading-none tracking-tight tabular-nums text-[var(--text)]">{masc ? '512' : '148.6'}</span>
                <span className="text-sm text-[var(--text-muted)]">{masc ? 'ng/dL' : 'pg/mL'}</span>
            </p>
            <div className="mt-8">
                <LevelRail
                    value={masc ? 512 : 148.6}
                    band={masc ? { low: 300, high: 1000 } : { low: 100, high: 200 }}
                    domain={masc ? [30, 3000] : [10, 1000]}
                    label={masc ? tr('In male range') : tr('In GAHT target range')}
                    tone="text-[var(--accent-ink)]"
                />
            </div>
        </div>
    );
}

function StartStage() {
    return (
        <div className="flex items-end gap-5">
            <Doodle name="notebook" size={5} />
            <Doodle name="vial" size={4} />
            <Doodle name="chart" size={5} />
        </div>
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
    const [step, setStep] = useState(0);
    const screens: { kicker: string; title: string; body: ReactNode; stage: ReactNode }[] = [
        {
            kicker: tr('HRT'),
            title: tr('See the level your doses make'),
            body: tr('Log each dose and the journal draws the hormone level it gives, hour by hour, on the model of Oyama’s HRT Tracker.'),
            stage: <CurveStage />,
        },
        {
            kicker: tr('Your HRT'),
            title: tr('Which HRT is it?'),
            body: tr('It decides which medicines are offered and which hormone is drawn. You can change it any time at the top of the page.'),
            stage: <ModeStage mode={mode} onChange={onMode} />,
        },
        {
            kicker: tr('An estimate'),
            title: tr('A model, not a blood test'),
            body: tr('The number is worked out from your doses and can be far from your real level. Add blood test results and it is fitted to you. It is not medical advice: don’t start, stop or change a medicine by it alone.'),
            stage: <EstimateStage mode={mode} />,
        },
        {
            kicker: tr('Start'),
            title: tr('Write down what you take'),
            body: tr('A plan puts each day’s doses on the page to log with one press. It is kept with your journal, on this device and, encrypted, in your account if you sync.'),
            stage: <StartStage />,
        },
    ];
    const last = screens.length - 1;
    const go = (n: number) => setStep(Math.max(0, Math.min(last, n)));
    useEffect(() => {
        const on = (e: KeyboardEvent) => {
            if (e.key === 'ArrowRight') go(step + 1);
            else if (e.key === 'ArrowLeft') go(step - 1);
            else if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', on);
        return () => window.removeEventListener('keydown', on);
    });

    // On the body: the page it is opened from slides, and a thing fixed inside it would slide too.
    return createPortal(
        <div role="dialog" aria-modal="true" aria-label={tr('About HRT in the journal')} className="fixed inset-0 z-50 flex h-[100dvh] w-full flex-col bg-[var(--bg)] font-sans text-[var(--text)]">
            <div className="mx-auto flex w-full max-w-lg shrink-0 items-center justify-between px-6 pt-[calc(0.875rem+env(safe-area-inset-top,0px))]">
                <span className="font-display text-[1.25rem] leading-none tracking-[-0.015em]">
                    <span className="font-normal text-[var(--text)]">{'Oyama'}</span> <span className="font-light text-[var(--text-muted)]">{'HRT'}</span>
                </span>
                <button type="button" className="link-button text-sm" onClick={onClose}>
                    {tr('Skip')}
                </button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col justify-center">
                <div className="relative mx-auto w-full max-w-lg flex-1 max-h-[40rem] overflow-hidden">
                    <div className="flex h-full" style={{ transform: `translate3d(${-step * 100}%, 0, 0)`, transition: 'transform 560ms cubic-bezier(0.22, 0.9, 0.24, 1)' }}>
                        {screens.map((s, k) => (
                            <section key={s.kicker} className="ob-screen flex h-full w-full shrink-0 flex-col px-6 pt-5" data-active={k === step} aria-hidden={k !== step} {...(k === step ? {} : { inert: '' })}>
                                <div className="ob-stage relative grid min-h-[15rem] flex-1 max-h-[24rem] place-items-center overflow-hidden rounded-[1.75rem] bg-[var(--surface-muted)] px-6 py-6">
                                    {k === step || Math.abs(k - step) === 1 ? s.stage : null}
                                </div>
                                <div className="pt-7 pb-4">
                                    <p className="ob-rise text-sm font-semibold text-[var(--accent-ink)]" style={{ '--i': 0 } as CSSProperties}>
                                        {s.kicker}
                                    </p>
                                    <h1 className="ob-rise mt-2 font-display text-[2.125rem] font-semibold leading-[1.08] tracking-[-0.03em]" style={{ '--i': 1 } as CSSProperties}>
                                        {s.title}
                                    </h1>
                                    <p className="ob-rise mt-3 text-[0.9375rem] leading-relaxed text-[var(--text-muted)]" style={{ '--i': 2 } as CSSProperties}>
                                        {s.body}
                                    </p>
                                </div>
                            </section>
                        ))}
                    </div>
                </div>
                <div className="mx-auto w-full max-w-lg shrink-0 px-6 pt-2 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]">
                    <div className="mb-4 flex gap-1.5" aria-hidden="true">
                        {screens.map((s, k) => (
                            <button key={s.kicker} type="button" tabIndex={-1} onClick={() => go(k)} className="h-1 flex-1 overflow-hidden rounded-full bg-[var(--border)]">
                                <span className="block h-full rounded-full bg-[var(--accent)] transition-[width] duration-500 ease-out" style={{ width: k <= step ? '100%' : '0%' }} />
                            </button>
                        ))}
                    </div>
                    <p className="sr-only" aria-live="polite">
                        {tr('Step {0} of {1}', { 0: step + 1, 1: screens.length })}
                    </p>
                    <div className="flex items-center gap-3">
                        {step > 0 && (
                            <button type="button" onClick={() => go(step - 1)} className="btn-secondary !px-3" aria-label={tr('Back')}>
                                <ChevronLeft size={18} />
                            </button>
                        )}
                        {step < last ? (
                            <button type="button" onClick={() => go(step + 1)} className="btn-primary flex-1">
                                {tr('Next')}
                            </button>
                        ) : (
                            <button type="button" onClick={onPlan} className="btn-primary flex-1">
                                {tr('Write down your plan')}
                            </button>
                        )}
                    </div>
                    {step === last && (
                        <button type="button" className="link-button mt-4 w-full text-center text-sm" onClick={onImport}>
                            {tr('Import from Oyama’s HRT Tracker')}
                        </button>
                    )}
                </div>
            </div>
        </div>,
        document.body,
    );
}
