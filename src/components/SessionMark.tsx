import { useId } from 'react';
import { useMarkStyle, type MarkStyle } from '../lib/session-mark';

/* A session's mark: what was taken, as a solid disc in each substance's
   colour, the first taken on the left. Two or three sit in a row, each
   tucked a little under the next; four or more sit round the centre as a
   pinwheel, smaller the more there are, each under one neighbour and over the other, so every colour
   shows as much as the rest. A thin cut of the page's own colour keeps each
   disc's edge clear where they meet. Settings can make them hollow rings
   instead, laid out the same way: each ring's inside is the page's colour,
   so the one on top hides what it covers. */

/** Past this the discs would be specks. */
const MAX = 10;
const GAP = 1.5;

const RING = 2.25;

/** A session's mark: a disc in each colour, in a row (four or more in a pinwheel).
 *  `tight` keeps its box only as wide as its discs, for something set beside
 *  it; the thin cuts round them still draw in full. */
export function SessionMark({ colors, size = 28, look, tight = false }: { colors: string[]; size?: number; look?: MarkStyle; tight?: boolean }) {
    const chosen = useMarkStyle();
    const ring = (look ?? chosen) === 'ring';
    const clip = 'sm' + useId().replace(/[^\w-]/g, '');
    const shown = colors.length ? colors.slice(0, MAX) : ['var(--border-strong)'];
    const n = shown.length;
    const wheel = n >= 4;
    const c = size / 2;
    // Round the centre, clockwise: four from the top left, more from the
    // top; neighbours overlap a little (centres 1.55 to 1.6 radii apart),
    // and the discs shrink so the wheel stays inside the box.
    const chord = n === 4 ? 1.55 : 1.6;
    const sin = Math.sin(Math.PI / Math.max(n, 2));
    const fit = (c - GAP - 0.5) / (1 + chord / (2 * sin));
    const r = n === 1 ? size * 0.21 : n === 2 ? size * 0.19 : wheel ? Math.min(size * 0.18, fit) : size * 0.18;
    const R = (r * chord) / (2 * sin);
    const a0 = n === 4 ? -0.75 * Math.PI : -0.5 * Math.PI;
    const step = r * 1.3;
    const at: [number, number][] = shown.map((_, k) => {
        if (!wheel) return [c - ((n - 1) * step) / 2 + k * step, c];
        const a = a0 + (k * 2 * Math.PI) / n;
        return [c + R * Math.cos(a), c + R * Math.sin(a)];
    });
    const width = tight ? 2 * (r + Math.max(...at.map(([x]) => Math.abs(x - c)))) : size;
    // The half of the first disc that meets the last: the side of the line
    // from the centre through the first that the last lies on.
    let half = '';
    if (wheel) {
        const [x0, y0] = at[0];
        const [xl, yl] = at[n - 1];
        const ux = (x0 - c) / R;
        const uy = (y0 - c) / R;
        const s = Math.sign(ux * (yl - c) - uy * (xl - c));
        const [px, py] = [-uy * s * size, ux * s * size];
        const L = size;
        half = [
            [c - ux * L, c - uy * L],
            [c + ux * L, c + uy * L],
            [c + ux * L + px, c + uy * L + py],
            [c - ux * L + px, c - uy * L + py],
        ]
            .map(q => q.join(','))
            .join(' ');
    }
    const disc = (k: number, clipPath?: string) => {
        const cut = k > 0 || !!clipPath;
        if (ring)
            return (
                <circle
                    key={clipPath ? 'top' : k}
                    cx={at[k][0]}
                    cy={at[k][1]}
                    r={r - RING / 2}
                    fill="var(--bg)"
                    stroke={shown[k]}
                    strokeWidth={RING}
                    clipPath={clipPath}
                />
            );
        return (
            <circle
                key={clipPath ? 'top' : k}
                cx={at[k][0]}
                cy={at[k][1]}
                r={cut ? r + GAP / 2 : r}
                fill={shown[k]}
                stroke="var(--bg)"
                strokeWidth={cut ? GAP : 0}
                clipPath={clipPath}
            />
        );
    };
    return (
        <svg width={width} height={size} viewBox={`${c - width / 2} 0 ${width} ${size}`} overflow={tight ? 'visible' : undefined} className="shrink-0" aria-hidden="true">
            {wheel && (
                <defs>
                    <clipPath id={clip}>
                        <polygon points={half} />
                    </clipPath>
                </defs>
            )}
            {shown.map((_, k) => disc(k))}
            {/* The first disc's half drawn again over the last. */}
            {wheel && disc(0, `url(#${clip})`)}
        </svg>
    );
}
