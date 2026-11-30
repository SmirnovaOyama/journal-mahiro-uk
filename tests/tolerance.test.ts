import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildDays } from '../src/components/ToleranceChart';
import { activeIngredientOf } from '../src/lib/traits';

test('Monster, tea and coffee share caffeine’s tolerance row', () => {
    for (const id of ['monster-energy', 'green-tea', 'black-tea', 'coffee', 'yerba-mate', 'caffeine']) assert.equal(activeIngredientOf(id), 'caffeine', id);
    assert.equal(activeIngredientOf('mdma'), 'mdma');
    assert.equal(activeIngredientOf('My own tea'), 'My own tea');
});

test('Tolerance above half waits for the days of use the data gives', () => {
    assert.equal(buildDays('Within 1 - 4 days of daily use'), 4);
    assert.equal(buildDays('almost immediately after ingestion'), 0);
    assert.equal(buildDays('within a couple of days of continuous use'), 2);
    assert.equal(buildDays('within a week of continuous use'), 7);
    assert.equal(buildDays('develops with prolonged and repeated use'), null);
    assert.equal(buildDays('does not appear to occur'), null);
    assert.equal(buildDays(undefined), 0);
});
