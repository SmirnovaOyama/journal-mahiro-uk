import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { back } from '../lib/router';
import { tr } from '../lib/i18n';

/* A winter scene to scroll through, at /winter, drawn in pixels: one small
   canvas, every pixel set by hand from a short palette, then blown up with
   nearest-neighbour scaling. No blur, no smoothing, no in-between colours:
   gradients and fades are ordered dithering (a 4×4 Bayer matrix), and the
   torii grows by whole-number steps.

   The page is tall and the scene is held still while it scrolls (sticky),
   so the scroll only moves the time through it, 0 at the top to 1 at the end:

   0.02 → 0.3   the cloud bank on the horizon settles into a snowy peak,
                column by column, its pixels turning over in dither order;
                the clouds above part to either side;
   0.15 → 0.56  the torii on the hill comes nearer, 1×, 2×, 3× … until
                the walk passes through its opening;
   0.55 → 0.8   beyond it, a winding path and a row of small torii dither in;
   0.65 → 1     the sky turns from 天藍 to a winter dusk, pixel by pixel.

   Snow falls all the way, more of it further in, at a choppy 12 frames a
   second. With less motion asked for it stays where it is. The page
   scrolls in App's `.main-view`, not the window. */

// ── Palette ──────────────────────────────────────────────────────────────
const C = {
    sky0: '#2f7fd8',
    sky1: '#4e9fe8',
    sky2: '#7cc0f2',
    sky3: '#b4dcf7',
    sky4: '#e0f2fc',
    dusk0: '#5d63b8',
    dusk1: '#8a7fcc',
    dusk2: '#b896d6',
    dusk3: '#e6aecb',
    dusk4: '#f8d4d2',
    white: '#ffffff',
    snow1: '#e2eef9',
    snow2: '#bcd4ee',
    snow3: '#8eaed8',
    rock1: '#7f9fd0',
    rock2: '#5f7fb8',
    sun: '#fff6d8',
    red: '#e0442c',
    red2: '#a22c1f',
    ink: '#2a2238',
    pine: '#2c5466',
    pine2: '#3f7480',
};
type Key = keyof typeof C;

const rgba = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    // ImageData is little-endian RGBA in a Uint32Array: 0xAABBGGRR.
    return (0xff << 24) | ((n & 0xff) << 16) | (n & 0xff00) | (n >> 16);
};
const P = Object.fromEntries(Object.entries(C).map(([k, v]) => [k, rgba(v)])) as Record<Key, number>;

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
const bayer = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)];

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// ── Sprites ──────────────────────────────────────────────────────────────
// W snow · K ink · R red · D dark red · . clear
const SPRITE_KEYS: Record<string, Key> = { W: 'white', K: 'ink', R: 'red', D: 'red2', S: 'snow2', G: 'pine', g: 'pine2' };

/* The torii that comes near: 31 × 23, its opening's middle at (15, 15). */
const TORII = [
    '.WWWWWWWWWWWWWWWWWWWWWWWWWWWWW.',
    'KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK',
    '.KKKKKKKKKKKKKKKKKKKKKKKKKKKKK.',
    '..RRRRRRRRRRRRRRRRRRRRRRRRRRR..',
    '..DDDDDDDDDDDDDDDDDDDDDDDDDDD..',
    '....RRD.......RRD.......RRD....',
    '....RRD.......RRD.......RRD....',
    '.WWWWWWWWWWWWWWWWWWWWWWWWWWWWW.',
    '.RRRRRRRRRRRRRRRRRRRRRRRRRRRRR.',
    '.DDDDDDDDDDDDDDDDDDDDDDDDDDDDD.',
    '....RRD.................RRD....',
    '....RRD.................RRD....',
    '....RRD.................RRD....',
    '....RRD.................RRD....',
    '....RRD.................RRD....',
    '....RRD.................RRD....',
    '....RRD.................RRD....',
    '....RRD.................RRD....',
    '....RRD.................RRD....',
    '....RRD.................RRD....',
    '....RRD.................RRD....',
    '...KKKKK...............KKKKK...',
    '..SSSSSSS.............SSSSSSS..',
];
const TORII_EYE = { x: 15, y: 15 };

