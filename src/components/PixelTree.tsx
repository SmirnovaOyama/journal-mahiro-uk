import React from 'react';
import { useChristmas } from '../lib/season';

/**
 * A pixel Christmas tree with presents under it, in December: drawn faintly
 * into the page's background, in the corner the page leaves free, so it is
 * there when the eye wanders and never in the way of what is being read. It
 * sits behind everything and takes no clicks.
 *
 * Same pixel grain and outline rule as the cats: each object's edge is its own
 * colour a few steps darker, the tree's tiers outlined only along their lower
 * hem so they read as boughs stacked on each other. The baubles, the presents
 * and the star take their colours from the cats, the hat and the lights.
 *
 * Legend: G bough  g bough in shadow  k bough's edge  T trunk  t its edge
 *         Y gold (star, ribbon, bauble)  y its edge   R red  r its edge
 *         B blue  b its edge   P pink  p its edge   W white  w its edge
 */
const TREE = [
    '.............Y.............',
    '............YYY............',
    '.............Yy............',
    '.............k.............',
    '............kGk............',
    '...........kGGgk...........',
    '...........kGRgk...........',
    '..........kGGGGgk..........',
    '.........kGGGGGggk.........',
    '.........kGGGGGggk.........',
    '........kkGkkGkkgkk........',
    '.........kkGGkGgYk.........',
    '........kGBGGGGgggk........',
    '.......kGGGGGGGGgggk.......',
    '.......kGGGGGGGGgggk.......',
    '......kGGGGGGPGGggggk......',
    '.....kGGGGGGGGGGgggggk.....',
    '....kkkGkkGkkGkkGkkgkkk....',
    '......kkGGkGGkGGkgRkk......',
    '.....kGGYGGGGGGGgggggk.....',
    '....kGGGGGGGGGGGGgggggk....',
    '....kGGGGGGGBGGGGgggggk....',
    '...kGGGGGGGGGGGGGggggggk...',
    '..kGGRGGGGGGGGGGYGggkgPgk..',
    '.kGGGGGGGGGGGGGGGGgkwkgkwk.',
    'kkkkGkkkkkGkkkkkGkkkkwkwkkk',
    '...yk..y..k.ttttk.bbbBwBbbb',
    '....y.y.....tTTt..bBBBWBBBb',
    '.rrrRyRrrr..tTTt..wWWWWWWWw',
    '.rRRRYRRRr.rtTtr..bBBBWBBBb',
    '.yYYYYYYYy..rtrt..bBBBWBBBb',
    '.rRRRYRRrpppPrPpppbBBBWBBBb',
    '.rRRRYRRrpPPPRPPPpbBBBWBBBb',
    '.rRRRYRRrrRRRRRRRrbBBBWBBBb',
    '.rRRRYRRrpPPPRPPPpbBBBWBBBb',
    '.rrrryrrrpppprppppbbbbwbbbb',
];

const FILL: Record<string, string> = {
    G: 'var(--pixel-holly)',
    g: 'var(--pixel-bough-shade)',
    k: 'var(--pixel-bough-edge)',
    T: 'var(--pixel-trunk)',
    t: 'var(--pixel-trunk-edge)',
    Y: 'var(--pixel-gold)',
    y: 'var(--pixel-gold-edge)',
    R: 'var(--pixel-hat)',
    r: 'var(--pixel-hat-edge)',
    B: 'var(--pixel-blue)',
    b: 'var(--pixel-blue-edge)',
    P: 'var(--pixel-pink)',
    p: 'var(--pixel-pink-edge)',
    W: 'var(--pixel-white)',
    w: 'var(--pixel-white-edge)',
};

const W = TREE[0].length;
const H = TREE.length;

/** Drawn once: the tree never changes, only whether it shows. */
const PIXELS = TREE.flatMap((row, y) =>
    [...row].flatMap((ch, x) =>
        FILL[ch] ? [<rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={FILL[ch]} />] : [],
    ),
);

const PixelTree: React.FC = () => {
    const on = useChristmas().tree;
    if (!on) return null;
    return (
        <svg
            className="pixel-tree"
            aria-hidden="true"
            viewBox={`0 0 ${W} ${H}`}
            width={W * 3}
            height={H * 3}
            shapeRendering="crispEdges"
        >
            {PIXELS}
        </svg>
    );
};

export default PixelTree;
