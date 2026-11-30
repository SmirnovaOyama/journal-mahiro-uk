import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { toast } from '../lib/eggs';
import { useFeature } from '../lib/features';
import { tr } from '../lib/i18n';
import type { NightPicture as Picture, PictureStyle } from '../lib/picture';
import { ImagePlus } from './icons';
import { headerAction } from './PageHeader';
import { WaitMark } from './Waiting';

/* A night in the journal saved as a picture (lib/picture.ts), in one tap:
   on a phone the share sheet opens with it (to keep it in Photos or send
   it), elsewhere it is saved as a file.

   A phone shares a file only straight from a tap, and drawing takes a
   moment, so the picture is drawn ahead, quietly, once the page has been
   open a little while and again whenever what it shows changes. A tap
   before it's ready draws it then; if the phone won't share after the
   wait, the picture is saved instead. */

/** Whether pictures are on (Settings, Features). */
export const usePictures = () => useFeature('picture');

/* How the night is drawn: along a line, as the session chart draws it (the
   default), or round a dial. Chosen once in Settings, Features, under the
   switch, and kept on this device, so the button stays one tap. */
const STYLE_KEY = 'journal.picture-style.v1';
const readStyle = (): PictureStyle => {
    try {
        const kept = localStorage.getItem(STYLE_KEY);
        return kept === 'dial' ? kept : 'lines';
    } catch {
        return 'lines';
    }
};
let style = readStyle();
const styleSubs = new Set<() => void>();
export function setPictureStyle(next: PictureStyle) {
    style = next;
    try {
        localStorage.setItem(STYLE_KEY, next);
    } catch {
        /* for this visit only */
    }
    styleSubs.forEach(f => f());
}
export const usePictureStyle = () =>
    useSyncExternalStore(
        f => {
            styleSubs.add(f);
            return () => {
                styleSubs.delete(f);
            };
        },
        () => style,
    );

/* What's on the picture, and its colours: chosen in Settings, Features,
   under the style, and kept on this device as the style is. Everything is
   on until turned off; the colours follow the app unless set. */
export const PICTURE_PARTS = ['title', 'chart', 'structures', 'doses', 'times', 'mixes', 'rating'] as const;
export type PicturePart = (typeof PICTURE_PARTS)[number];
export type PictureTheme = 'app' | 'light' | 'dark';
export interface PictureLook {
    off: PicturePart[];
    theme: PictureTheme;
}
const LOOK_KEY = 'journal.picture-look.v1';
const readLook = (): PictureLook => {
    try {
        const kept = JSON.parse(localStorage.getItem(LOOK_KEY) ?? '{}') as Partial<PictureLook>;
        return {
            off: Array.isArray(kept.off) ? kept.off.filter((k): k is PicturePart => (PICTURE_PARTS as readonly string[]).includes(k)) : [],
            theme: kept.theme === 'light' || kept.theme === 'dark' ? kept.theme : 'app',
        };
    } catch {
        return { off: [], theme: 'app' };
    }
};
let look = readLook();
export function setPictureLook(next: Partial<PictureLook>) {
    look = { ...look, ...next };
    try {
        localStorage.setItem(LOOK_KEY, JSON.stringify(look));
    } catch {
        /* for this visit only */
    }
    styleSubs.forEach(f => f());
}
export const usePictureLook = () =>
    useSyncExternalStore(
        f => {
            styleSubs.add(f);
            return () => {
                styleSubs.delete(f);
            };
        },
        () => look,
    );

/** A picture with what's turned off taken out, in the colours chosen. */
export function withLook(p: Picture, l: PictureLook): Picture {
    const off = new Set(l.off);
    return {
        ...p,
        title: off.has('title') ? undefined : p.title,
        chart: !off.has('chart'),
        structures: !off.has('structures'),
        doses: off.has('doses') ? p.doses.map(d => ({ ...d, detail: '' })) : p.doses,
        substances: p.substances.map(s => ({ ...s, doses: off.has('doses') ? [] : s.doses, words: off.has('times') ? undefined : s.words })),
        words: off.has('times') ? undefined : p.words,
        pairs: off.has('mixes') ? undefined : p.pairs,
        rating: off.has('rating') ? undefined : p.rating,
        theme: l.theme === 'app' ? p.theme : l.theme,
    };
}

async function drawn(make: () => Picture): Promise<File> {
    const picture = make();
    const { draw } = await import('../lib/picture');
    const blob = await draw(picture);
    return new File([blob], `${picture.file}.png`, { type: 'image/png' });
}

function save(file: File) {
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    document.body.append(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
    toast(tr('Image saved.'));
}

/** Shared on a phone that can, saved anywhere else. Called straight from
 *  the tap: the share is asked for before anything is awaited. */
async function handOver(file: File) {
    const phone = window.matchMedia('(pointer: coarse)').matches;
    if (phone && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        try {
            await navigator.share({ files: [file] });
            return;
        } catch (e) {
            if ((e as Error).name === 'AbortError') return;
        }
    }
    save(file);
}

/** The header action. `signature` changes whenever the picture would. */
export function SavePicture({ make, signature }: { make: () => Picture; signature: string }) {
    const [busy, setBusy] = useState(false);
    const ready = useRef<{ signature: string; file: File } | null>(null);
    const latest = useRef(make);
    latest.current = make;

    useEffect(() => {
        let live = true;
        const t = window.setTimeout(() => {
            drawn(() => latest.current())
                .then(file => {
                    if (live) ready.current = { signature, file };
                })
                .catch(() => {});
        }, 1200);
        return () => {
            live = false;
            window.clearTimeout(t);
        };
    }, [signature]);

    const onClick = () => {
        if (busy) return;
        if (ready.current?.signature === signature) return void handOver(ready.current.file);
        setBusy(true);
        drawn(() => latest.current())
            .then(file => {
                ready.current = { signature, file };
                return handOver(file);
            })
            .catch(() => toast(tr('Couldn’t create the image.')))
            .finally(() => setBusy(false));
    };

    return (
        <button
            type="button"
            className={`${headerAction} tap-target max-sm:w-9 max-sm:justify-center max-sm:px-0`}
            aria-label={tr('Save as image')}
            aria-busy={busy}
            onClick={onClick}
        >
            {busy ? <WaitMark size={18} /> : <ImagePlus size={18} />}
            <span className="max-sm:hidden">{tr('Save as image')}</span>
        </button>
    );
}
