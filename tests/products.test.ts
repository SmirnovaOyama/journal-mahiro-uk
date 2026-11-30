import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { KNOWN_PRODUCTS, knownProduct, searchKnownProducts } from '../src/lib/products';

test('白兔bron and the box’s own names find エスエスブロン錠 first', () => {
    for (const q of ['白兔bron', '白兔', 'ブロン', 'bron', 'エスエスブロン錠', 'SS Bron'])
        assert.equal(searchKnownProducts(q)[0]?.id, 'ss-bron-tablets', q);
    assert.equal(searchKnownProducts('ブロン液')[0]?.id, 'shin-bron-liquid-ace');
    assert.deepEqual(searchKnownProducts('b'), []);
    assert.deepEqual(searchKnownProducts('ketamine'), []);
});

test('エスエスブロン錠 per tablet adds back up to the label’s 12 tablets', () => {
    const p = knownProduct('ss-bron-tablets')!;
    const day = Object.fromEntries(p.parts.map(q => [q.substance, Math.round(q.amount * 12 * 1000) / 1000]));
    assert.deepEqual(day, { dihydrocodeine: 30, 'n-methylephedrin': 50, chlorphenamine: 8, caffeine: 90 });
});

test('every known ingredient given by id is in the catalogue', () => {
    const ids = new Set((JSON.parse(readFileSync('public/data/index.json', 'utf8')) as { id: string }[]).map(e => e.id));
    for (const p of KNOWN_PRODUCTS)
        for (const q of p.parts) assert.ok(q.zh ? !ids.has(q.substance) : ids.has(q.substance), `${p.id}: ${q.substance}`);
});
