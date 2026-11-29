import { Children, useEffect, useMemo, useState, type ReactNode } from 'react';
import PageHeader, { PAGE_COLUMN } from '../components/PageHeader';
import { Formula } from '../components/Formula';
import { drawMolecule } from '../components/Molecule';
import { tokenOf } from '../components/StructureViewer';
import { molToSvg, type DrawOptions, type Mol } from '../lib/molsvg';
import { tr } from '../lib/i18n';
import { Link } from '../components/Link';

/* How to read the drawings of molecules the site shows, from nothing: for
   someone who left chemistry behind at school, or never had it. Six rules
   (lines, corners, hidden hydrogens, letters, double lines, rings), then
   wedges, the formula, caffeine read together, and the colours of 3D.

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

/* ── pieces of the page ────────────────────────────────────────────────── */

/** Renderer units to pixels: every picture on the page at one scale. */
const PX = 1.15;

function Drawn({ mol, opts, label, scale = PX }: { mol: Mol; opts?: DrawOptions; label: string; scale?: number }) {
    const markup = useMemo(() => molToSvg(mol, opts), [mol, opts]);
    const vb = markup.match(/viewBox="([^"]+)"/)?.[1].split(' ').map(Number) ?? [0, 0, 100, 100];
    return (
        <span
            className="guide-mol molecule-ink"
            role="img"
            aria-label={label}
            style={{ width: `${vb[2] * scale}px`, aspectRatio: `${vb[2]} / ${vb[3]}` }}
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
        <section className="space-y-4" aria-labelledby={`guide-${n}`}>
            <h2 id={`guide-${n}`} className="flex items-baseline gap-2.5 font-semibold">
                <span className="guide-number" aria-hidden="true">
                    {n}
                </span>
                {title}
            </h2>
            {children}
        </section>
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

function Caffeine() {
    const [markup, setMarkup] = useState<string | null | undefined>(undefined);
    useEffect(() => {
        let live = true;
        drawMolecule('caffeine').then(m => live && setMarkup(m));
        return () => {
            live = false;
        };
    }, []);
    return (
        <figure className="guide-figure">
            <div className="guide-row">
                <span className="guide-caffeine" role="img" aria-label={tr('Caffeine', undefined, 'structure guide')}>
                    {markup ? <span className="molecule-ink" dangerouslySetInnerHTML={{ __html: markup }} /> : null}
                </span>
            </div>
            <figcaption className="guide-note">
                <Formula of="C8H10N4O2" />
            </figcaption>
        </figure>
    );
}

/* ── the page ──────────────────────────────────────────────────────────── */

export function StructuresGuide() {
    useEffect(() => {
        document.title = `${tr('How to read a structure')} · Oyama Journal`;
    }, []);

    const asDrawn = tr('As drawn');
    const writtenOut = tr('Written out');

    return (
        <div className="relative md:pb-32">
            <PageHeader backTo title={tr('How to read a structure')} />
            <article className={`${PAGE_COLUMN} mt-3 pb-16 space-y-10 text-base leading-7 text-[var(--text)]`}>
                <p className="max-w-prose">
                    {tr('The drawing at the top of a substance’s page is a map of one molecule: which atoms it is made of, and which hold on to which. Chemists leave out whatever can be worked out, so all that is left is a few bare lines. A handful of rules is enough to read almost every drawing here, and no chemistry is needed.')}
                </p>

                <Step n={1} title={tr('A line is a bond')}>
                    <p className="max-w-prose">
                        {tr('Atoms are the tiny pieces everything is made of. Two atoms holding on to each other is called a bond, and every line in the drawing is one bond.')}
                    </p>
                </Step>

                <Step n={2} title={tr('Every corner is a carbon')}>
                    <p className="max-w-prose">
                        {tr('Wherever a line bends, or stops without a letter, there is a carbon atom (C). These molecules have so much carbon that writing every C would only clutter the drawing, so it is left out. The zigzag below has four ends and corners: four carbons in a row.')}
                    </p>
                    <Figure arrow>
                        <Pane caption={asDrawn}>
                            <Drawn mol={butane} opts={{ marks: numbered(4) }} label={tr('A zigzag line with four numbered points')} />
                        </Pane>
                        <Pane caption={writtenOut}>
                            <Drawn mol={butane} opts={{ carbons: true }} label="H₃C–CH₂–CH₂–CH₃" />
                        </Pane>
                    </Figure>
                </Step>

                <Step n={3} title={tr('The hydrogens are hidden')}>
                    <p className="max-w-prose">
                        {tr('Each kind of atom always holds the same number of bonds, and carbon always holds four. Where fewer than four lines meet at a corner, the rest are hydrogens (H), and they are not drawn. A carbon at the end of a line has one line, so it carries three hydrogens; one in the middle has two lines, and two hydrogens.')}
                    </p>
                    <Figure arrow note={tr('Ethanol, the alcohol in drinks')}>
                        <Pane caption={asDrawn}>
                            <Drawn mol={ethanol} label={tr('Ethanol, as drawn')} />
                        </Pane>
                        <Pane caption={tr('Every atom')}>
                            <Drawn mol={ethanolFull} opts={{ carbons: true, explicitH: true }} label={tr('Ethanol, with every atom drawn')} />
                        </Pane>
                    </Figure>
                    <div className="guide-bonds" role="table" aria-label={tr('How many bonds each atom holds')}>
                        <span className="guide-bonds-title" role="caption">
                            {tr('How many bonds each atom holds')}
                        </span>
                        {(
                            [
                                ['H', 'Hydrogen', 1],
                                ['O', 'Oxygen', 2],
                                ['N', 'Nitrogen', 3],
                                ['C', 'Carbon', 4],
                            ] as const
                        ).map(([el, en, n]) => (
                            <div key={el} className="guide-bond" role="row">
                                <span className="guide-bond-el" role="cell">
                                    {el}
                                </span>
                                <span className="guide-bond-name" role="cell">
                                    {elementName(en)}
                                </span>
                                <span className="guide-bond-lines" role="cell" aria-label={String(n)}>
                                    {Array.from({ length: n }, (_, k) => (
                                        <i key={k} />
                                    ))}
                                </span>
                            </div>
                        ))}
                    </div>
                </Step>

                <Step n={4} title={tr('Letters are other atoms')}>
                    <p className="max-w-prose">
                        {tr('An atom that isn’t carbon is written as its letter, and the hydrogens on it are written right beside it: OH is an oxygen with one hydrogen, NH₂ a nitrogen with two.')}
                    </p>
                    <Figure note={tr('An OH, two carbons, and an NH₂')}>
                        <Pane>
                            <Drawn mol={aminoethanol} opts={{ marks: [{ atom: 1 }, { atom: 2 }] }} label="HO–CH₂–CH₂–NH₂" />
                        </Pane>
                    </Figure>
                    <p className="max-w-prose">{tr('The letters you will meet most often here:')}</p>
                    <ul className="guide-elements structure-stage structure-foot">
                        {ELEMENTS.filter(([el]) => el !== 'C' && el !== 'H').map(([el, en]) => (
                            <li key={el}>
                                <span className="structure-dot" style={{ background: `var(${tokenOf(el)})` }} />
                                <b>{el}</b>
                                <span>{elementName(en)}</span>
                            </li>
                        ))}
                    </ul>
                </Step>

                <Step n={5} title={tr('Two or three lines: a double or triple bond')}>
                    <p className="max-w-prose">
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
                </Step>

                <Step n={6} title={tr('A closed shape is a ring')}>
                    <p className="max-w-prose">
                        {tr('When the lines close into a shape, the atoms form a ring. A hexagon with no letters is six carbons holding hands in a circle.')}
                    </p>
                    <p className="max-w-prose">
                        {tr('A hexagon with a short inner line on every other side, three double bonds in all, is a benzene ring: flat, very stable, and found in a great many drugs, from amphetamine to MDMA. Some books draw it as a hexagon with a circle inside, which means the same. A letter at a ring’s corner means that atom sits in the ring in place of a carbon.')}
                    </p>
                    <Figure>
                        <Pane caption={tr('Six carbons in a ring')}>
                            <Drawn mol={cyclohexane} opts={{ marks: numbered(6) }} label={tr('A hexagon with six numbered corners')} />
                        </Pane>
                        <Pane caption={tr('A benzene ring')}>
                            <Drawn mol={benzene} label={tr('A benzene ring')} />
                        </Pane>
                    </Figure>
                </Step>

                <Step n={7} title={tr('Wedges come towards you')}>
                    <p className="max-w-prose">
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
                    <p className="max-w-prose">
                        {tr('Mirror twins can act quite differently in the body: of amphetamine’s two, dextroamphetamine is by far the stronger stimulant. Switch a structure’s page to 3D to see the molecule as it really stands.')}
                    </p>
                </Step>

                <Step n={8} title={tr('The formula counts the atoms')}>
                    <p className="max-w-prose">
                        {tr('On a substance’s page you will often see a line like C₈H₁₀N₄O₂. That is its molecular formula: which atoms are in the molecule and how many of each, the small number coming after its letter. A letter with no number is just one.')}
                    </p>
                    <div className="guide-count">
                        {(
                            [
                                ['C', 8, 'Carbon'],
                                ['H', 10, 'Hydrogen'],
                                ['N', 4, 'Nitrogen'],
                                ['O', 2, 'Oxygen'],
                            ] as const
                        ).map(([el, n, en]) => (
                            <div key={el} className="guide-count-cell">
                                <span className="guide-count-el">
                                    {el}
                                    <sub>{n}</sub>
                                </span>
                                <span className="guide-count-says">{elementName(en)}</span>
                            </div>
                        ))}
                    </div>
                    <p className="max-w-prose">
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
                    <p className="max-w-prose">
                        {tr('The figure after it in g/mol is how heavy the molecule is: 194 for caffeine. It is how a chemist turns a count of molecules into milligrams.')}
                    </p>
                </Step>

                <Step n={9} title={tr('Try it: caffeine')}>
                    <p className="max-w-prose">{tr('Here is caffeine as this site draws it. Read it with the rules above:')}</p>
                    <Caffeine />
                    <ol className="guide-read max-w-prose">
                        <li>{tr('Two rings sharing one side: a hexagon and a pentagon.')}</li>
                        <li>{tr('Four N: four nitrogens, two in each ring.')}</li>
                        <li>{tr('Two O, each on a double line: two oxygens held by double bonds.')}</li>
                        <li>{tr('Three short lines off the N’s, ending in nothing: each is a carbon with three hydrogens.')}</li>
                        <li>{tr('Count every corner and bare end and you get 8 carbons, just as C₈H₁₀N₄O₂ says.')}</li>
                    </ol>
                    <Link to={{ page: 'substance', id: 'caffeine', structure: true }} className="guide-link">
                        {tr('See caffeine in 3D')}
                    </Link>
                </Step>

                <Step n={10} title={tr('The colours in 3D')}>
                    <p className="max-w-prose">
                        {tr('In 3D the same molecule is balls and rods: each ball an atom, each rod a bond. There the hydrogens are drawn too, and each kind of atom has its colour:')}
                    </p>
                    <ul className="guide-elements structure-stage structure-foot">
                        {ELEMENTS.map(([el, en]) => (
                            <li key={el}>
                                <span className="structure-dot" style={{ background: `var(${tokenOf(el)})` }} />
                                <b>{el}</b>
                                <span>{elementName(en)}</span>
                            </li>
                        ))}
                    </ul>
                </Step>

                <section className="guide-sum" aria-labelledby="guide-sum">
                    <h2 id="guide-sum" className="font-semibold">
                        {tr('In short')}
                    </h2>
                    <ul>
                        <li>{tr('A line is a bond.')}</li>
                        <li>{tr('A corner or a bare end is a carbon.')}</li>
                        <li>{tr('Whatever a carbon lacks of four bonds is hydrogens.')}</li>
                        <li>{tr('A letter is that atom, with its own hydrogens beside it.')}</li>
                        <li>{tr('Two or three lines are a double or triple bond.')}</li>
                        <li>{tr('A closed shape is a ring.')}</li>
                        <li>{tr('A wedge comes towards you; dashes go away.')}</li>
                        <li>{tr('The formula says how many of each atom.')}</li>
                    </ul>
                </section>
            </article>
        </div>
    );
}
