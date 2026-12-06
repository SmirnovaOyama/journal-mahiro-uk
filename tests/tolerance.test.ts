import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fade, levelAt, stepsOf, untilLevel, type Tol } from '../src/lib/tolerance';

const DAY = 86_400_000;
// Caffeine's: full in four days of daily use, half after a week, gone after two.
const caffeine: Tol = { build: 4, half: 7 * DAY, reset: 14 * DAY };
const noon = (d: number) => new Date(2026, 0, 1 + d, 12).getTime();

test('each day of use adds its share, up to full', () => {
    const steps = stepsOf([0, 1, 2, 3, 4, 5].map(noon), caffeine);
    assert.ok(steps[0].level === 0.25);
    assert.ok(steps[1].level > 0.4 && steps[1].level < 0.5);
    assert.equal(steps[5].level, 1);
});

test('a second dose the same day adds nothing', () => {
    const steps = stepsOf([noon(0), noon(0) + 3 * 3600_000], caffeine);
    assert.equal(steps[1].level, 0.25);
});

test('from full it is half after the half time and gone after the reset', () => {
    assert.equal(fade(1, 7 * DAY, caffeine), 0.5);
    assert.equal(fade(1, 14 * DAY, caffeine), 0);
    assert.equal(untilLevel(1, 0.5, caffeine), 7 * DAY);
    assert.equal(untilLevel(0.25, 0, caffeine), 3.5 * DAY);
});

test('where it comes at once, one dose is full', () => {
    const lsd: Tol = { build: 0, half: 3 * DAY, reset: 7 * DAY };
    const steps = stepsOf([noon(0)], lsd);
    assert.equal(steps[0].level, 1);
    assert.equal(levelAt(steps, lsd, noon(0) - 1), 0);
    assert.equal(levelAt(steps, lsd, noon(7)), 0);
});
