import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { back } from '../lib/router';
import { tr } from '../lib/i18n';

/* A winter scene to scroll through, at /winter. The page is tall and the
   scene is held still while it scrolls (sticky), so the scroll only moves
   the time through it, from 0 at the top to 1 at the end:

   0 → 0.3   a plain white cloud on the horizon settles into a snowy peak
             (one outline, its points moved from one shape to the other),
             and the clouds above part to either side;
   0.15 → 0.6  the torii on the hill comes nearer until the walk passes
             under it;
   0.55 → 1  beyond it, a row of smaller torii up a snowy path, and the
             sky warms from 天藍 toward the pale pink of a winter dusk.

   Snow falls the whole way, more of it further in. With less motion asked
   for, the flakes are drawn once and stay. The page scrolls in App's
   `.main-view`, not the window. */

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

type RGB = [number, number, number];
const hex = (h: string): RGB => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as RGB;
const blend = (a: RGB, b: RGB, t: number): RGB => a.map((v, i) => lerp(v, b[i], t)) as RGB;
const css = (c: RGB) => `rgb(${c.map(Math.round).join(',')})`;

/** Morning's colour, then the clearer sky past the gate, then dusk. */
const sky = (a: string, b: string, c: string, beyond: number, dusk: number) => css(blend(blend(hex(a), hex(b), beyond), hex(c), dusk));

/* The outline that morphs. Both shapes are read as a radius for each of N
   angles around one centre, so point i of the cloud becomes point i of the
   mountain. */
const N = 72;
const CENTRE = { x: 500, y: 640 };

function cloudPoints(): [number, number][] {
    return Array.from({ length: N }, (_, i) => {
        const a = (i / N) * Math.PI * 2;
        // Billows on top, a flatter underside.
        const up = Math.sin(a) < 0;
        const r = up ? 130 + 26 * Math.abs(Math.sin(a * 3.5)) + 14 * Math.sin(a * 7 + 1) : 60;
        return [CENTRE.x + Math.cos(a) * r * 2.3, CENTRE.y - 40 + Math.sin(a) * r * (up ? 1 : 0.8)];
    });
}

/* A wide peak with a small flat summit, closed along the bottom. */
const PEAK: [number, number][] = [
    [-40, 720],
    [120, 640],
    [300, 520],
    [420, 390],
    [470, 340],
    [530, 340],
    [580, 390],
    [700, 520],
    [880, 640],
    [1040, 720],
];

function rayHit(a: number, poly: [number, number][]): [number, number] {
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    let best = 0;
    // The underside: a ray downward meets the base at y = 720.
    if (dy > 0) best = (720 - CENTRE.y) / dy;
    for (let i = 0; i < poly.length - 1; i++) {
        const [x1, y1] = poly[i];
        const [x2, y2] = poly[i + 1];
        const ex = x2 - x1;
        const ey = y2 - y1;
        const den = dx * ey - dy * ex;
        if (Math.abs(den) < 1e-9) continue;
        const t = ((x1 - CENTRE.x) * ey - (y1 - CENTRE.y) * ex) / den;
        const u = ((x1 - CENTRE.x) * dy - (y1 - CENTRE.y) * dx) / den;
        if (t > 0 && u >= 0 && u <= 1 && (dy <= 0 || best === 0)) best = Math.max(best, t);
    }
    if (dy > 0) best = Math.min(best, 1200);
    return [CENTRE.x + dx * best, CENTRE.y + dy * best];
}

function mountainPoints(): [number, number][] {
    return Array.from({ length: N }, (_, i) => rayHit((i / N) * Math.PI * 2, PEAK));
}

