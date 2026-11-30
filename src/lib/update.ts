import { useEffect, useSyncExternalStore } from 'react';

/* A new version of the site, deployed while a page of the old one is open.
   The build names itself (vite.config.ts writes the same name into the
   script as __BUILD__ and into /version.json beside it), and the page asks
   the server for /version.json now and then: when it comes back, when the
   connection does, and every few minutes while it's in front. A name that
   isn't this page's own means the site has changed under it, and the page
   has to be reloaded before it's used any further (components/UpdatePrompt).

   What's typed and not yet saved isn't lost to it: the prompt waits while a
   dose or a product is being written (useUpdateHeld, in their forms) and
   while a field with something typed in it has the focus. Whatever has been
   saved is in the browser's own storage, which a reload leaves as it is.

   Only on the built site: the dev server has no /version.json. */

declare const __BUILD__: string | undefined;
/** This page's own build. */
export const BUILD = typeof __BUILD__ === 'string' ? __BUILD__ : 'dev';

/** How often the server is asked while the page is in front. */
const EVERY = 5 * 60_000;
/** The least time between two asks, however many reasons come at once. */
const GAP = 30_000;

let newer = false;
let holds = 0;
let typing = false;
const subs = new Set<() => void>();
const notify = () => subs.forEach(f => f());

let asked = 0;
async function check(force = false) {
    if (newer || !navigator.onLine) return;
    const now = Date.now();
    if (!force && now - asked < GAP) return;
    asked = now;
    try {
        const res = await fetch(`/version.json?t=${now}`, { cache: 'no-store' });
        if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) return;
        const { build } = (await res.json()) as { build?: unknown };
        if (typeof build === 'string' && build && build !== BUILD) {
            newer = true;
            notify();
        }
    } catch {
        /* offline or in between: asked again later */
    }
}

/** A field that holds something the reader typed and hasn't saved. */
function isTyping(el: Element | null) {
    if (!el) return false;
    if (el instanceof HTMLTextAreaElement) return !!el.value.trim();
    if (el instanceof HTMLInputElement) {
        if (['button', 'checkbox', 'radio', 'range', 'submit', 'reset', 'file', 'color'].includes(el.type)) return false;
        return !!el.value.trim();
    }
    return el instanceof HTMLElement && el.isContentEditable && !!el.textContent?.trim();
}

function watchTyping() {
    const look = () => {
        const now = isTyping(document.activeElement);
        if (now !== typing) {
            typing = now;
            notify();
        }
    };
    document.addEventListener('focusin', look);
    document.addEventListener('input', look);
    // The focus has left by the time focusout is heard only after it.
    document.addEventListener('focusout', () => setTimeout(look, 0));
}

export function startUpdateCheck() {
    if (!import.meta.env.PROD) return;
    watchTyping();
    // A first ask once the page has settled: it may have come from a cache.
    window.setTimeout(() => void check(true), 3000);
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void check();
    });
    window.addEventListener('focus', () => void check());
    window.addEventListener('online', () => void check(true));
    window.setInterval(() => {
        if (document.visibilityState === 'visible') void check();
    }, EVERY);
}

/** Holds the prompt back for as long as the component calling it is on the
 *  page: a form with what's being logged in it. */
export function useUpdateHeld() {
    useEffect(() => {
        holds++;
        notify();
        return () => {
            holds--;
            notify();
        };
    }, []);
}

const subscribe = (f: () => void) => {
    subs.add(f);
    return () => {
        subs.delete(f);
    };
};
/** Whether the page must be reloaded now: there's a newer build, and
 *  nothing typed would be lost to it. */
const shown = () => newer && holds === 0 && !typing;
export const useUpdateDue = () => useSyncExternalStore(subscribe, shown, () => false);

/** The newer build, from the server rather than any kept copy. */
export async function reloadForUpdate() {
    try {
        const reg = await navigator.serviceWorker?.getRegistration();
        await Promise.race([reg?.update(), new Promise(done => setTimeout(done, 1500))]);
    } catch {
        /* reloaded all the same */
    }
    location.reload();
}