/* Smaller ones up the path, far to near. */
const TORII_XS = ['KKKKK', '.R.R.', '.R.R.'];
const TORII_S = ['.WWWWWWW.', 'KKKKKKKKK', '.RRRRRRR.', '..R...R..', '.RRRRRRR.', '..R...R..', '..R...R..', '..K...K..'];
const TORII_M = [
    '.WWWWWWWWWWWWW.',
    'KKKKKKKKKKKKKKK',
    '.KKKKKKKKKKKKK.',
    '..RRRRRRRRRRR..',
    '...RD..D..RD...',
    '.WWWWWWWWWWWWW.',
    '.RRRRRRRRRRRRR.',
    '...RD.....RD...',
    '...RD.....RD...',
    '...RD.....RD...',
    '...RD.....RD...',
    '...RD.....RD...',
    '..KKKK...KKKK..',
];

/* Snowy pines for the far hill, two sizes. G shade · g lit. */
const PINE = ['..W..', '.WgW.', '.gGG.', 'WWgGW', 'gGGGG', '..G..'];
const PINE_S = ['.W.', 'WgG', '.G.'];
const PINES: [number, boolean][] = [
    [0.04, true],
    [0.1, false],
    [0.15, true],
    [0.27, false],
    [0.7, false],
    [0.76, true],
    [0.83, false],
    [0.9, true],
    [0.97, false],
];

// ── The painter ──────────────────────────────────────────────────────────
class Painter {
    buf: Uint32Array;
    constructor(
        public w: number,
        public h: number,
    ) {
        this.buf = new Uint32Array(w * h);
    }
    set(x: number, y: number, c: number) {
        if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
        this.buf[y * this.w + x] = c;
    }
    /** A sprite with its top-left at (x, y), each of its pixels s × s; only
     *  pixels whose dither value is under `show` are drawn. */
    sprite(rows: string[], x: number, y: number, s = 1, show = 1) {
        for (let r = 0; r < rows.length; r++)
            for (let c = 0; c < rows[r].length; c++) {
                const k = SPRITE_KEYS[rows[r][c]];
                if (!k) continue;
                for (let dy = 0; dy < s; dy++) {
                    const py = y + r * s + dy;
                    if (py < 0 || py >= this.h) continue;
                    for (let dx = 0; dx < s; dx++) {
                        const px = x + c * s + dx;
                        if (show < 1 && bayer(px, py) >= show) continue;
                        this.set(px, py, P[k]);
                    }
                }
            }
    }
}

/** Five steps of sky, dithered between, and between day and dusk. */
function sky(pt: Painter, dusk: number, horizon: number) {
    const day: Key[] = ['sky0', 'sky1', 'sky2', 'sky3', 'sky4'];
    const eve: Key[] = ['dusk0', 'dusk1', 'dusk2', 'dusk3', 'dusk4'];
    for (let y = 0; y < pt.h; y++) {
        const f = clamp(y / Math.max(1, horizon)) * (day.length - 1);
        const i = Math.floor(f);
        for (let x = 0; x < pt.w; x++) {
            const b = bayer(x, y);
            const band = Math.min(day.length - 1, f - i > b ? i + 1 : i);
            const set = dusk > bayer(x + 2, y + 1) ? eve : day;
            pt.buf[y * pt.w + x] = P[set[band]];
        }
    }
}

/** A round sun: a solid disc and a dithered ring around it. */
function sun(pt: Painter, cx: number, cy: number, r: number) {
    for (let y = -r * 2; y <= r * 2; y++)
        for (let x = -r * 2; x <= r * 2; x++) {
            const d = Math.sqrt(x * x + y * y);
            if (d <= r) pt.set(cx + x, cy + y, P.sun);
            else if (d <= r * 1.6 && bayer(cx + x, cy + y) < 0.5 * (1 - (d - r) / (r * 0.6))) pt.set(cx + x, cy + y, P.white);
        }
}

/* A flat-bottomed cloud: a row of bumps, a white top and one shaded row
   underneath. `bumps` are [x offset, radius]. */
function cloud(pt: Painter, cx: number, base: number, bumps: [number, number][]) {
    const left = Math.min(...bumps.map(([x, r]) => x - r));
    const right = Math.max(...bumps.map(([x, r]) => x + r));
    for (let x = left; x <= right; x++) {
        let top = base;
        for (const [bx, r] of bumps) {
            const d = x - bx;
            if (Math.abs(d) <= r) top = Math.min(top, base - Math.round(Math.sqrt(r * r - d * d)));
        }
        for (let y = top; y <= base; y++) pt.set(cx + x, y, y === base ? P.snow2 : y > base - 2 && x % 2 ? P.snow1 : P.white);
    }
}

