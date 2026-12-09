import { useLayoutEffect, useRef } from 'react';

/* Changing the language draws the whole app again (App keys it by the
   language), so every <img> in it is a new element. A new element paints
   its picture a frame or two late, even from the cache, and the logo
   blinks. These pictures are one element each, made once and moved into
   whichever page draws them next, so they never leave the screen. */
const kept = new Map<string, HTMLImageElement>();

type Props = {
    /** One per place on the screen: two places drawn at once need two ids. */
    id: string;
    src: string;
    width: number;
    height: number;
    className?: string;
};

export default function KeptImage({ id, src, width, height, className = '' }: Props) {
    const box = useRef<HTMLSpanElement>(null);
    useLayoutEffect(() => {
        let img = kept.get(id);
        if (!img) {
            img = document.createElement('img');
            img.alt = '';
            img.decoding = 'sync';
            kept.set(id, img);
        }
        if (img.getAttribute('src') !== src) img.src = src;
        img.width = width;
        img.height = height;
        img.className = className;
        box.current?.appendChild(img);
    }, [id, src, width, height, className]);
    return <span ref={box} className="contents" />;
}
