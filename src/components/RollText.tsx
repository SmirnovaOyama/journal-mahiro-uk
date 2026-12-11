import { useId, useLayoutEffect, useRef, useState } from 'react';
import { bump, bumpRate } from './Odometer';

/* A line of text that rolls, like the Odometer's digits, when it changes:
   the old line goes out one way and the new one comes in after it, up when
   `dir` is 1 and down when it is -1, with a vertical blur while it moves
   fast and a small bounce as it lands. The window fades out at top and
   bottom past the text, so the blur thins away softly. Drawn by writing to
   the DOM each frame. */

const MS = 560;
const PAD_Y = 0.6; // em past the line, top and bottom, for the text to fade through
const BOUNCE = 0.08; // of a step: how far the line runs past before it settles
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeOutRate = (t: number) => 3 * (1 - t) ** 2;

export function RollText({ text, dir, className }: { text: string; dir: 1 | -1; className?: string }) {
    const id = useId().replace(/:/g, '');
    // The line on its way out, and a count that starts a roll each change.
    const [roll, setRoll] = useState<{ n: number; from: string; dir: 1 | -1 } | null>(null);
    const seen = useRef(text);
    const wrap = useRef<HTMLSpanElement>(null);
    const a = useRef<HTMLSpanElement>(null); // the new line
    const b = useRef<HTMLSpanElement>(null); // the old one
    const blur = useRef<SVGFEGaussianBlurElement>(null);
    const raf = useRef(0);

    useLayoutEffect(() => {
        if (text === seen.current) return;
        const from = seen.current;
        seen.current = text;
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
        setRoll(r => ({ n: (r?.n ?? 0) + 1, from, dir }));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [text]);

    useLayoutEffect(() => {
        if (!roll || !a.current || !b.current || !wrap.current) return;
        const step = 1 + 2 * PAD_Y; // em between the two lines
        const em = parseFloat(getComputedStyle(wrap.current).fontSize) || 14;
        const d = roll.dir;
        // The window goes from the old line's width to the new one's on the
        // same easing, so whatever follows the text (a unit, a value) slides
        // over rather than jumping.
        const w0 = b.current.getBoundingClientRect().width;
        const w1 = a.current.getBoundingClientRect().width;
        const start = performance.now();
        cancelAnimationFrame(raf.current);
        const frame = (now: number) => {
            if (!a.current || !b.current || !wrap.current) return;
            const t = Math.min(1, Math.max(0, (now - start) / MS));
            // The new line comes up from below on the way up, down from above on the way down.
            const y = (1 - easeOut(t) - BOUNCE * bump(t)) * step * d;
            wrap.current.style.width = t >= 1 ? '' : `${(w0 + (w1 - w0) * easeOut(t)).toFixed(2)}px`;
            a.current.style.transform = `translate3d(0, ${y.toFixed(4)}em, 0)`;
            b.current.style.transform = `translate3d(0, ${(y - step * d).toFixed(4)}em, 0)`;
            const perFrame = (Math.abs(easeOutRate(t) + BOUNCE * bumpRate(t)) / MS) * step * em * 16.7;
            const s = t >= 1 ? 0 : Math.min(Math.max(1.4, em * 0.08), perFrame * 0.16);
            blur.current?.setAttribute('stdDeviation', `0 ${s.toFixed(2)}`);
            wrap.current.style.filter = s > 0.06 ? `url(#${id})` : '';
            if (t < 1) raf.current = requestAnimationFrame(frame);
            else {
                raf.current = 0;
                a.current.style.transform = '';
                setRoll(null);
            }
        };
        frame(start);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [roll?.n]);

    useLayoutEffect(() => () => cancelAnimationFrame(raf.current), []);

    return (
        <span className={`roll ${className ?? ''}`} aria-live="polite">
            <svg width="0" height="0" aria-hidden="true" className="odo-defs">
                <filter id={id} x="0" y="-20%" width="100%" height="140%">
                    <feGaussianBlur ref={blur} stdDeviation="0 0" />
                </filter>
            </svg>
            <span ref={wrap} className="roll-window">
                <span ref={a} className="roll-line">
                    {text}
                </span>
                {roll && (
                    <span ref={b} className="roll-line" aria-hidden="true">
                        {roll.from}
                    </span>
                )}
            </span>
        </span>
    );
}
