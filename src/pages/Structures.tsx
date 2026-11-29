import { Children, useEffect, useMemo, useState, type ReactNode } from 'react';
import PageHeader, { PAGE_COLUMN } from '../components/PageHeader';
import { Formula } from '../components/Formula';
import { loadStructure } from '../components/Molecule';
import { tokenOf } from '../components/StructureViewer';
import { molToSvg, type DrawOptions, type Mol } from '../lib/molsvg';
import { tr } from '../lib/i18n';
import { Link } from '../components/Link';
import { ChevronRight } from '../components/icons';

/* How to read the drawings of molecules the site shows, from nothing: for
   someone who left chemistry behind at school, or never had it. The rules
   (lines, corners, hidden hydrogens, letters, double lines, rings), the
   small parts that come up again and again, wedges, charges and salts, the
   formula, two drawings read together a step at a time (caffeine and
   amphetamine), the colours of 3D, what a drawing can't say, and a short
   glossary.

   Every picture is drawn by the same renderer as the substance pages
   (lib/molsvg.ts), from small molecules laid out here by hand, so what is
   taught is exactly what the reader will meet. Opened from a structure's
   page and from Settings, About. */

/* ── the molecules ─────────────────────────────────────────────────────── */

// Laid out as PubChem lays them out: a bond is 100, y up.
const ZX = 86.6; // a zigzag's step across
const ZY = 50; // and up

const at = (el: string, x: number, y: number, h = 0, c = 0): Mol['a'][number] => [el, x, y, h, c];

const butane: Mol = {
    a: [at('C', 0, 0, 3), at('C', ZX, ZY, 2), at('C', 2 * ZX, 0, 2), at('C', 3 * ZX, ZY, 3)],
    b: [
        [0, 1, 1, 0],
        [1, 2, 1, 0],
        [2, 3, 1, 0],
    ],
};

const ethanol: Mol = {
    a: [at('C', 0, 0, 3), at('C', ZX, ZY, 2), at('O', 2 * ZX, 0, 1)],
    b: [
        [0, 1, 1, 0],
        [1, 2, 1, 0],
    ],
};

/** Ethanol with every atom drawn: H–C–C–O–H, the hydrogens above and below. */
const ethanolFull: Mol = {
    a: [
        at('C', 0, 0),
        at('C', 100, 0),
        at('O', 200, 0, 1),
        at('H', -100, 0),
        at('H', 0, 100),
        at('H', 0, -100),
        at('H', 100, 100),
        at('H', 100, -100),
    ],
    b: [
        [0, 1, 1, 0],
        [1, 2, 1, 0],
        [0, 3, 1, 0],
        [0, 4, 1, 0],
        [0, 5, 1, 0],
        [1, 6, 1, 0],
        [1, 7, 1, 0],
    ],
};

const dimethylEther: Mol = {
    a: [at('C', 0, 0, 3), at('O', ZX, ZY), at('C', 2 * ZX, 0, 3)],
    b: [
        [0, 1, 1, 0],
        [1, 2, 1, 0],
    ],
};

const aminoethanol: Mol = {
    a: [at('O', 0, 0, 1), at('C', ZX, ZY, 2), at('C', 2 * ZX, 0, 2), at('N', 3 * ZX, ZY, 2)],
    b: [
        [0, 1, 1, 0],
        [1, 2, 1, 0],
        [2, 3, 1, 0],
    ],
};

const twoCarbons = (order: number): Mol => ({
    a: [at('C', 0, 0, 4 - order), at('C', 100, 0, 4 - order)],
    b: [[0, 1, order, 0]],
});

/** A hexagon standing on a point, its corners from the top, clockwise. */
const hexagon = (orders: number[]): Mol => ({
    a: orders.map((_, k) => {
        const t = Math.PI / 2 - (k * Math.PI) / 3;
        return at('C', Math.round(100 * Math.cos(t)), Math.round(100 * Math.sin(t)), orders[k] === 2 || orders[(k + 5) % 6] === 2 ? 1 : 2);
    }),
    b: orders.map((o, k) => [k, (k + 1) % 6, o, 0] as [number, number, number, number]),
});
const cyclohexane = hexagon([1, 1, 1, 1, 1, 1]);
const benzene = hexagon([2, 1, 2, 1, 2, 1]);

/** 2-Aminobutane, one way round and the other: its middle carbon holds a
 *  methyl, an ethyl, an NH₂ and an H, the last two out of the page. Which
 *  of the two comes towards the reader is all that tells them apart. */
const handed = (nearN: boolean): Mol => ({
    a: [at('C', 0, 0), at('C', -ZX, -ZY, 3), at('C', ZX, -ZY, 2), at('C', 2 * ZX, 0, 3), at('N', -ZX, ZY, 2), at('H', 0, 100)],
    b: [
        [0, 1, 1, 0],
        [0, 2, 1, 0],
        [2, 3, 1, 0],
        [0, 4, 1, nearN ? 1 : 6],
        [0, 5, 1, nearN ? 6 : 1],
    ],
});

