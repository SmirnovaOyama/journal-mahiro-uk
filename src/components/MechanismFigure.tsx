import React from 'react';

/* A small drawing at the head of a mechanism's sheet (components/WhyPair.tsx),
   in the same hand as the dose drawings (components/Doodle.tsx): a flat wash
   under confident strokes, paths a little off true, outlines that overshoot
   where they close. One object each, so it reads at a glance and still looks
   drawn rather than drafted. It says nothing the text doesn't, so it is
   aria-hidden; a mechanism with no drawing yet shows none. */

const WASH = 'fill-[var(--illustration-wash)]';
const SHADE = 'fill-[var(--illustration-shade)]';

const Line: React.FC<{ d: string; w?: number }> = ({ d, w }) => <path d={d} strokeWidth={w} />;

const DRAWINGS: Record<string, React.ReactNode> = {
    /* Breathing: a pair of lungs, the breath in them gone shallow. */
    respiratory: (
        <>
            <path
                className={WASH}
                stroke="none"
                d="M18.7 16.8 C 15 17.6, 11.4 21, 10.4 25.6 C 9.5 29.8, 11.2 33.6, 14.4 34.2 C 17 34.7, 18.7 32.8, 19 29.8 C 19.3 26.6, 19.2 21, 18.9 16.8 Z M21.3 16.8 C 25 17.6, 28.6 21, 29.6 25.6 C 30.5 29.8, 28.8 33.6, 25.6 34.2 C 23 34.7, 21.3 32.8, 21 29.8 C 20.7 26.6, 20.8 21, 21.1 16.8 Z"
            />
            {/* The windpipe, with its rings, down into the two lobes */}
            <Line d="M20 7 C 20 10.4, 20 13, 20 15.6" />
            <Line d="M17 6.8 C 18.4 6.5, 21.6 6.5, 23 6.8" w={1.6} />
            <Line d="M17.8 10.6 L 22.2 10.6 M17.8 13.4 L 22.2 13.4" w={1.1} />
            <Line d="M20 15.6 C 19.4 16.2, 19 16.6, 18.8 17" />
            <Line d="M20 15.6 C 20.6 16.2, 21 16.6, 21.2 17" />
            {/* The lobes, each closed with a little overshoot */}
            <Line d="M18.8 17 C 14.8 18, 11.2 21.4, 10.3 25.8 C 9.4 30, 11.2 33.8, 14.4 34.4 C 17.2 34.9, 18.8 32.8, 19.1 29.6 C 19.4 26.4, 19.3 21, 18.9 16.9" />
            <Line d="M21.2 17 C 25.2 18, 28.8 21.4, 29.7 25.8 C 30.6 30, 28.8 33.8, 25.6 34.4 C 22.8 34.9, 21.2 32.8, 20.9 29.6 C 20.6 26.4, 20.7 21, 21.1 16.9" />
        </>
    ),
    /* Serotonin: a thermometer, well up past its marks. */
    serotonin: (
        <>
            <path
                className={WASH}
                stroke="none"
                d="M17.6 9 C 17.6 7.4, 18.6 6.4, 20 6.4 C 21.4 6.4, 22.4 7.4, 22.4 9 L 22.4 25 C 24.6 26.4, 25.8 28.6, 25.8 31 C 25.8 34.2, 23.2 36.6, 20 36.6 C 16.8 36.6, 14.2 34.2, 14.2 31 C 14.2 28.6, 15.4 26.4, 17.6 25 Z"
            />
            <path
                className={SHADE}
                stroke="none"
                d="M18.9 15.6 C 19.6 15.5, 20.4 15.5, 21.1 15.6 L 21.1 26.2 C 23 27.2, 23.9 28.9, 23.9 30.9 C 23.9 33.2, 22.1 34.8, 20 34.8 C 17.9 34.8, 16.1 33.2, 16.1 30.9 C 16.1 28.9, 17 27.2, 18.9 26.2 Z"
            />
            {/* The tube and its bulb, drawn in one go */}
            <Line d="M17.6 9 C 17.6 7.4, 18.6 6.4, 20 6.4 C 21.4 6.4, 22.4 7.4, 22.4 9 C 22.4 14.4, 22.4 19.8, 22.4 25 C 24.6 26.4, 25.8 28.6, 25.8 31 C 25.8 34.2, 23.2 36.6, 20 36.6 C 16.8 36.6, 14.2 34.2, 14.2 31 C 14.2 28.6, 15.4 26.4, 17.6 25 C 17.6 19.8, 17.6 14.4, 17.7 9.2" />
            {/* Its marks, and the heat coming off the top */}
            <Line d="M24 12.4 L 27.4 12.4 M24 16.4 L 26.2 16.4 M24 20.4 L 27.4 20.4" w={1.3} />
            <Line d="M11.6 10 C 10.2 11.4, 10.2 13, 11.6 14.4 M8.4 8.4 C 6.4 10.6, 6.4 13.8, 8.4 16" w={1.3} />
        </>
    ),
    /* An MAOI with what releases: the pressure gauge gone round to the top. */
    'maoi-pressor': (
        <>
            <path
                className={WASH}
                stroke="none"
                d="M20 7.2 C 27.6 7.2, 33.4 13, 33.4 20.4 C 33.4 27.8, 27.6 33.6, 20 33.6 C 12.4 33.6, 6.6 27.8, 6.6 20.4 C 6.6 13, 12.4 7.2, 20 7.2 Z"
            />
            <path className={SHADE} stroke="none" d="M20 20.4 L 31.8 13.6 C 33 15.6, 33.4 18, 33.4 20.4 C 33.4 23, 32.8 25.2, 31.6 27.2 Z" />
            {/* The face, its marks, and the needle swung high */}
            <Line d="M20 7.2 C 27.6 7.2, 33.4 13, 33.4 20.4 C 33.4 27.8, 27.6 33.6, 20 33.6 C 12.4 33.6, 6.6 27.8, 6.6 20.4 C 6.6 13, 12.4 7.2, 20.4 7.3" />
            <Line d="M12.4 13.4 L 14.2 15 M20 10.2 L 20 12.4 M27.6 13.4 L 25.8 15 M30.6 20.4 L 28.4 20.4" w={1.3} />
            <Line d="M20 20.4 C 23.4 18, 26.4 15.6, 29.2 13.2" />
            <Line d="M18.6 20.4 C 18.6 19.6, 19.2 19, 20 19 C 20.8 19, 21.4 19.6, 21.4 20.4 C 21.4 21.2, 20.8 21.8, 20 21.8 C 19.2 21.8, 18.6 21.2, 18.7 20.5" w={1.4} />
        </>
    ),
};

export default function MechanismFigure({ id }: { id: string }) {
    const drawing = DRAWINGS[id];
    if (!drawing) return null;
    return (
        <svg
            className="why-figure"
            viewBox="0 0 40 40"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            {drawing}
        </svg>
    );
}
