import { useCallback, useSyncExternalStore } from 'react';

/* The site's Christmas clothes: the cats' hats and the few pixel things laid
   over the pages. They come out by themselves from 1 December to 6 January
   (Twelfth Night, when the decorations come down) and go away again without
   anyone having to remember them. Someone who would rather not see them turns
   them off in Settings; that choice is kept on this device, like the theme,
   and only lasts the season, so next December they come back once.

   Under that switch each piece can be chosen on its own: which hat the cats
   wear (or none), the lights, the snow, the tree. Those choices are kept from year to
   year, since a hat someone picked is still the hat they want next time. */

const KEY = 'app-christmas';
const PARTS_KEY = 'app-christmas-parts';

export type HatStyle = 'small' | 'slouch' | 'holly';

export interface ChristmasParts {
    hat: HatStyle | 'none';
    lights: boolean;
    snow: boolean;
    tree: boolean;
}

const DEFAULT_PARTS: ChristmasParts = { hat: 'holly', lights: true, snow: true, tree: true };
const HATS: ChristmasParts['hat'][] = ['small', 'slouch', 'holly', 'none'];

/** 1 December to 6 January, by the device's own calendar. */
export function isChristmasSeason(d: Date = new Date()): boolean {
    const m = d.getMonth();
    return m === 11 || (m === 0 && d.getDate() <= 6);
}

/** The season a date belongs to, named by the December it starts in. */
const seasonOf = (d: Date) => (d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear());

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
};

function readOff(): boolean {
    try {
        // Stored as the season it was turned off in, so the choice lapses.
        return localStorage.getItem(KEY) === `off-${seasonOf(new Date())}`;
    } catch {
        return false;
    }
}

const snapshot = () => isChristmasSeason() && !readOff();

// Cached by the stored string, so useSyncExternalStore sees the same object
// until something actually changes.
let partsRaw: string | null | undefined;
let partsCache: ChristmasParts = DEFAULT_PARTS;
function readParts(): ChristmasParts {
    let raw: string | null = null;
    try {
        raw = localStorage.getItem(PARTS_KEY);
    } catch {
        /* private mode */
    }
    if (raw === partsRaw) return partsCache;
    partsRaw = raw;
    let saved: Partial<ChristmasParts> = {};
    try {
        saved = raw ? JSON.parse(raw) : {};
    } catch {
        saved = {};
    }
    partsCache = {
        hat: HATS.includes(saved.hat as ChristmasParts['hat']) ? (saved.hat as ChristmasParts['hat']) : DEFAULT_PARTS.hat,
        lights: typeof saved.lights === 'boolean' ? saved.lights : DEFAULT_PARTS.lights,
        snow: typeof saved.snow === 'boolean' ? saved.snow : DEFAULT_PARTS.snow,
        tree: typeof saved.tree === 'boolean' ? saved.tree : DEFAULT_PARTS.tree,
    };
    return partsCache;
}

export function setChristmasParts(change: Partial<ChristmasParts>) {
    try {
        localStorage.setItem(PARTS_KEY, JSON.stringify({ ...readParts(), ...change }));
    } catch {
        /* private mode */
    }
    listeners.forEach(fn => fn());
}

export function setChristmas(on: boolean) {
    try {
        if (on) localStorage.removeItem(KEY);
        else localStorage.setItem(KEY, `off-${seasonOf(new Date())}`);
    } catch {
        /* private mode: the choice lasts as long as the page */
    }
    listeners.forEach(fn => fn());
}

/**
 * Whether the Christmas things are showing, whether it is the season at all,
 * and which pieces are chosen. `hat`, `lights` and `snow` are what to draw
 * now: each is off whenever the whole is.
 */
export function useChristmas(): {
    on: boolean;
    season: boolean;
    set: (on: boolean) => void;
    parts: ChristmasParts;
    setParts: (change: Partial<ChristmasParts>) => void;
    hat: HatStyle | null;
    lights: boolean;
    snow: boolean;
    tree: boolean;
} {
    const on = useSyncExternalStore(subscribe, snapshot, () => false);
    const parts = useSyncExternalStore(subscribe, readParts, () => DEFAULT_PARTS);
    const set = useCallback((v: boolean) => setChristmas(v), []);
    return {
        on,
        season: isChristmasSeason(),
        set,
        parts,
        setParts: setChristmasParts,
        hat: on && parts.hat !== 'none' ? parts.hat : null,
        lights: on && parts.lights,
        snow: on && parts.snow,
        tree: on && parts.tree,
    };
}