const numbered = (n: number) => Array.from({ length: n }, (_, k) => ({ atom: k, text: String(k + 1) }));

type Bond = Mol['b'][number];
const single = (i: number, j: number): Bond => [i, j, 1, 0];

/** Three lines meeting at one carbon: isobutane. */
const branch: Mol = {
    a: [at('C', 0, 0, 1), at('C', 0, 100, 3), at('C', -ZX, -ZY, 3), at('C', ZX, -ZY, 3)],
    b: [single(0, 1), single(0, 2), single(0, 3)],
};

/** Nitrogen at the end of a chain, in its middle, and holding three. */
const amineEnd: Mol = { a: [at('C', 0, 0, 3), at('C', ZX, ZY, 2), at('N', 2 * ZX, 0, 2)], b: [single(0, 1), single(1, 2)] };
const amineMid: Mol = { a: [at('C', 0, 0, 3), at('N', ZX, ZY, 1), at('C', 2 * ZX, 0, 3)], b: [single(0, 1), single(1, 2)] };
const amineThree: Mol = {
    a: [at('N', 0, 0), at('C', 0, 100, 3), at('C', -ZX, -ZY, 3), at('C', ZX, -ZY, 3)],
    b: [single(0, 1), single(0, 2), single(0, 3)],
};

/** Acetone: a C=O between two carbons. */
const acetone: Mol = {
    a: [at('C', 0, 0, 3), at('C', ZX, ZY), at('C', 2 * ZX, 0, 3), at('O', ZX, ZY + 100)],
    b: [single(0, 1), single(1, 2), [1, 3, 2, 0]],
};
/** Acetic acid: a COOH. */
const aceticAcid: Mol = {
    a: [at('C', 0, 0, 3), at('C', ZX, ZY), at('O', ZX, ZY + 100), at('O', 2 * ZX, 0, 1)],
    b: [single(0, 1), [1, 2, 2, 0], single(1, 3)],
};

/** A benzene ring with something on its top corner. */
const onRing = (extra: Mol['a'], bonds: Bond[]): Mol => {
    const ring = hexagon([2, 1, 2, 1, 2, 1]);
    ring.a[0] = at('C', ring.a[0][1], ring.a[0][2]);
    return { a: [...ring.a, ...extra], b: [...ring.b, ...bonds] };
};
const anisole = onRing([at('O', 0, 200), at('C', ZX, 250, 3)], [single(0, 6), single(6, 7)]);
const chlorobenzene = onRing([at('Cl', 0, 200)], [single(0, 6)]);

/** Ethylamine, and as its hydrochloride: the N takes an H⁺ and a charge,
 *  and the chloride stands beside it, held by nothing but that charge. */
const base: Mol = { a: [at('C', 0, 0, 3), at('C', ZX, ZY, 2), at('N', 2 * ZX, 0, 2)], b: [single(0, 1), single(1, 2)] };
const salt: Mol = {
    a: [at('C', 0, 0, 3), at('C', ZX, ZY, 2), at('N', 2 * ZX, 0, 3, 1), at('Cl', 2 * ZX + 190, 0, 0, -1)],
    b: [single(0, 1), single(1, 2)],
};

/* ── pieces of the page ────────────────────────────────────────────────── */

/** Renderer units to pixels: every picture on the page at one scale. */
const PX = 1.1;

function Drawn({ mol, opts, label, scale = PX, dim }: { mol: Mol; opts?: DrawOptions; label: string; scale?: number; dim?: boolean }) {
    const markup = useMemo(() => molToSvg(mol, opts), [mol, opts]);
    const vb = markup.match(/viewBox="([^"]+)"/)?.[1].split(' ').map(Number) ?? [0, 0, 100, 100];
    return (
        <span
            className={`guide-mol molecule-ink ${dim && opts?.marks?.length ? 'guide-dim' : ''}`}
            role="img"
            aria-label={label}
            style={{ width: `calc(${(vb[2] * scale).toFixed(1)}px * var(--guide-scale, 1))`, aspectRatio: `${vb[2]} / ${vb[3]}` }}
            dangerouslySetInnerHTML={{ __html: markup }}
        />
    );
}

function Pane({ caption, children }: { caption?: ReactNode; children: ReactNode }) {
    return (
        <div className="guide-pane">
            <div className="guide-pane-art">{children}</div>
            {caption && <span className="guide-caption">{caption}</span>}
        </div>
    );
}

