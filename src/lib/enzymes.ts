import { tr } from './i18n';


/* Metabolic-enzyme interactions: the CYP450 layer the screenshot asked for.
   One substance can change how fast the liver clears another by blocking
   (inhibiting) or speeding up (inducing) the enzyme that does the clearing.
   Block the main enzyme and the other substance builds up and acts more
   strongly or for longer; speed it up and the other is cleared faster and
   acts more weakly. A prodrug is the other way round: it has to be turned
   into its active form by an enzyme, so blocking that enzyme makes it work
   LESS, not more.

   This is the same idea the mix checker already has for MAO (lib/mix.ts,
   lib/mechanisms.ts, "the MAOI stops the body clearing the other one"),
   widened to the cytochrome P450 enzymes.

   Like mechanisms.ts, the facts live here in code, not in the catalogue, so
   a data sync can't overwrite them. The enzyme assignments are the
   well-established clinical ones, drawn from the FDA's table of CYP
   substrates, inhibitors and inducers and the Flockhart drug-interaction
   table, with the recreational pharmacology from PsychonautWiki. It is a
   guide, not a complete list: the FDA's own table says the same.

   Every reader-facing line is a tr() literal so scripts/check-i18n.mjs sees
   it, with its 简体中文 in lib/zh-Hans.ts and 正體中文 in lib/zh-Hant.ts. */

export type Enzyme = 'CYP1A2' | 'CYP2B6' | 'CYP2C9' | 'CYP2C19' | 'CYP2D6' | 'CYP2E1' | 'CYP3A4';
export type Strength = 'strong' | 'moderate' | 'weak';

export interface EnzymeProfile {
    /** The enzymes that clear it, the main route first. Blocking one of
     *  these lets the substance build up. */
    via?: Enzyme[];
    /** The enzyme that turns it into its active form (a prodrug). Blocking
     *  this makes it work less, not more. */
    activatedBy?: Enzyme[];
    /** Enzymes it slows, with how strongly. */
    inhibits?: [Enzyme, Strength][];
    /** Enzymes it speeds up, with how strongly. */
    induces?: [Enzyme, Strength][];
    /** A one-line caveat shown on its own page (not a pair rule). */
    note?: () => string;
    sources: string[];
}

/* Keyed by catalogue id. Only substances the FDA's own table of CYP
   substrates, inhibitors and inducers lists are included, so every entry
   rests on that one authoritative table (寻寻 chose this scope, 2026-12-07).
   The medicines that move an enzyme come first, then the substrates whose
   levels they change. */
const P: Record<string, EnzymeProfile> = {
    // Medicines that slow or speed an enzyme
    fluoxetine: { inhibits: [['CYP2D6', 'strong'], ['CYP2C19', 'moderate']], sources: ['FDA'] },
    paroxetine: { inhibits: [['CYP2D6', 'strong']], sources: ['FDA'] },
    fluvoxamine: { inhibits: [['CYP1A2', 'strong'], ['CYP2C19', 'strong']], sources: ['FDA'] },
    bupropion: { via: ['CYP2B6'], inhibits: [['CYP2D6', 'strong']], sources: ['FDA'] },
    quinidine: { inhibits: [['CYP2D6', 'strong']], sources: ['FDA'] },
    duloxetine: { via: ['CYP1A2'], inhibits: [['CYP2D6', 'moderate']], sources: ['FDA'] },
    sertraline: { inhibits: [['CYP2D6', 'weak']], sources: ['FDA'] },
    escitalopram: { inhibits: [['CYP2D6', 'weak']], sources: ['FDA'] },
    verapamil: { inhibits: [['CYP3A4', 'moderate']], sources: ['FDA'] },
    diltiazem: { inhibits: [['CYP3A4', 'moderate']], sources: ['FDA'] },
    phenytoin: { via: ['CYP2C9', 'CYP2C19'], induces: [['CYP3A4', 'strong'], ['CYP1A2', 'moderate'], ['CYP2C19', 'moderate']], sources: ['FDA'] },
    phenobarbital: { induces: [['CYP3A4', 'moderate']], sources: ['FDA'] },

    // Substrates whose levels the above change
    dextromethorphan: { via: ['CYP2D6'], sources: ['FDA'] },
    tramadol: { activatedBy: ['CYP2D6'], sources: ['FDA'] },
    venlafaxine: { via: ['CYP2D6'], sources: ['FDA'] },
    nortriptyline: { via: ['CYP2D6'], sources: ['FDA'] },
    caffeine: { via: ['CYP1A2'], sources: ['FDA'] },
    clozapine: { via: ['CYP1A2'], sources: ['FDA'] },
    diazepam: { via: ['CYP2C19'], sources: ['FDA'] },
    quetiapine: { via: ['CYP3A4'], sources: ['FDA'] },
    alprazolam: { via: ['CYP3A4'], sources: ['FDA'] },
    midazolam: { via: ['CYP3A4'], sources: ['FDA'] },
    triazolam: { via: ['CYP3A4'], sources: ['FDA'] },
};

