import { useSyncExternalStore } from 'react';

/* How the journal's log is shown: as the list of its sessions, newest
   first, as a calendar of the months they fall in
   (components/JournalCalendar.tsx), or on a map (components/SessionViews.tsx),
   chosen above the log (pages/Journal.tsx). A look, kept on this device like
   the session marks' (lib/session-mark.ts); only a look other than the first
   is stored. */

export type JournalLook = 'list' | 'calendar' | 'map';

/** What the log is shown as until the other look is chosen. */
const FIRST: JournalLook = 'list';

// Under journal., as the journal's other settings on this device are, so
// erasing everything on this device clears it too (lib/kv.ts, wipeDevice).
const KEY = 'journal.look.v1';
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
    listeners.add(fn);
    return () => {
        listeners.delete(fn);
    };
};

// Chosen where the device won't keep it (private mode): it lasts as long as the page.
let kept: JournalLook | null = null;

function read(): JournalLook {
    if (kept) return kept;
    try {
        const look = localStorage.getItem(KEY);
        return look === 'list' || look === 'calendar' || look === 'map' ? look : FIRST;
    } catch {
        return FIRST;
    }
}

export function setJournalLook(look: JournalLook) {
    try {
        if (look === FIRST) localStorage.removeItem(KEY);
        else localStorage.setItem(KEY, look);
        kept = null;
    } catch {
        kept = look;
    }
    listeners.forEach(fn => fn());
}

export function useJournalLook(): JournalLook {
    return useSyncExternalStore(subscribe, read, () => FIRST);
}
