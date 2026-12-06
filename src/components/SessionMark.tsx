import { useId } from "react";

/* A session's mark: what was taken, as a solid disc in each substance's
   colour, the first taken on the left. Two or three sit in a row, each
   tucked a little under the next; four sit in a square, each under one
   neighbour and over the other like a pinwheel, so every colour shows as
   much as the rest. A thin cut of the page's own colour keeps each disc's
   edge clear where they meet. It was a ring in each colour before. */

const MAX = 4;
const GAP = 1.5;

/** A session's mark: a disc in each colour, in a row (four in a pinwheel). */
export function SessionMark({
  colors,
  size = 28,
}: {
  colors: string[];
  size?: number;
}) {
  const clip = "sm" + useId().replace(/[^\w-]/g, "");
  const shown = colors.length ? colors.slice(0, MAX) : ["var(--border-strong)"];
  const n = shown.length;
  const r = size * (n === 1 ? 0.21 : n === 2 ? 0.19 : 0.18);
  const c = size / 2;
  const square = n === 4;
  // Four: clockwise from the top left, neighbours overlapping a little.
  const d = (r * 1.55) / 2;
  const step = r * 1.3;
  const at: [number, number][] = shown.map((_, k) =>
    square
      ? [c + (k === 1 || k === 2 ? d : -d), c + (k < 2 ? -d : d)]
      : [c - ((n - 1) * step) / 2 + k * step, c],
  );
  const disc = (k: number, clipPath?: string) => {
    const cut = k > 0 || !!clipPath;
    return (
      <circle
        key={clipPath ? "top" : k}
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
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="shrink-0"
      aria-hidden="true"
    >
      {square && (
        <defs>
          {/* The first disc's lower half, drawn again over the last. */}
          <clipPath id={clip}>
            <rect x={0} y={at[0][1]} width={c} height={size} />
          </clipPath>
        </defs>
      )}
      {shown.map((_, k) => disc(k))}
      {square && disc(0, `url(#${clip})`)}
    </svg>
  );
}
