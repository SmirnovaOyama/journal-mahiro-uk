import test from 'node:test';
import assert from 'node:assert/strict';
import './setup';
import { emptyJournal, syncMerge } from '../src/lib/journal';
import { cleanHrt, mergeTrackerImport, parseTrackerFile } from '../src/lib/hrtData';
import { interpolateConcentration_E2, runSimulation } from '../src/hrt/domain';

const nowH = Date.now() / 3600_000;
const dose = (id: string, daysAgo: number, at?: number) => ({ id, route: 'oral', ester: 'EV', doseMG: 2, timeH: nowH - daysAgo * 24, extras: {}, ...(at ? { at } : {}) });
let n = 0;
const id = () => `new-${++n}`;

test('the Tracker’s model runs here: daily oral estradiol valerate gives a level', () => {
    const doses = cleanHrt({ doses: Array.from({ length: 30 }, (_, i) => dose(`d${i}`, i + 0.1)) })!.doses;
    const sim = runSimulation(doses, 60);
    assert.ok(sim);
    const v = interpolateConcentration_E2(sim!, nowH)!;
    assert.ok(v > 5 && v < 500, `level ${v}`);
});

test('a Tracker records export (both modes) is read, and a second import adds nothing', () => {
    const file = JSON.stringify({
        meta: { version: 2 },
        mode: 'transfem',
        weight: 58,
        modes: {
            transfem: { events: [dose('a', 1), dose('b', 2), { id: 'bad', route: 'nope', timeH: nowH }], labResults: [{ id: 'l', timeH: nowH - 24, concValue: 120, unit: 'pg/ml' }], plan: [{ id: 'p', route: 'oral', ester: 'EV', doseMG: 2, extras: {}, everyDays: 1, timesPerDay: 2 }] },
            transmasc: { events: [{ id: 't', route: 'injection', ester: 'TC', doseMG: 50, timeH: nowH - 48, extras: {} }], labResults: [] },
        },
    });
    const parsed = parseTrackerFile(file, id);
    assert.ok(parsed && parsed !== 'locked');
    if (!parsed || parsed === 'locked') return;
    assert.equal(parsed.hrt.doses.length, 3);
    assert.equal(parsed.hrt.labs.length, 1);
    assert.equal(parsed.hrt.plan.length, 1);
    assert.equal(parsed.weightKg, 58);
    const first = mergeTrackerImport(undefined, parsed.hrt, {}, id);
    assert.equal(first.added, 5);
    assert.equal(mergeTrackerImport(first.next, parsed.hrt, {}, id).added, 0);
});

test('a flat v1 Tracker file is read, and anything else is not', () => {
    const v1 = parseTrackerFile(JSON.stringify({ events: [dose('a', 1)], labResults: [] }), id);
    assert.ok(v1 && v1 !== 'locked' && v1.hrt.doses.length === 1);
    assert.equal(parseTrackerFile('{"ingestions":[]}', id), null);
    assert.equal(parseTrackerFile('not json', id), null);
});

test('syncing keeps HRT from both devices, the newer edit, and nothing deleted', () => {
    const a = { ...emptyJournal(), hrt: { doses: [dose('x', 1, 10), dose('y', 2, 10)], labs: [], plan: [], supplies: [] } };
    const b = { ...emptyJournal(), gone: { y: 20 }, hrt: { doses: [{ ...dose('x', 1, 30), doseMG: 4 }, dose('z', 3, 10)], labs: [], plan: [], supplies: [] } };
    const m = syncMerge(a as never, b as never);
    assert.deepEqual(m.hrt!.doses.map(d => d.id).sort(), ['x', 'z']);
    assert.equal(m.hrt!.doses.find(d => d.id === 'x')!.doseMG, 4);
    // The other way round gives the same.
    assert.deepEqual(syncMerge(b as never, a as never).hrt, m.hrt);
});