const CLOUDS: { fx: number; fy: number; side: number; bumps: [number, number][] }[] = [
    { fx: 0.18, fy: 0.12, side: -1, bumps: [[-8, 3], [-3, 5], [3, 4], [8, 3]] },
    { fx: 0.8, fy: 0.08, side: 1, bumps: [[-6, 3], [0, 4], [6, 3]] },
    { fx: 0.66, fy: 0.24, side: 1, bumps: [[-4, 2], [0, 3], [4, 2]] },
    { fx: 0.08, fy: 0.3, side: -1, bumps: [[-5, 3], [1, 4], [6, 2]] },
    { fx: 0.95, fy: 0.33, side: 1, bumps: [[-6, 3], [0, 4], [5, 3]] },
];

/* The bank of cloud on the horizon and the mountain it becomes. Each is a
   top and a bottom for every column; the morph moves both, column by
   column, and turns each pixel from cloud to rock by its dither value. */
function peak(pt: Painter, cx: number, horizon: number, morph: number) {
    const H = Math.min(Math.round(pt.h * 0.3), Math.round(pt.w * 0.42));
    const cloudBase = horizon - Math.round(H * 0.35);
    const half = Math.round(pt.w * 0.42);
    const capDepth = Math.round(H * 0.32);
    for (let x = 0; x < pt.w; x++) {
        const d = Math.abs(x - cx);
        // The mountain: a small flat top, then slopes that flare out.
        const mTop = horizon - Math.round(H * (d <= 3 ? 1 : Math.max(0, 1 - Math.pow((d - 3) / (pt.w * 0.55), 0.8))));
        // The cloud bank: bumps of a few sizes along its length.
        let cTop = cloudBase;
        let cBot = cloudBase;
        if (d <= half) {
            const bump = Math.abs(Math.sin((x - cx) * 0.21)) * 5 + Math.abs(Math.sin((x - cx) * 0.09 + 1)) * 6;
            const edge = Math.sqrt(Math.max(0, 1 - Math.pow(d / half, 2)));
            cTop = cloudBase - Math.round((4 + bump) * edge);
            cBot = cloudBase + Math.round(2 * edge);
        }
        const top = Math.round(lerp(cTop, mTop, morph));
        const bot = Math.round(lerp(cBot, horizon, morph));
        // Where the snow cap ends on this column: ragged, deeper near the top.
        const jag = [0, 2, 3, 1, 2, 4, 1, 0, 3, 2][(x >> 1) % 10];
        const capEnd = horizon - H + capDepth - Math.round(d * 0.25) + jag;
        const lit = x < cx;
        for (let y = top; y < bot; y++) {
            const rock = morph > bayer(x, y);
            let c: number;
            if (rock) {
                if (y < capEnd) c = lit ? P.white : y === top || (y & 1 && x & 1) ? P.white : P.snow1;
                else c = lit ? (bayer(x, y) < 0.25 ? P.rock2 : P.rock1) : bayer(x, y) < 0.6 ? P.rock2 : P.rock1;
                if (y === top && !lit && y >= capEnd) c = P.rock1;
            } else c = y >= bot - 1 ? P.snow2 : y >= bot - 3 && bayer(x, y) < 0.5 ? P.snow1 : P.white;
            pt.set(x, y, c);
        }
    }
}

/** A snowy hill: a white rim, then shading that deepens downward. A far
 *  hill starts a shade down, so the near one stands out against it. */
function hill(pt: Painter, topAt: (x: number) => number, deep: number, far = false) {
    const [a, b] = far ? [P.snow1, P.snow2] : [P.white, P.snow1];
    for (let x = 0; x < pt.w; x++) {
        const top = Math.round(topAt(x));
        for (let y = Math.max(0, top); y < pt.h; y++) {
            const t = (y - top) / deep;
            const c = y === top ? P.white : y === top + 1 && far ? P.white : bayer(x, y) < t * 1.4 ? b : a;
            pt.set(x, y, c);
        }
    }
}

/* The walk beyond the gate: a path that winds up the hill, and the row of
   torii along it. */
