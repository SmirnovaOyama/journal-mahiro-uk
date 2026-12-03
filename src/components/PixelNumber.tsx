/* A number set in pixels, five wide and seven tall a digit: one of the two
   settings of the dose ruler's amount at Extreme (DoseRuler.tsx), where the
   scale itself is drawn as pixels knocked out of line. Drawn here, not a
   font, so it is the same squares on every device. Sized by the text around
   it: the digits stand as tall as the numerals they take the place of,
   which in SF Pro, Roboto and Segoe UI alike is about seven tenths of an
   em. */
const HEIGHT_EM = 0.7;
const GLYPHS: Record<string, string[]> = {
    '0': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
    '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
    '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
    '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
    '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
    '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
    '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
    '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
    '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
    '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
    '.': ['0', '0', '0', '0', '0', '0', '1'],
};

export function PixelNumber({ value, decimals = 0, label }: { value: number; decimals?: number; label?: string }) {
    const text = value.toFixed(decimals);
    const cells: [number, number][] = [];
    let x = 0;
    for (const ch of text) {
        const g = GLYPHS[ch];
        if (!g) continue;
        g.forEach((line, y) => {
            for (let i = 0; i < line.length; i++) if (line[i] === '1') cells.push([x + i, y]);
        });
        x += g[0].length + 1;
    }
    const w = Math.max(1, x - 1);
    return (
        <svg
            viewBox={`0 0 ${w} 7`}
            role={label ? 'img' : undefined}
            aria-label={label}
            aria-hidden={label ? undefined : true}
            shapeRendering="crispEdges"
            fill="currentColor"
            className="inline-block align-baseline"
            style={{ height: `${HEIGHT_EM}em`, width: `${(w / 7) * HEIGHT_EM}em` }}
        >
            {cells.map(([cx, cy]) => (
                <rect key={`${cx},${cy}`} x={cx} y={cy} width={1.02} height={1.02} />
            ))}
        </svg>
    );
}
