import { Cite, type CiteItem } from './Cite';
import { tr } from '../lib/i18n';
import { enzymeNotes, enzymeProfile, type EnzymeProfile, type Strength } from '../lib/enzymes';

type Named = { id: string };

/* The metabolic-enzyme (CYP450) layer, shown two ways: under each pair on
   the mix checker (EnzymePair), and as a small block on a substance's own
   page (EnzymeFacts). Quiet by design: it sits below the verdict, not above
   it, because for most pairs it is a footnote to the real answer. */

/** Where a source points, so its pill links. */
function sourceItems(names: string[]): CiteItem[] {
    const url: Record<string, string> = {
        FDA: 'https://www.fda.gov/drugs/drug-interactions-labeling/healthcare-professionals-fdas-examples-drugs-interact-cyp-enzymes-and-transporter-systems',
        'Flockhart Table': 'https://drug-interactions.medicine.iu.edu/MainTable.aspx',
        PsychonautWiki: 'https://psychonautwiki.org',
    };
    return names.map(name => ({ name: tr(name), url: url[name] }));
}

/** How strongly, as a short tag after an enzyme: "(strong)", "（强）". */
function strengthTag(s: Strength): string {
    const word = s === 'strong' ? tr('strong') : s === 'moderate' ? tr('moderate') : tr('weak');
    return tr(' ({0})', { 0: word });
}

/** "CYP2D6" to the reader. The code is the same in every language. */
function enz(e: string): string {
    return e.replace('CYP', 'CYP ');
}

/** The pair notes on the mix checker, under one pair. */
export function EnzymePair({ a, b, nameA, nameB }: { a: Named; b: Named; nameA: string; nameB: string }) {
    const notes = enzymeNotes(a, b, nameA, nameB);
    if (!notes.length) return null;
    const sources = [...new Set(notes.flatMap(n => n.sources))];
    return (
        <div className="enz-note">
            <p className="enz-label">{tr('Metabolic enzymes')}</p>
            {notes.map((n, k) => (
                <p className="enz-text" key={k}>
                    {n.text}
                </p>
            ))}
            <Cite className="!mt-2" items={sourceItems(sources)} />
        </div>
    );
}

/** One line of the substance block: a label and the enzymes it names. */
function FactLine({ label, parts }: { label: string; parts: string[] }) {
    if (!parts.length) return null;
    return (
        <p className="enz-fact">
            <span className="enz-fact-label">{label}</span>
            <span>{parts.join(tr(', '))}</span>
        </p>
    );
}

/** A substance's own enzyme facts, on its page. */
export function EnzymeFacts({ e }: { e: Named }) {
    const p: EnzymeProfile | undefined = enzymeProfile(e);
    if (!p) return null;
    const via = (p.via ?? []).map(enz);
    const activatedBy = (p.activatedBy ?? []).map(enz);
    const inhibits = (p.inhibits ?? []).map(([x, s]) => `${enz(x)}${strengthTag(s)}`);
    const induces = (p.induces ?? []).map(([x, s]) => `${enz(x)}${strengthTag(s)}`);
    const empty = !via.length && !activatedBy.length && !inhibits.length && !induces.length;
    if (empty && !p.note) return null;
    return (
        <div className="enz-facts">
            <p className="enz-label">{tr('Metabolic enzymes')}</p>
            <FactLine label={tr('Mainly cleared by')} parts={via} />
            <FactLine label={tr('Turned active by')} parts={activatedBy} />
            <FactLine label={tr('Slows')} parts={inhibits} />
            <FactLine label={tr('Speeds up')} parts={induces} />
            {p.note && <p className="enz-text">{p.note()}</p>}
            <Cite className="!mt-2" items={sourceItems(p.sources)} />
        </div>
    );
}