function Figure({ children, arrow, note }: { children: ReactNode; arrow?: boolean; note?: string }) {
    return (
        <figure className="guide-figure">
            <div className="guide-row">
                {Children.toArray(children).map((c, i) => (
                    <div key={i} className="contents">
                        {i > 0 && arrow && (
                            <span className="guide-arrow" aria-hidden="true">
                                →
                            </span>
                        )}
                        {c}
                    </div>
                ))}
            </div>
            {note && <figcaption className="guide-note">{note}</figcaption>}
        </figure>
    );
}

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
    return (
        <section className="guide-step" aria-labelledby={`guide-${n}`}>
            <h2 id={`guide-${n}`} className="guide-heading">
                <span className="guide-number" aria-hidden="true">
                    {String(n).padStart(2, '0')}
                </span>
                {title}
            </h2>
            {children}
        </section>
    );
}

/** One atom and the bonds it holds, as stubs around its letter. */
function Valence({ el, n }: { el: string; n: number }) {
    const r1 = 9,
        r2 = 17;
    const start = n === 1 ? 0 : n === 2 ? 0 : n === 3 ? -90 : -45;
    const step = 360 / n;
    return (
        <svg className="guide-valence" viewBox="-20 -20 40 40" aria-hidden="true">
            {Array.from({ length: n }, (_, k) => {
                const t = ((start + k * step) * Math.PI) / 180;
                return <line key={k} x1={r1 * Math.cos(t)} y1={r1 * Math.sin(t)} x2={r2 * Math.cos(t)} y2={r2 * Math.sin(t)} />;
            })}
            <text x="0" y="0" textAnchor="middle" dy="0.35em">
                {el}
            </text>
        </svg>
    );
}

const ELEMENTS: [string, string][] = [
    ['C', 'Carbon'],
    ['H', 'Hydrogen'],
    ['O', 'Oxygen'],
    ['N', 'Nitrogen'],
    ['S', 'Sulfur'],
    ['P', 'Phosphorus'],
    ['F', 'Fluorine'],
    ['Cl', 'Chlorine'],
    ['Br', 'Bromine'],
    ['I', 'Iodine'],
];
const elementName = (en: string) => tr(en, undefined, 'element');

function ElementChips({ only }: { only?: (el: string) => boolean }) {
    return (
        <ul className="guide-chips structure-stage structure-foot">
            {ELEMENTS.filter(([el]) => !only || only(el)).map(([el, en]) => (
                <li key={el} className="chip chip-static">
                    <span className="structure-dot" style={{ background: `var(${tokenOf(el)})` }} />
                    <b>{el}</b>
                    {elementName(en)}
                </li>
            ))}
        </ul>
    );
}

/** A substance's own drawing from the catalogue, the one its page shows. */
function useCatalogue(id: string): Mol | null {
    const [mol, setMol] = useState<Mol | null>(null);
    useEffect(() => {
        let live = true;
        loadStructure(id).then(s => live && s && setMol(s));
        return () => {
            live = false;
        };
    }, [id]);
    return mol;
}

function Catalogue({ id, label, marks, scale, dim }: { id: string; label: string; marks?: DrawOptions['marks']; scale?: number; dim?: boolean }) {
    const mol = useCatalogue(id);
    const opts = useMemo(() => ({ marks }), [marks]);
    return mol ? <Drawn mol={mol} opts={opts} scale={scale} dim={dim} label={label} /> : <span className="guide-wait" />;
}

/* A drawing read a step at a time: each step marks its part of it. Atom
   numbers are those of the site's own drawing (PubChem's layout). */
interface ReadStep {
    text: () => string;
    marks: DrawOptions['marks'];
}
const dots = (...atoms: number[]) => atoms.map(atom => ({ atom }));
const counted = (...atoms: number[]) => atoms.map((atom, k) => ({ atom, text: String(k + 1) }));

const CAFFEINE: ReadStep[] = [
    { text: () => tr('Two rings sharing one side: a hexagon and a pentagon.'), marks: dots(6, 7, 8, 9, 10) },
    { text: () => tr('Four N: four nitrogens, two in each ring.'), marks: dots(2, 3, 4, 5) },
    { text: () => tr('Two O, each on a double line: two oxygens held by double bonds.'), marks: dots(0, 1) },
    { text: () => tr('Three short lines off the N’s, ending in nothing: each is a carbon with three hydrogens.'), marks: dots(11, 12, 13) },
    { text: () => tr('Count every corner and bare end and you get 8 carbons, just as C₈H₁₀N₄O₂ says.'), marks: counted(6, 7, 8, 9, 10, 11, 12, 13) },
];

const AMPHETAMINE: ReadStep[] = [
    { text: () => tr('A hexagon with three inner lines: a benzene ring, six carbons.'), marks: dots(3, 5, 6, 7, 8, 9) },
    { text: () => tr('Off the ring, a short chain of three carbons: two corners and a bare end.'), marks: dots(2, 1, 4) },
    { text: () => tr('An NH₂ on the chain’s middle carbon: an amine, the part that makes it a base.'), marks: dots(0) },
    {
        text: () => tr('That middle carbon holds four different things: the ring’s side, a CH₃, the NH₂ and a hidden H. It is where amphetamine’s two mirror forms part ways.'),
        marks: dots(1),
    },
    {
        text: () => tr('Count it up: 9 carbons; 5 hydrogens on the ring, 2 + 1 + 3 on the chain and 2 on the N make 13; and one N. That is C₉H₁₃N.'),
        marks: counted(3, 5, 7, 9, 8, 6, 2, 1, 4),
    },
];

