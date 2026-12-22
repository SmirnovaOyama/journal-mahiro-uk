import { useSyncExternalStore } from 'react';

/* What is drawn under a session's curves: its stages as the four seasons,
   each in lines of its own; the plain wash; or nothing. With it, whether
   each season's lines are in its own colour rather than the curve's. A
   look, kept on this device like the theme, as the Android app keeps it. */

export type CurveShade = 'seasons' | 'plain' | 'none';

const KEY = 'app-curve-shade';
const COLOURFUL_KEY = 'app-curve-shade-colourful';
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
    listeners.add(fn);
    return () => {
        listeners.delete(fn);
    };
};

function stored(key: string): string | null {
    try {
        return localStorage.getItem(key);
    } catch {
        return null;
    }
}

/** Keeps a choice, or forgets it when it's the one things begin with. */
function keep(key: string, value: string | null) {
    try {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
    } catch {
        /* storage closed off: nothing to keep it in */
    }
    listeners.forEach(fn => fn());
}

function readShade(): CurveShade {
    const v = stored(KEY);
    return v === 'plain' || v === 'none' ? v : 'seasons';
}
const readColourful = () => stored(COLOURFUL_KEY) === '1';

export const setCurveShade = (shade: CurveShade) => keep(KEY, shade === 'seasons' ? null : shade);
export const setCurveColourful = (on: boolean) => keep(COLOURFUL_KEY, on ? '1' : null);

export function useCurveShade(): { shade: CurveShade; colourful: boolean } {
    const shade = useSyncExternalStore(subscribe, readShade, () => 'seasons' as const);
    const colourful = useSyncExternalStore(subscribe, readColourful, () => false);
    return { shade, colourful };
}