function beyondRow(pt: Painter, cx: number, from: number, to: number, show: number) {
    const len = to - from;
    if (len <= 0) return;
    const pathX = (y: number) => {
        const t = (y - from) / len;
        return cx + Math.round(Math.sin(t * 5.2 + 0.4) * (4 + t * 10));
    };
    for (let y = from; y < pt.h; y++) {
        const t = clamp((y - from) / len);
        const wv = Math.round(1 + t * t * 10);
        const mid = pathX(Math.min(y, to));
        for (let x = mid - wv; x <= mid + wv; x++) if (bayer(x, y) < show) pt.set(x, y, (x + y) % 5 ? P.snow2 : P.snow3);
    }
    const stops: [string[], number][] = [
        [TORII_XS, 0.02],
        [TORII_S, 0.16],
        [TORII_S, 0.36],
        [TORII_M, 0.62],
        [TORII, 1.02],
    ];
    for (const [s, t] of stops) {
        const footY = Math.round(from + t * len);
        const x = pathX(footY) - Math.floor(s[0].length / 2);
        pt.sprite(s, x, footY - s.length + 1, 1, show);
    }
}

/** The whole picture at time p, with the snow as it is. */
function paint(pt: Painter, p: number, flakes: Flake[], frame: number) {
    const { w, h } = pt;
    const cx = Math.floor(w / 2);
    const morph = ease(span(p, 0.02, 0.3));
    const part = ease(span(p, 0, 0.35));
    const near = span(p, 0.15, 0.56);
    const beyond = span(p, 0.55, 0.8);
    const dusk = ease(span(p, 0.65, 1));

    const horizon = Math.round(h * 0.6);
    sky(pt, dusk, horizon);
    sun(pt, Math.round(lerp(w * 0.74, w * 0.66, dusk)), Math.round(lerp(h * 0.16, horizon - h * 0.12, dusk)), Math.max(3, Math.round(w / 28)));

    for (const c of CLOUDS) {
        const x = Math.round(c.fx * w + c.side * (part * w * 0.45 - beyond * w * 0.3));
        cloud(pt, x, Math.round(c.fy * h - part * 3), c.bumps);
    }

    const sink = Math.round(beyond * 3);
    peak(pt, cx, horizon + sink, morph);

    const farTop = (x: number) => horizon + 2 + Math.round(p * 4) + Math.round(Math.sin(x * 0.07) * 2 + Math.sin(x * 0.19 + 2));
    hill(pt, farTop, h * 0.25, true);
    for (const [fx, big] of PINES) {
        const x = Math.round(fx * pt.w);
        const s = big ? PINE : PINE_S;
        pt.sprite(s, x - (s[0].length >> 1), farTop(x) - s.length + 2);
    }

    if (beyond > 0) beyondRow(pt, cx, horizon + 3, Math.round(h * 0.93), beyond);

    const nearBase = Math.round(h * 0.78 + p * h * 0.14);
    const nearTop = (x: number) => nearBase + Math.round(Math.sin(x * 0.05 + 1) * 3 + Math.sin(x * 0.13) * 1);
    hill(pt, nearTop, h * 0.4);

    // The torii, by whole-number steps, about the middle of its opening.
    if (near < 1) {
        const opening = TORII[0].length - 14;
        const most = Math.ceil((w * 1.5) / opening);
        const s = 1 + Math.floor((most - 1) * Math.pow(near, 2.2));
        const atRest = nearTop(cx) - (TORII.length - 1 - TORII_EYE.y);
        const eyeY = Math.round(lerp(atRest, h * 0.5, ease(clamp((s - 1) / 4))));
        pt.sprite(TORII, cx - TORII_EYE.x * s - Math.floor(s / 2), eyeY - TORII_EYE.y * s - Math.floor(s / 2), s);
    }

    // The front drift.
    hill(pt, x => h - 3 - Math.round(p * 3) + Math.round(Math.sin(x * 0.09 + 3) * 1.5), 6);

    // Snow.
    const shown = 0.3 + 0.7 * p;
    for (const f of flakes) {
        if (f.order > shown) continue;
        const x = Math.round(f.x * w + Math.sin(f.sway + frame * 0.15) * 1.5);
        const y = Math.round(f.y * h);
        pt.set(x, y, P.white);
        if (f.big) {
            pt.set(x + 1, y, P.white);
            pt.set(x, y + 1, P.white);
            pt.set(x + 1, y + 1, P.snow1);
        }
    }

    // A blinking arrow that says scroll, until the scroll begins.
    if (p < 0.03 && frame % 12 < 8) {
        const ay = h - 10 + (frame % 12 < 4 ? 0 : 1);
        for (let i = 0; i < 3; i++) {
            pt.set(cx - 2 + i, ay + i, P.snow3);
            pt.set(cx + 2 - i, ay + i, P.snow3);
        }
    }
}