const ESTRADIOL_VALERATE: ReadStep[] = [
    {
        text: () => tr('Four rings joined edge to edge, three hexagons and a pentagon: the steroid skeleton. Estrogens, testosterone, progesterone and cortisol are all built on it.'),
        marks: dots(14, 16, 18, 21, 20, 17, 15, 12, 5, 6, 10, 8, 3, 4, 9, 11, 7),
    },
    { text: () => tr('The first ring has three inner lines: a benzene ring. Among the steroid hormones, only the estrogens have one.'), marks: dots(14, 16, 18, 21, 20, 17) },
    { text: () => tr('An HO on that ring: one of estradiol’s two OH groups, and a key part of how it fits the estrogen receptor.'), marks: dots(2) },
    {
        text: () => tr('Wedges and dashes where the rings join, and a CH₃ on a wedge (the bare end): they fix which way each ring bends in space. Only this one arrangement is estradiol.'),
        marks: dots(3, 4, 5, 6, 13),
    },
    {
        text: () => tr('On the pentagon, where estradiol has its second OH, the O instead carries a C=O and a chain of four more carbons. That is valeric acid joined on as an ester: the valerate.'),
        marks: dots(0, 1, 19, 22, 23, 24, 25),
    },
    {
        text: () => tr('Why it is there: the chain makes the molecule oily, so injected into muscle it seeps out slowly over days. In the body the ester is cut off, and what acts is estradiol itself.'),
        marks: dots(19, 22, 23, 24, 25),
    },
    {
        text: () => tr('Count it up: 18 carbons in the steroid and 5 in the valerate make 23; and three O, one in the OH and two in the ester. That is C₂₃H₃₂O₃.'),
        marks: dots(0, 1, 2),
    },
];

function Walkthrough({ id, steps, formula, label, scale = 1.45 }: { id: string; steps: ReadStep[]; formula: string; label: string; scale?: number }) {
    const [step, setStep] = useState(0);
    return (
        <div className="guide-try">
            <figure className="guide-figure">
                <div className="guide-row">
                    <Catalogue id={id} marks={steps[step].marks} scale={scale} dim label={label} />
                </div>
                <figcaption className="guide-note">
                    <Formula of={formula} />
                </figcaption>
            </figure>
            <ol className="guide-read">
                {steps.map((s, i) => (
                    <li key={i}>
                        <button type="button" aria-pressed={step === i} className={`guide-read-step ${step === i ? 'is-on' : ''}`} onClick={() => setStep(i)}>
                            <span className="guide-read-n" aria-hidden="true">
                                {i + 1}
                            </span>
                            <span>{s.text()}</span>
                        </button>
                    </li>
                ))}
            </ol>
        </div>
    );
}

/** A small part, drawn on a short chain, with what it is and where it's met. */
function Part({ mol, opts, name, says }: { mol: Mol; opts?: DrawOptions; name: string; says: string }) {
    return (
        <li className="guide-part">
            <span className="guide-part-art">
                <Drawn mol={mol} opts={opts} scale={0.85} dim label={name} />
            </span>
            <span className="min-w-0">
                <span className="block font-medium">{name}</span>
                <span className="block text-[13px] leading-relaxed text-[var(--text-muted)]">{says}</span>
            </span>
        </li>
    );
}

/* ── the page ──────────────────────────────────────────────────────────── */

