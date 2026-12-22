import './setup';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CurveDose } from '../src/lib/curve';
import { seasonLines, seasonsAlong } from '../src/lib/seasons';

/* The four seasons under a session's curves (lib/seasons.ts). */

const MIN = 60_000;
const course = { firstEffects: 30, peakStart: 75, peakEnd: 180, over: 300 };
const dose = (at: number, c: CurveDose['course'] = course as CurveDose['course']): CurveDose => ({ time: at * MIN, course: c, strength: 1 });
const inMinutes = (ds: CurveDose[]) => seasonsAlong(ds).map(([a, b, s]) => [a / MIN, b / MIN, s]);

test('one dose goes through the four seasons in order, end to end', () => {
    assert.deepEqual(inMinutes([dose(0)]), [
        [0, 30, 'wind'],
        [30, 75, 'blossom'],
        [75, 180, 'cicadas'],
        [180, 300, 'leaves'],
    ]);
});

test('a second dose on the first is one run of seasons, a peak outranking the rest', () => {
    assert.deepEqual(inMinutes([dose(0), dose(120)]), [
        [0, 30, 'wind'],
        [30, 75, 'blossom'],
        [75, 180, 'cicadas'],
        [180, 195, 'blossom'],
        [195, 300, 'cicadas'],
        [300, 420, 'leaves'],
    ]);
});

test('between two doses that never meet there is no season', () => {
    const runs = inMinutes([dose(0), dose(600)]);
    assert.equal(runs.length, 8);
    assert.equal(runs[3][1], 300);
    assert.equal(runs[4][0], 600);
});

test('a dose with no known timing has none', () => {
    assert.deepEqual(seasonsAlong([dose(0, null)]), []);
});

test('two strips of one season share a grid, so their lines meet', () => {
    const xs = (d: string) => [...d.matchAll(/M([\d.]+) /g)].map(m => m[1]);
    const whole = xs(seasonLines('cicadas', 0, 200, 14, 160));
    for (const x of xs(seasonLines('cicadas', 83, 150, 14, 160))) assert.ok(whole.includes(x));
});
