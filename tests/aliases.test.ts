import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aliasList } from '../src/lib/data';

test('chemical locants and compound codes stay intact inside catalogue aliases', () => {
    assert.deepEqual(aliasList({ aliases: 'LS-152,574, 2,5-dimethoxy-4-ethylthioamphetamine, N,N-dimethyltryptamine,' }), [
        'LS-152,574', '2,5-dimethoxy-4-ethylthioamphetamine', 'N,N-dimethyltryptamine',
    ]);
});
