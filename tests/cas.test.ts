import assert from 'node:assert/strict';
import { test } from 'node:test';
// @ts-expect-error: a plain .mjs helper of the data scripts
import { agreed, isCas } from '../scripts/lib/cas.mjs';
import { search, type IndexEntry } from '../src/lib/data';

test('a CAS number must pass its check digit', () => {
    for (const ok of ['58-08-2', '7732-18-5', '50-37-3', '64-17-5', '1009-14-9']) assert.equal(isCas(ok), true, ok);
    for (const bad of ['58-08-3', '58082', '5-08-2', '58-8-2', '', undefined]) assert.equal(isCas(bad), false, String(bad));
});

test('a number is kept only when Wikidata and PubChem agree on exactly one', () => {
    assert.equal(agreed(['58-08-2'], ['58-08-2', '95789-13-2']), '58-08-2');
    assert.equal(agreed(['58-08-2'], []), null);
    assert.equal(agreed([], ['58-08-2']), null);
    assert.equal(agreed(['58-08-2', '50-37-3'], ['58-08-2', '50-37-3']), null);
    assert.equal(agreed(['58-08-3'], ['58-08-3']), null);
});

test('search finds a substance by its whole CAS number, with or without hyphens', () => {
    const entry = { id: 'caffeine', name: 'Caffeine', aliases: '', category: 'Stimulant', chemicalClass: '', richness: 1, cas: '58-08-2' } as unknown as IndexEntry;
    const other = { ...entry, id: 'x', name: 'X', cas: undefined } as unknown as IndexEntry;
    assert.equal(search([other, entry], '58-08-2')[0]?.cas, '58-08-2');
    assert.equal(search([other, entry], '58082')[0]?.entry.id, 'caffeine');
    assert.equal(search([other, entry], '58-08').length, 0);
});
