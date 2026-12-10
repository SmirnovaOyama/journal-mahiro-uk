import { isInstalled } from './installed';

/* From the Home Screen on an iPad (iPadOS 26), the page could be left
   pushed down after a rotation, the keyboard closing or a bounce at the
   top: an empty band over the app, its foot cut off, until it was closed.
   The document never needs to scroll here (index.css pins the body), so
   whenever the screen settles, put it back at the top. */
export function pinViewport() {
    if (!isInstalled()) return;
    // While someone types, iOS moves the page to keep the field above the
    // keyboard: leave that alone, and settle once the field lets go.
    const typing = () => {
        const a = document.activeElement as HTMLElement | null;
        return !!a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
    };
    const settle = () => {
        if (typing()) return;
        if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
        const se = document.scrollingElement;
        if (se && se.scrollTop) se.scrollTop = 0;
    };
    // Again a moment later: iOS finishes moving the window after the event.
    const soon = () => {
        settle();
        requestAnimationFrame(settle);
        setTimeout(settle, 350);
    };
    window.addEventListener('resize', soon);
    window.addEventListener('orientationchange', soon);
    window.addEventListener('pageshow', soon);
    window.addEventListener('scroll', settle, { passive: true });
    window.visualViewport?.addEventListener('resize', soon);
    document.addEventListener('focusout', () => setTimeout(soon, 0));
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') soon();
    });
    soon();
}