export function StructuresGuide() {
    useEffect(() => {
        document.title = `${tr('How to read a structure')} · Oyama Journal`;
    }, []);

    const asDrawn = tr('As drawn');
    const writtenOut = tr('Written out');
    let n = 0;
    const next = () => ++n;

    return (
        <div className="relative md:pb-32">
            <PageHeader backTo title={tr('How to read a structure')} />
            <article className={`${PAGE_COLUMN} guide pb-16 text-[var(--text)]`}>
                <header className="guide-hero">
                    <p>
                        {tr('The drawing at the top of a substance’s page is a map of one molecule: which atoms it is made of, and which hold on to which. Chemists leave out whatever can be worked out, so all that is left is a few bare lines. A handful of rules is enough to read almost every drawing here, and no chemistry is needed.')}
                    </p>
                    <p>{tr('Read it from the top, a section at a time. Each rule builds on the one before, and at the end three real drawings from this site are read together, a step at a time.')}</p>
                </header>

                <Step n={next()} title={tr('A line is a bond')}>
                    <p>{tr('Atoms are the tiny pieces everything is made of. Two atoms holding on to each other is called a bond, and every line in the drawing is one bond.')}</p>
                    <p>
                        {tr('There are about a hundred kinds of atom, each with a short name of one or two letters: C for carbon, H for hydrogen, O for oxygen, N for nitrogen. Almost every drug is built from just these four, with now and then a few others. A molecule is a group of atoms held together by bonds, and a substance is a great many of the same molecule.')}
                    </p>
                    <p>{tr('Writing every atom out takes room and hides the shape, so chemists keep only the lines, the skeleton of the molecule. That is why this kind of drawing is called a skeletal formula.')}</p>
                </Step>

                <Step n={next()} title={tr('Every corner is a carbon')}>
                    <p>
                        {tr('Wherever a line bends, or stops without a letter, there is a carbon atom (C). These molecules have so much carbon that writing every C would only clutter the drawing, so it is left out. The zigzag below has four ends and corners: four carbons in a row.')}
                    </p>
                    <Figure arrow>
                        <Pane caption={asDrawn}>
                            <Drawn mol={butane} opts={{ marks: numbered(4) }} scale={1} label={tr('A zigzag line with four numbered points')} />
                        </Pane>
                        <Pane caption={writtenOut}>
                            <Drawn mol={butane} opts={{ carbons: true }} scale={0.88} label="H₃C–CH₂–CH₂–CH₃" />
                        </Pane>
                    </Figure>
                    <p>
                        {tr('A chain is drawn as a zigzag, not a straight line, because the bonds around a carbon really do spread out at an angle. Where three or four lines meet at one point, that point is still a single carbon: the chain branches there.')}
                    </p>
                    <Figure note={tr('Three lines meet at the middle: one carbon, with three more around it')}>
                        <Pane>
                            <Drawn mol={branch} opts={{ marks: [{ atom: 0 }] }} label={tr('Three lines meeting at one point')} />
                        </Pane>
                    </Figure>
                </Step>

                <Step n={next()} title={tr('The hydrogens are hidden')}>
                    <p>
                        {tr('Each kind of atom always holds the same number of bonds, and carbon always holds four. Where fewer than four lines meet at a corner, the rest are hydrogens (H), and they are not drawn. A carbon at the end of a line has one line, so it carries three hydrogens; one in the middle has two lines, and two hydrogens.')}
                    </p>
                    <Figure arrow note={tr('Ethanol, the alcohol in drinks')}>
                        <Pane caption={asDrawn}>
                            <Drawn mol={ethanol} label={tr('Ethanol, as drawn')} />
                        </Pane>
                        <Pane caption={tr('Every atom')}>
                            <Drawn mol={ethanolFull} opts={{ carbons: true, explicitH: true }} scale={0.88} label={tr('Ethanol, with every atom drawn')} />
                        </Pane>
                    </Figure>
                    <div>
                        <h3 className="group-heading">{tr('How many bonds each atom holds')}</h3>
                        <ul className="guide-rows">
                            {(
                                [
                                    ['H', 'Hydrogen', 1],
                                    ['O', 'Oxygen', 2],
                                    ['N', 'Nitrogen', 3],
                                    ['C', 'Carbon', 4],
                                ] as const
                            ).map(([el, en, k]) => (
                                <li key={el}>
                                    <Valence el={el} n={k} />
                                    <span className="flex-1">{elementName(en)}</span>
                                    <span className="guide-rows-value">{k === 1 ? tr('1 bond') : tr('{0} bonds', { 0: k })}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <p>
                        {tr('So for any corner: four, take away the lines that meet there, is how many hydrogens it carries. In the zigzag above, the two ends carry three each and the two corners two each: 3 + 2 + 2 + 3 = 10 hydrogens in all.')}
                    </p>
                    <p>{tr('The four numbers in the table are worth remembering. With them alone you can rebuild every hidden atom in a drawing.')}</p>
                </Step>

                <Step n={next()} title={tr('Letters are other atoms')}>
                    <p>
                        {tr('An atom that isn’t carbon is written as its letter, and the hydrogens on it are written right beside it: OH is an oxygen with one hydrogen, NH₂ a nitrogen with two.')}
                    </p>
                    <Figure note={tr('An OH, two carbons, and an NH₂')}>
                        <Pane>
                            <Drawn mol={aminoethanol} scale={1.25} label="HO–CH₂–CH₂–NH₂" />
                        </Pane>
                    </Figure>
                    <p>
                        {tr('The same counting works for letters. Nitrogen holds three bonds, so at the end of a chain it is NH₂, in the middle of one NH, and holding three lines just N, with no hydrogen left over.')}
                    </p>
                    <Figure>
                        <Pane caption={tr('At an end')}>
                            <Drawn mol={amineEnd} scale={1} label="CH₃–CH₂–NH₂" />
                        </Pane>
                        <Pane caption={tr('In the middle')}>
                            <Drawn mol={amineMid} scale={1} label="CH₃–NH–CH₃" />
                        </Pane>
                        <Pane caption={tr('Holding three')}>
                            <Drawn mol={amineThree} scale={1} label="N(CH₃)₃" />
                        </Pane>
                    </Figure>
                    <p>{tr('The letters you will meet most often here:')}</p>
                    <ElementChips only={el => el !== 'C' && el !== 'H'} />
                    <p>{tr('F, Cl, Br and I hold one bond each, just as H does, so they always sit at the end of a line.')}</p>
                </Step>

                <Step n={next()} title={tr('Two or three lines: a double or triple bond')}>
                    <p>
                        {tr('Sometimes two atoms share two bonds, drawn as two lines side by side, or even three. These still count towards the four bonds a carbon holds, so the more lines, the fewer hydrogens are left.')}
                    </p>
                    <Figure>
                        <Pane caption={tr('Single', undefined, 'bond')}>
                            <Drawn mol={twoCarbons(1)} opts={{ carbons: true }} scale={0.95} label="H₃C–CH₃" />
                        </Pane>
                        <Pane caption={tr('Double', undefined, 'bond')}>
                            <Drawn mol={twoCarbons(2)} opts={{ carbons: true }} scale={0.95} label="H₂C=CH₂" />
                        </Pane>
                        <Pane caption={tr('Triple', undefined, 'bond')}>
                            <Drawn mol={twoCarbons(3)} opts={{ carbons: true }} scale={0.95} label="HC≡CH" />
                        </Pane>
                    </Figure>
                    <p>
                        {tr('A double line counts as two of an atom’s bonds, a triple as three. So an oxygen on a double line (C=O) has used both of its bonds and carries no hydrogen. Triple bonds are rare in drugs; double bonds are everywhere.')}
                    </p>
                </Step>

                <Step n={next()} title={tr('A closed shape is a ring')}>
                    <p>{tr('When the lines close into a shape, the atoms form a ring. A hexagon with no letters is six carbons holding hands in a circle.')}</p>
                    <Figure>
                        <Pane caption={tr('Six carbons in a ring')}>
                            <Drawn mol={cyclohexane} opts={{ marks: numbered(6) }} label={tr('A hexagon with six numbered corners')} />
                        </Pane>
                        <Pane caption={tr('A benzene ring')}>
                            <Drawn mol={benzene} label={tr('A benzene ring')} />
                        </Pane>
                    </Figure>
                    <p>
                        {tr('A hexagon with a short inner line on every other side, three double bonds in all, is a benzene ring: flat, very stable, and found in a great many drugs, from amphetamine to MDMA. Some books draw it as a hexagon with a circle inside, which means the same. A letter at a ring’s corner means that atom sits in the ring in place of a carbon.')}
                    </p>
                    <p>
                        {tr('Rings come in other sizes too, most often five. Two rings can share a side, joined like the pages of an open book. A benzene ring joined to a five-sided ring with an N in it is called indole, and it is the heart of DMT, psilocybin and LSD.')}
                    </p>
                    <Figure note={tr('DMT: the two joined rings on the left are indole; the NH is the N in the five-sided ring')}>
                        <Pane>
                            <Catalogue id="dmt" marks={dots(1)} label="DMT" />
                        </Pane>
                    </Figure>
                </Step>

                <Step n={next()} title={tr('Small parts that come up again and again')}>
                    <p>
                        {tr('A few little groups of atoms turn up in drug after drug. Chemists call them functional groups. Knowing them by sight is like knowing common words: you start reading whole pieces at a glance instead of atom by atom.')}
                    </p>
                    <ul className="guide-parts">
                        <Part mol={ethanol} opts={{ marks: dots(2) }} name={tr('OH: a hydroxyl')} says={tr('Makes an alcohol. Helps a molecule mix with water. In ethanol, and in many medicines.')} />
                        <Part mol={amineEnd} opts={{ marks: dots(2) }} name={tr('NH₂, NH or N: an amine')} says={tr('A nitrogen with carbons around it. Most drugs that act on the brain have one: amphetamines, tryptamines, opioids.')} />
                        <Part mol={acetone} opts={{ marks: dots(3) }} name={tr('C=O: a carbonyl')} says={tr('An oxygen on a double line. In ketamine, caffeine, and many more.')} />
                        <Part mol={aceticAcid} opts={{ marks: dots(2, 3) }} name={tr('COOH: an acid')} says={tr('A C=O and an OH on one carbon. Makes the molecule an acid, as in GHB.')} />
                        <Part mol={anisole} opts={{ marks: dots(6) }} name={tr('O between two carbons: an ether')} says={tr('On a ring as OCH₃ (a methoxy) it is in mescaline and the 2C family; MDMA’s ring carries two O’s.')} />
                        <Part mol={chlorobenzene} opts={{ marks: dots(6) }} name={tr('F, Cl, Br on a ring')} says={tr('One atom at the end of a line. Common in medicines: diazepam carries a Cl.')} />
                    </ul>
                </Step>

                <Step n={next()} title={tr('Wedges come towards you')}>
                    <p>
                        {tr('A molecule isn’t flat, but paper is. A solid wedge is a bond coming up out of the page towards you; a row of short dashes is one going back behind it. The two drawings below differ only in that, and they are mirror images of each other, like your left and right hands.')}
                    </p>
                    <Figure>
                        <Pane caption={tr('One form')}>
                            <Drawn mol={handed(true)} opts={{ explicitH: true }} label={tr('NH₂ on a wedge, H on dashes')} />
                        </Pane>
                        <Pane caption={tr('Its mirror image')}>
                            <Drawn mol={handed(false)} opts={{ explicitH: true }} label={tr('H on a wedge, NH₂ on dashes')} />
                        </Pane>
                    </Figure>
                    <p>
                        {tr('This only matters at a carbon holding four different things. Such a carbon can be built two ways that are mirror images, and no turning makes one into the other, just as a left glove never fits a right hand. A plain line says nothing about which way a bond points; where no wedge is drawn, the drawing is of either form, or of the two mixed.')}
                    </p>
                    <p>
                        {tr('Mirror twins can act quite differently in the body: of amphetamine’s two, dextroamphetamine is by far the stronger stimulant. Switch a structure’s page to 3D to see the molecule as it really stands.')}
                    </p>
                </Step>

                <Step n={next()} title={tr('Charges and salts')}>
                    <p>
                        {tr('A small + or − beside a letter is a charge: that atom has one electron too few or too many. On its own it usually means the drawing is of a salt.')}
                    </p>
                    <p>
                        {tr('Many medicines are sold as salts, because a salt keeps better and dissolves in water. Hydrochloride is the commonest: an amine’s N takes an H from hydrochloric acid and becomes N⁺, and a chloride, Cl⁻, stays beside it. Sulfate, phosphate, tartrate and maleate are other salts made the same way.')}
                    </p>
                    <Figure arrow>
                        <Pane caption={tr('The free base')}>
                            <Drawn mol={base} scale={1} label="CH₃–CH₂–NH₂" />
                        </Pane>
                        <Pane caption={tr('As its hydrochloride')}>
                            <Drawn mol={salt} scale={1} label="CH₃–CH₂–NH₃⁺ Cl⁻" />
                        </Pane>
                    </Figure>
                    <p>
                        {tr('This site draws the molecule itself, the free base. A salt weighs more, and a label’s milligrams are usually of the salt: 10 mg of methylphenidate hydrochloride holds about 8.7 mg of methylphenidate. That is worth knowing when you compare two forms of the same drug.')}
                    </p>
                </Step>

                <Step n={next()} title={tr('The formula counts the atoms')}>
                    <p>
                        {tr('On a substance’s page you will often see a line like C₈H₁₀N₄O₂. That is its molecular formula: which atoms are in the molecule and how many of each, the small number coming after its letter. A letter with no number is just one.')}
                    </p>
                    <div className="guide-formula">
                        {(
                            [
                                ['C', 8, 'Carbon'],
                                ['H', 10, 'Hydrogen'],
                                ['N', 4, 'Nitrogen'],
                                ['O', 2, 'Oxygen'],
                            ] as const
                        ).map(([el, k, en]) => (
                            <span key={el} className="guide-formula-part">
                                <span className="guide-formula-el">
                                    {el}
                                    <sub>{k}</sub>
                                </span>
                                <span className="guide-formula-says">{elementName(en)}</span>
                            </span>
                        ))}
                    </div>
                    <p>
                        {tr('You can work a formula out from a drawing yourself: count the carbons (corners and bare ends), count the hidden hydrogens with the rule of four, add the hydrogens written beside letters, then count each letter. Carbon is written first, hydrogen second, and the rest in alphabetical order.')}
                    </p>
                    <p>
                        {tr('The formula only counts. It doesn’t say what holds on to what: ethanol and dimethyl ether are both C₂H₆O, yet one is in every drink and the other is a gas. That is why the drawing matters.')}
                    </p>
                    <Figure>
                        <Pane
                            caption={
                                <>
                                    {tr('Ethanol')} · <Formula of="C2H6O" />
                                </>
                            }
                        >
                            <Drawn mol={ethanol} label={tr('Ethanol')} />
                        </Pane>
                        <Pane
                            caption={
                                <>
                                    {tr('Dimethyl ether')} · <Formula of="C2H6O" />
                                </>
                            }
                        >
                            <Drawn mol={dimethylEther} label={tr('Dimethyl ether')} />
                        </Pane>
                    </Figure>
                    <p>
                        {tr('The figure after it in g/mol is how heavy the molecule is: 194 for caffeine. It is how a chemist turns a count of molecules into milligrams.')}
                    </p>
                </Step>

                <Step n={next()} title={tr('Try it: caffeine')}>
                    <p>{tr('Here is caffeine as this site draws it. Tap each step to see it marked:')}</p>
                    <Walkthrough id="caffeine" steps={CAFFEINE} formula="C8H10N4O2" label={tr('Caffeine', undefined, 'structure guide')} />
                    <Link to={{ page: 'substance', id: 'caffeine', structure: true }} className="guide-link">
                        {tr('See caffeine in 3D')}
                        <ChevronRight size={16} className="rtl:-scale-x-100" />
                    </Link>
                </Step>

                <Step n={next()} title={tr('Try it: amphetamine')}>
                    <p>{tr('One more, with a ring, a chain and an amine: the shape shared by a whole family of stimulants.')}</p>
                    <Walkthrough id="amphetamine" steps={AMPHETAMINE} formula="C9H13N" label={tr('Amphetamine', undefined, 'structure guide')} />
                    <Link to={{ page: 'substance', id: 'amphetamine', structure: true }} className="guide-link">
                        {tr('See amphetamine in 3D')}
                        <ChevronRight size={16} className="rtl:-scale-x-100" />
                    </Link>
                </Step>

                <Step n={next()} title={tr('Try it: estradiol valerate')}>
                    <p>{tr('A bigger one: four rings, many wedges, and a tail. Big drawings are read the same way, one part at a time.')}</p>
                    <Walkthrough id="estradiol-valerate" steps={ESTRADIOL_VALERATE} formula="C23H32O3" scale={1.05} label={tr('Estradiol valerate', undefined, 'structure guide')} />
                    <Link to={{ page: 'substance', id: 'estradiol-valerate', structure: true }} className="guide-link">
                        {tr('See estradiol valerate in 3D')}
                        <ChevronRight size={16} className="rtl:-scale-x-100" />
                    </Link>
                </Step>

                <Step n={next()} title={tr('The colours in 3D')}>
                    <p>
                        {tr('In 3D the same molecule is balls and rods: each ball an atom, each rod a bond. There the hydrogens are drawn too, and each kind of atom has its colour:')}
                    </p>
                    <ElementChips />
                    <p>{tr('Drag to turn it and pinch to bring it closer. The hydrogens button hides them, which leaves the same skeleton as the flat drawing.')}</p>
                </Step>

                <Step n={next()} title={tr('What a drawing can’t tell you')}>
                    <p>
                        {tr('A drawing says what a substance is, not how strong it is or how safe. Two molecules that look almost alike can act very differently, and one atom moved can make a drug many times stronger: some of the most dangerous drugs differ from milder ones by a line or a letter.')}
                    </p>
                    <p>{tr('So read the drawing for understanding, and for doses and risks read the rest of the substance’s page and the mix checker. Start low.')}</p>
                </Step>

                <section className="guide-step" aria-labelledby="guide-sum">
                    <h2 id="guide-sum" className="guide-heading">
                        {tr('In short')}
                    </h2>
                    <ul className="guide-sum">
                        <li>{tr('A line is a bond.')}</li>
                        <li>{tr('A corner or a bare end is a carbon.')}</li>
                        <li>{tr('Whatever a carbon lacks of four bonds is hydrogens.')}</li>
                        <li>{tr('A letter is that atom, with its own hydrogens beside it.')}</li>
                        <li>{tr('Two or three lines are a double or triple bond.')}</li>
                        <li>{tr('A closed shape is a ring.')}</li>
                        <li>{tr('A wedge comes towards you; dashes go away.')}</li>
                        <li>{tr('A + or − is a charge, usually from a salt.')}</li>
                        <li>{tr('The formula says how many of each atom.')}</li>
                    </ul>
                </section>

                <section className="guide-step" aria-labelledby="guide-words">
                    <h2 id="guide-words" className="guide-heading">
                        {tr('Words you may meet')}
                    </h2>
                    <dl className="guide-words">
                        {(
                            [
                                ['Atom', 'The smallest piece of an element: a carbon, a hydrogen, an oxygen.'],
                                ['Molecule', 'Atoms held together by bonds. Caffeine is one kind of molecule.'],
                                ['Bond', 'Two atoms holding on to each other. A line in the drawing.'],
                                ['Skeletal formula', 'This kind of drawing: lines and letters, carbons and their hydrogens left out.'],
                                ['Benzene ring', 'A flat hexagon of six carbons with three double bonds.'],
                                ['Functional group', 'A small group of atoms that turns up in many molecules and acts much the same in each: OH, NH₂, C=O.'],
                                ['Stereocentre', 'A carbon holding four different things, which can be built two mirror-image ways.'],
                                ['Molecular formula', 'How many of each atom: C₈H₁₀N₄O₂.'],
                                ['Molar mass', 'How heavy the molecule is, in g/mol.'],
                                ['Salt', 'The molecule paired with an acid’s part, such as a hydrochloride, to keep well and dissolve.'],
                                ['Free base', 'The molecule on its own, as this site draws it.'],
                            ] as const
                        ).map(([term, says]) => (
                            <div key={term}>
                                <dt>{tr(term, undefined, 'structure guide')}</dt>
                                <dd>{tr(says)}</dd>
                            </div>
                        ))}
                    </dl>
                </section>
            </article>
        </div>
    );
}