/** A closed, smooth path through the points (Catmull–Rom as Béziers). */
function smooth(pts: [number, number][], tension = 1) {
    const n = pts.length;
    let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < n; i++) {
        const p0 = pts[(i - 1 + n) % n];
        const p1 = pts[i];
        const p2 = pts[(i + 1) % n];
        const p3 = pts[(i + 2) % n];
        const k = tension / 6;
        d += `C${(p1[0] + (p2[0] - p0[0]) * k).toFixed(1)},${(p1[1] + (p2[1] - p0[1]) * k).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) * k).toFixed(1)},${(p2[1] - (p3[1] - p1[1]) * k).toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
    }
    return d + 'Z';
}

const VERMILION = '#d9452f';
const VERMILION_DARK = '#a8321f';
const SNOW = '#fbfdff';
const SNOW_SHADE = '#dbe9f5';

/* A torii, 200 wide, its feet at y = 0 and the opening's middle at
   (0, -80). The top beams carry a little snow. */
function Torii({ snow = true }: { snow?: boolean }) {
    return (
        <g>
            {/* Pillars, a touch wider at the foot. */}
            <path d="M-72,0 L-66,-150 L-54,-150 L-50,0 Z" fill={VERMILION} />
            <path d="M72,0 L66,-150 L54,-150 L50,0 Z" fill={VERMILION} />
            <rect x="-76" y="-8" width="30" height="8" rx="2" fill="#2b2b33" />
            <rect x="46" y="-8" width="30" height="8" rx="2" fill="#2b2b33" />
            {/* Nuki, the lower beam, through the pillars. */}
            <rect x="-88" y="-128" width="176" height="11" rx="2" fill={VERMILION_DARK} />
            {/* Gakuzuka, the short post between the beams. */}
            <rect x="-6" y="-150" width="12" height="22" fill={VERMILION_DARK} />
            {/* Shimaki and kasagi, the top beams, curving up at the ends. */}
            <path d="M-96,-150 L96,-150 L94,-162 L-94,-162 Z" fill={VERMILION} />
            <path d="M-112,-166 Q0,-160 112,-166 L118,-180 Q0,-170 -118,-180 Z" fill="#2b2b33" />
            {snow && (
                <>
                    <path d="M-120,-180 Q0,-171 120,-180 Q118,-188 104,-188 Q60,-184 0,-183 Q-60,-184 -104,-188 Q-118,-188 -120,-180 Z" fill={SNOW} />
                    <path d="M-92,-128 Q0,-126 92,-128 Q88,-133 0,-132 Q-88,-133 -92,-128 Z" fill={SNOW} />
                </>
            )}
        </g>
    );
}

/* The row beyond the gate, far to near: where each stands, and its size. */
const ROW: [number, number, number][] = [
    [560, 690, 0.12],
    [455, 730, 0.18],
    [575, 790, 0.27],
    [420, 870, 0.4],
    [590, 935, 0.5],
];
/* The path that winds up through them. */
const ROW_PATH = 'M470,1000 C330,930 380,880 420,870 C520,840 640,820 575,790 C520,765 400,750 455,730 C500,712 580,705 560,690 L566,690 C600,708 520,716 480,732 C440,750 560,768 610,790 C680,825 540,850 460,878 C420,895 520,940 660,1000 Z';

/* Clouds: plain, flat and white (素雲), a few soft ellipses each. */
const CLOUDS = [
    { x: 210, y: 170, s: 1.1, side: -1 },
    { x: 760, y: 120, s: 0.9, side: 1 },
    { x: 600, y: 260, s: 0.7, side: 1 },
    { x: 90, y: 330, s: 0.65, side: -1 },
    { x: 900, y: 330, s: 0.8, side: 1 },
];

function Cloud({ s }: { s: number }) {
    return (
        <g transform={`scale(${s})`}>
            <ellipse cx="0" cy="0" rx="110" ry="34" />
            <ellipse cx="-40" cy="-22" rx="52" ry="34" />
            <ellipse cx="26" cy="-30" rx="60" ry="40" />
            <ellipse cx="70" cy="-8" rx="44" ry="26" />
        </g>
    );
}

/* The snow, on a canvas over the scene. */
function useSnow(canvas: React.RefObject<HTMLCanvasElement>, density: React.MutableRefObject<number>) {
    useEffect(() => {
        const c = canvas.current;
        const ctx = c?.getContext('2d');
        if (!c || !ctx) return;
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const MAX = 260;
        const flakes = Array.from({ length: MAX }, (_, i) => ({
            x: Math.random(),
            y: Math.random(),
            r: 0.8 + Math.random() * 2.4,
            v: 0.25 + Math.random() * 0.6,
            sway: Math.random() * Math.PI * 2,
            order: i / MAX,
        }));
        let w = 0;
        let h = 0;
        const size = () => {
            const dpr = Math.min(2, window.devicePixelRatio || 1);
            w = c.clientWidth;
            h = c.clientHeight;
            c.width = Math.round(w * dpr);
            c.height = Math.round(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        size();
        const ro = new ResizeObserver(size);
        ro.observe(c);
        let raf = 0;
        let last = performance.now();
        const draw = (now: number) => {
            const dt = Math.min(50, now - last) / 16.7;
            last = now;
            ctx.clearRect(0, 0, w, h);
            ctx.fillStyle = 'rgba(255,255,255,0.9)';
            const shown = density.current;
            for (const f of flakes) {
                if (!still) {
                    f.y += (f.v * f.r * 0.35 * dt) / Math.max(1, h / 600) / 100;
                    f.sway += 0.01 * dt;
                    if (f.y > 1.02) {
                        f.y = -0.02;
                        f.x = Math.random();
                    }
                }
                if (f.order > shown) continue;
                ctx.globalAlpha = 0.5 + f.r / 6;
                ctx.beginPath();
                ctx.arc(f.x * w + Math.sin(f.sway) * 12, f.y * h, f.r, 0, Math.PI * 2);
                ctx.fill();
            }
            if (!still) raf = requestAnimationFrame(draw);
        };
        raf = requestAnimationFrame(draw);
        // With less motion, draw again only when the density changes.
        const id = still ? window.setInterval(() => requestAnimationFrame(draw), 250) : 0;
        return () => {
            cancelAnimationFrame(raf);
            window.clearInterval(id);
            ro.disconnect();
        };
    }, [canvas, density]);
}

export function Winter() {
    const track = useRef<HTMLDivElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const density = useRef(0.25);
    const [p, setP] = useState(0);
    const [viewH, setViewH] = useState(0);

    const cloud = useMemo(cloudPoints, []);
    const mountain = useMemo(mountainPoints, []);

    useEffect(() => {
        document.title = tr('Winter');
    }, []);

    useLayoutEffect(() => {
        const el = track.current;
        const view = el?.closest<HTMLElement>('.main-view');
        if (!el || !view) return;
        let raf = 0;
        const read = () => {
            raf = 0;
            const room = el.offsetHeight - view.clientHeight;
            const t = room > 0 ? clamp((view.scrollTop - el.offsetTop) / room) : 0;
            setP(t);
            density.current = 0.25 + 0.75 * t;
        };
        const onScroll = () => {
            if (!raf) raf = requestAnimationFrame(read);
        };
        const size = () => {
            setViewH(view.clientHeight);
            onScroll();
        };
        size();
        const ro = new ResizeObserver(size);
        ro.observe(view);
        view.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            view.removeEventListener('scroll', onScroll);
            ro.disconnect();
            cancelAnimationFrame(raf);
        };
    }, []);

    useSnow(canvas, density);

    // The stages, each eased on its own stretch of the scroll.
    const morph = ease(span(p, 0.02, 0.3));
    const part = ease(span(p, 0, 0.35));
    const near = span(p, 0.12, 0.6);
    const beyond = ease(span(p, 0.52, 0.85));
    const dusk = ease(span(p, 0.6, 1));

    const outline = useMemo(() => {
        const pts = cloud.map(([x, y], i) => [lerp(x, mountain[i][0], morph), lerp(y, mountain[i][1], morph)] as [number, number]);
        return smooth(pts);
    }, [cloud, mountain, morph]);

    // Near: the torii grows from small on the hill to wider than the screen,
    // always about the middle of its opening, so the walk goes through it.
    const scale = 0.55 * Math.pow(60, Math.pow(near, 1.6));
    const gateY = lerp(760, 620, ease(near));
    const gateOpacity = 1 - span(p, 0.46, 0.56);

    const skyTop = sky('#4fa6e3', '#7fb2e2', '#9aa9d8', beyond, dusk);
    const skyBottom = sky('#cfe9fa', '#e4f2fb', '#f6d9de', beyond, dusk);
    const mountainFill = css(blend(hex('#ffffff'), hex('#b9d3ea'), morph));

    return (
        <div ref={track} className="relative" style={{ height: viewH ? viewH * 5 : '500vh' }}>
            <div className="sticky top-0 w-full overflow-hidden" style={{ height: viewH || '100vh' }}>
                <svg
                    className="absolute inset-0 h-full w-full"
                    viewBox="0 0 1000 1000"
                    preserveAspectRatio="xMidYMid slice"
                    aria-hidden="true"
                >
                    <defs>
                        <linearGradient id="winter-sky" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0" stopColor={skyTop} />
                            <stop offset="0.75" stopColor={skyBottom} />
                        </linearGradient>
                        <radialGradient id="winter-sun">
                            <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
                            <stop offset="0.35" stopColor="#fffbea" stopOpacity="0.55" />
                            <stop offset="1" stopColor="#fffbea" stopOpacity="0" />
                        </radialGradient>
                        <linearGradient id="winter-hill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0" stopColor={SNOW} />
                            <stop offset="1" stopColor={SNOW_SHADE} />
                        </linearGradient>
                        <clipPath id="winter-peak">
                            <path d={outline} />
                        </clipPath>
                        <filter id="winter-soft" x="-20%" y="-50%" width="140%" height="200%">
                            <feGaussianBlur stdDeviation="3" />
                        </filter>
                    </defs>

                    <rect width="1000" height="1000" fill="url(#winter-sky)" />
                    <circle cx={lerp(700, 640, dusk)} cy={lerp(200, 470, dusk)} r="170" fill="url(#winter-sun)" />

                    {/* The clouds part as the scroll begins, and drift back
                        thinner once through the gate. */}
                    <g fill="#ffffff" filter="url(#winter-soft)">
                        {CLOUDS.map((c, i) => (
                            <g
                                key={i}
                                transform={`translate(${c.x + c.side * part * 380 - c.side * beyond * 300} ${c.y - part * 30})`}
                                opacity={lerp(0.92, 0.7, beyond)}
                            >
                                <Cloud s={c.s} />
                            </g>
                        ))}
                    </g>

                    {/* The cloud on the horizon that becomes the mountain, and
                        its snow cap, which comes in as it settles. */}
                    <g transform={`translate(0 ${beyond * 30})`}>
                        <path d={outline} fill={mountainFill} opacity={lerp(0.95, 1, morph)} filter={morph < 0.6 ? 'url(#winter-soft)' : undefined} />
                        <g clipPath="url(#winter-peak)" opacity={span(morph, 0.5, 1)}>
                            <path
                                d="M0,0 L1000,0 L1000,470 L640,470 L610,440 L580,480 L545,430 L515,470 L480,425 L450,475 L420,445 L385,480 L0,480 Z"
                                fill={SNOW}
                            />
                        </g>
                    </g>

                    {/* Far hills, then the hill the torii stands on. */}
                    <path
                        d={`M0,${740 + p * 40} Q250,${690 + p * 40} 520,${730 + p * 40} T1000,${700 + p * 40} L1000,1000 L0,1000 Z`}
                        fill="#e9f3fb"
                    />

                    {/* Beyond the gate: a row of torii up a snowy path,
                        smaller as they go. */}
                    <g opacity={beyond} transform={`translate(0 ${(1 - beyond) * 60})`}>
                        <path d={ROW_PATH} fill={SNOW_SHADE} opacity="0.8" />
                        {ROW.map(([x, y, s], i) => (
                            <g key={i} transform={`translate(${x} ${y}) scale(${s})`} opacity={0.6 + i * 0.1}>
                                <Torii />
                            </g>
                        ))}
                    </g>

                    <path
                        d={`M0,${800 + p * 120} Q300,${740 + p * 120} 560,${790 + p * 120} T1000,${770 + p * 120} L1000,1000 L0,1000 Z`}
                        fill="url(#winter-hill)"
                    />

                    {/* The torii, coming nearer. */}
                    {gateOpacity > 0 && (
                        <g opacity={gateOpacity} transform={`translate(500 ${gateY}) scale(${scale}) translate(0 80)`}>
                            <Torii />
                        </g>
                    )}

                    {/* Snow on the ground nearest, rising a little as the walk goes on. */}
                    <path
                        d={`M0,${930 - p * 30} Q250,${900 - p * 30} 500,${925 - p * 30} T1000,${910 - p * 30} L1000,1000 L0,1000 Z`}
                        fill={SNOW}
                    />
                </svg>

                <canvas ref={canvas} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" />

                <button
                    type="button"
                    onClick={back}
                    className="tap-target absolute left-4 top-4 rounded-full bg-white/70 px-4 py-2 text-sm font-medium text-slate-700 shadow-sm backdrop-blur-md"
                >
                    {tr('Back')}
                </button>

                <p
                    className="pointer-events-none absolute inset-x-0 bottom-10 text-center text-sm font-medium tracking-wide text-slate-600/80"
                    style={{ opacity: 1 - span(p, 0.02, 0.1) }}
                >
                    {tr('Scroll to walk through the gate')}
                </p>

                <div
                    className="pointer-events-none absolute inset-x-0 top-[16%] flex justify-center px-6"
                    style={{ opacity: span(p, 0.8, 0.95), transform: `translateY(${(1 - span(p, 0.8, 0.95)) * 12}px)` }}
                >
                    <p className="rounded-2xl bg-white/55 px-5 py-3 text-center text-base font-medium text-slate-700 shadow-sm backdrop-blur-md">
                        {tr('Through the gate, into winter.')}
                    </p>
                </div>
            </div>
        </div>
    );
}
