import { useSyncExternalStore } from 'react';

/* Whether a session's mark in the journal is drawn as solid dots or as
   hollow rings: a look, kept on this device like the theme. Solid unless
   rings are chosen. */

export type MarkStyle = 'solid' | 'ring';

const KEY = 'app-session-mark';
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
    listeners.add(fn);
    return () => {
        listeners.delete(fn);
    };
};

function read(): MarkStyle {
    try {
        return localStorage.getItem(KEY) === 'ring' ? 'ring' : 'solid';
    } catch {
        return 'solid';
    }
}

export function setMarkStyle(style: MarkStyle) {
    try {
        if (style === 'solid') localStorage.removeItem(KEY);
        else localStorage.setItem(KEY, style);
    } catch {
        /* private mode: the choice lasts as long as the page */
    }
    listeners.forEach(fn => fn());
}

export function useMarkStyle(): MarkStyle {
    return useSyncExternalStore(subscribe, read, () => 'solid');
}