export function enzymeProfile(e: { id: string }): EnzymeProfile | undefined {
    return P[e.id];
}

/** How strongly, as a word that can sit inside a sentence. */
function strengthWord(s: Strength): string {
    return s === 'strong' ? tr('strongly') : s === 'moderate' ? tr('moderately') : tr('a little');
}

export interface EnzymeNote {
    text: string;
    sources: string[];
}

/* One direction: what A's effect on an enzyme does to B. Returns the single
   most salient note, or nothing. */
function noteOneWay(aName: string, a: EnzymeProfile, bName: string, b: EnzymeProfile): EnzymeNote | undefined {
    const sources = [...new Set([...a.sources, ...b.sources])];
    // Prefer the strongest action A has on an enzyme B actually uses.
    const order: Record<Strength, number> = { strong: 3, moderate: 2, weak: 1 };
    const acts = [
        ...(a.inhibits ?? []).map(([e, s]) => ({ e, s, kind: 'inhibit' as const })),
        ...(a.induces ?? []).map(([e, s]) => ({ e, s, kind: 'induce' as const })),
    ].sort((x, y) => order[y.s] - order[x.s]);

    for (const act of acts) {
        const activates = (b.activatedBy ?? []).includes(act.e);
        const clears = (b.via ?? []).includes(act.e);
        if (!activates && !clears) continue;
        const sw = strengthWord(act.s);
        if (act.kind === 'inhibit' && clears) {
            return { text: tr('{0} {1} slows CYP {2}, the enzyme that clears {3}, so {3} can build up and act more strongly or for longer than its dose would suggest.', { 0: aName, 1: sw, 2: act.e.replace('CYP', ''), 3: bName }), sources };
        }
        if (act.kind === 'induce' && clears) {
            return { text: tr('{0} {1} speeds up CYP {2}, the enzyme that clears {3}, so {3} is broken down faster and may act more weakly or wear off sooner.', { 0: aName, 1: sw, 2: act.e.replace('CYP', ''), 3: bName }), sources };
        }
        if (act.kind === 'inhibit' && activates) {
            return { text: tr('{0} {1} slows CYP {2}, which {3} needs to be turned into its active form, so {3} may work less well while the unchanged drug builds up.', { 0: aName, 1: sw, 2: act.e.replace('CYP', ''), 3: bName }), sources };
        }
        if (act.kind === 'induce' && activates) {
            return { text: tr('{0} {1} speeds up CYP {2}, which turns {3} into its active form, so more of the active form is made than usual.', { 0: aName, 1: sw, 2: act.e.replace('CYP', ''), 3: bName }), sources };
        }
    }
    return undefined;
}

/** The enzyme notes for a pair, each way round. Empty where neither moves an
 *  enzyme the other uses. nameA / nameB are already in the reader's language. */
export function enzymeNotes(a: { id: string }, b: { id: string }, nameA: string, nameB: string): EnzymeNote[] {
    const pa = P[a.id];
    const pb = P[b.id];
    if (!pa || !pb) return [];
    const out: EnzymeNote[] = [];
    const ab = noteOneWay(nameA, pa, nameB, pb);
    const ba = noteOneWay(nameB, pb, nameA, pa);
    if (ab) out.push(ab);
    if (ba) out.push(ba);
    return out;
}