interface Flake {
    x: number;
    y: number;
    v: number;
    sway: number;
    big: boolean;
    order: number;
}

export function Winter() {
    const track = useRef<HTMLDivElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const [viewH, setViewH] = useState(0);

    useEffect(() => {
        document.title = tr('Winter');
    }, []);

    useLayoutEffect(() => {
        const el = track.current;
        const cv = canvas.current;
        const view = el?.closest<HTMLElement>('.main-view');
        const ctx = cv?.getContext('2d');
        if (!el || !cv || !view || !ctx) return;
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        let pt = new Painter(1, 1);
        let image = ctx.createImageData(1, 1);
        let p = 0;
        let frame = 0;
        const flakes: Flake[] = Array.from({ length: 160 }, (_, i) => ({
            x: Math.random(),
            y: Math.random(),
            v: 0.004 + Math.random() * 0.006,
            sway: Math.random() * 6.28,
            big: Math.random() < 0.15,
            order: i / 160,
        }));
        for (const f of flakes) if (f.big) f.v *= 1.6;

        const draw = () => {
            paint(pt, p, flakes, frame);
            new Uint32Array(image.data.buffer).set(pt.buf);
            ctx.putImageData(image, 0, 0);
        };
        const size = () => {
            const vw = view.clientWidth;
            const vh = view.clientHeight;
            setViewH(vh);
            // About 140 pixels across a phone, and never smaller than 3 screen
            // pixels each.
            const unit = Math.max(3, Math.round(Math.min(vw, vh * 0.9) / 140));
            const w = Math.ceil(vw / unit);
            const h = Math.ceil(vh / unit);
            cv.width = w;
            cv.height = h;
            cv.style.width = `${w * unit}px`;
            cv.style.height = `${h * unit}px`;
            pt = new Painter(w, h);
            image = ctx.createImageData(w, h);
            read();
        };
        const read = () => {
            const room = el.offsetHeight - view.clientHeight;
            p = room > 0 ? clamp((view.scrollTop - el.offsetTop) / room) : 0;
            draw();
        };
        let raf = 0;
        const onScroll = () => {
            if (!raf)
                raf = requestAnimationFrame(() => {
                    raf = 0;
                    read();
                });
        };
        size();
        const ro = new ResizeObserver(size);
        ro.observe(view);
        view.addEventListener('scroll', onScroll, { passive: true });

        // Snow at 12 frames a second: choppy on purpose.
        const tick = still
            ? 0
            : window.setInterval(() => {
                  frame++;
                  for (const f of flakes) {
                      f.y += f.v;
                      if (f.y > 1) {
                          f.y = 0;
                          f.x = Math.random();
                      }
                  }
                  draw();
              }, 1000 / 12);

        return () => {
            view.removeEventListener('scroll', onScroll);
            ro.disconnect();
            cancelAnimationFrame(raf);
            window.clearInterval(tick);
        };
    }, []);

    return (
        <div ref={track} className="relative" style={{ height: viewH ? viewH * 5 : '500vh' }}>
            <div className="sticky top-0 w-full overflow-hidden bg-[#2f7fd8]" style={{ height: viewH || '100vh' }}>
                <canvas ref={canvas} className="block" style={{ imageRendering: 'pixelated' }} aria-hidden="true" />
                <button
                    type="button"
                    onClick={back}
                    aria-label={tr('Back')}
                    className="tap-target absolute left-4 top-4 grid h-10 w-10 place-items-center bg-white"
                    style={{ boxShadow: '0 -3px 0 0 #2a2238, 0 3px 0 0 #2a2238, -3px 0 0 0 #2a2238, 3px 0 0 0 #2a2238' }}
                >
                    {/* A pixel arrow, 7 × 7. */}
                    <svg width="21" height="21" viewBox="0 0 7 7" shapeRendering="crispEdges" aria-hidden="true">
                        <path d="M3 0h1v1H3zM2 1h1v1H2zM1 2h1v1H1zM0 3h7v1H0zM1 4h1v1H1zM2 5h1v1H2zM3 6h1v1H3z" fill="#2a2238" />
                    </svg>
                </button>
            </div>
        </div>
    );
}
