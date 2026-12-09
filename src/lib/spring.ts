import { useEffect, useRef, useState } from 'react';

/* A critically damped spring from 0 to 1: off quickly, then settling slowly
   into place with no overshoot. `w` is its stiffness; at 11 it is still in
   about 0.8 s. Calls `frame` with the eased share each frame, `done` once
   it is there; returns a function that stops it. */
export function springTo(frame: (e: number) => void, w = 11): () => void {
    const start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
        const s = (t - start) / 1000;
        const rest = (1 + w * s) * Math.exp(-w * s);
        if (rest < 0.002) {
            frame(1);
            return;
        }
        frame(1 - rest);
        raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
}

export const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** A number that springs to each new value instead of jumping there. A new
 *  value mid-way carries on from wherever it is. */
export function useSpring(target: number, w = 11): number {
    const [shown, setShown] = useState(target);
    const at = useRef(shown);
    at.current = shown;
    useEffect(() => {
        const a = at.current;
        if (a === target) return;
        if (reducedMotion()) {
            setShown(target);
            return;
        }
        return springTo(e => setShown(a + (target - a) * e), w);
    }, [target, w]);
    return shown;
}
