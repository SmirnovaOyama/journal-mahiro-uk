import { data } from './setup';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { IndexEntry } from '../src/lib/data';
import { enzymeNotes, enzymeProfile } from '../src/lib/enzymes';

/* The metabolic-enzyme (CYP450) layer (lib/enzymes.ts): a substance that
   slows or speeds the enzyme clearing another changes how strongly the
   other acts. These tests hold the direction of a few pairs no pharmacist
   would dispute. */

const index = data<IndexEntry[]>('index.json');
const byId = new Map(index.map(e => [e.id, e]));
const get = (id: string) => {
    const e = byId.get(id);
    assert.ok(e, `${id} is in the catalogue`);
    return e!;
};


function notes(a: string, b: string) {
    const A = get(a);
    const B = get(b);
    return enzymeNotes(A, B, A.name, B.name).map(n => n.text);
}

test('a strong inhibitor raises a substrate it clears', () => {
    // Fluvoxamine strongly slows CYP1A2, which clears caffeine.
    const t = notes('fluvoxamine', 'caffeine');
    assert.ok(t.some(s => /slows CYP ?1A2/i.test(s) && /caffeine/i.test(s) && /build up/i.test(s)));
});

test('an inhibitor of a prodrug’s enzyme makes it work less, not more', () => {
    // Tramadol must be turned into its active form by CYP2D6; paroxetine blocks it.
    const t = notes('paroxetine', 'tramadol');
    assert.ok(t.some(s => /active form/.test(s) && /work less well/.test(s)));
});

test('an inducer speeds clearance and weakens the other', () => {
    // Phenytoin strongly induces CYP3A4, which clears midazolam.
    const t = notes('phenytoin', 'midazolam');
    assert.ok(t.some(s => /speeds up CYP ?3A4/i.test(s) && /midazolam/i.test(s) && /weakly|wear off/i.test(s)));
});

test('a pair where neither moves an enzyme the other uses has no note', () => {
    // Cocaine is cleared by esterases, not CYP; morphine by glucuronidation.
    assert.equal(notes('cocaine', 'morphine').length, 0);
});

test('every profile names at least one source', () => {
    for (const e of index) {
        const p = enzymeProfile(e);
        if (p) assert.ok(p.sources.length > 0, `${e.id} has a source`);
    }
});
