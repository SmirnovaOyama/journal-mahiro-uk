/* A small line drawing at the head of a mechanism's sheet
   (components/WhyPair.tsx): the shape of what the paragraph under it says,
   in the hand the rest of the site draws in (components/Doodle.tsx): one
   ink, strokes a little off true, nothing shaded. It carries no new
   information and is marked aria-hidden, so a reader who can't see it
   loses nothing. Only some mechanisms have one; the rest draw nothing. */

const FIGURES: Record<string, { paths: string[]; marks?: string[] }> = {
    /* Breathing: a wave that goes shallow and then flat. */
    respiratory: {
        paths: ['M4 20 C 8 8, 12 8, 16 20 C 20 31, 24 31, 28 20 C 31 14, 34 14, 37 20 C 39 24, 41 24, 43 20 C 45 19, 47 20, 49 20 L 60 20'],
        marks: ['M60 16.4 L 60 23.6'],
    },
    /* Serotonin: a dial pushed past the end of its scale. */
    serotonin: {
        paths: ['M13 31 A 19 19 0 0 1 51 31', 'M32 31 L 46.6 19.4'],
        marks: ['M15.4 22 L 18.4 23.6', 'M22.6 14.6 L 24.6 17.4', 'M32 11.8 L 32 15.2', 'M41.4 14.6 L 39.4 17.4', 'M48.6 22 L 45.6 23.6'],
    },
    /* MAOI: the way out is shut, so what should drain away piles up above it. */
    'maoi-pressor': {
        paths: [
            'M10 12 C 18 10.6, 28 10.6, 36 12 C 32.4 18, 27.4 21.6, 26 25.4 C 24 25.8, 22 25.8, 20 25.4 C 18.6 21.6, 13.6 18, 10 12 Z',
            'M20 25.4 C 20 27.6, 20 29.6, 20 31.4 C 22 31.8, 24 31.8, 26 31.4 C 26 29.6, 26 27.6, 26 25.4',
        ],
        marks: ['M14.6 7.4 L 14.6 7.5', 'M22.8 5.6 L 22.9 5.7', 'M31.4 7.6 L 31.5 7.7', 'M39.4 24.4 L 49.6 34.2', 'M49.6 24.4 L 39.4 34.2'],
    },
};

export default function MechanismFigure({ id }: { id: string }) {
    const fig = FIGURES[id];
    if (!fig) return null;
    return (
        <svg
            className="why-figure"
            viewBox="0 0 64 38"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            {fig.paths.map(d => (
                <path key={d} d={d} />
            ))}
            {fig.marks?.map(d => (
                <path key={d} d={d} strokeWidth="1.4" />
            ))}
        </svg>
    );
}
