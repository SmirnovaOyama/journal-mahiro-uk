import test from 'node:test';
import assert from 'node:assert/strict';
import './setup';
import { emptyJournal, syncMerge } from '../src/lib/journal';
import { cleanHrt, mergeTrackerImport, parseTrackerFile, unlockTrackerFile, unpackTrackerFile } from '../src/lib/hrtData';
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

test('a Tracker file locked with a password opens with it, and only with it', async () => {
    // Locked the way the Tracker's src/domain/crypto.ts locks an export.
    const inside = JSON.stringify({ events: [dose('a', 1), dose('b', 2)], labResults: [] });
    const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode('hunter2'), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
    const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(inside)));
    const file = JSON.stringify({ encrypted: true, iv: b64(iv), salt: b64(salt), iter: 600000, data: b64(data) });

    assert.equal(parseTrackerFile(file, id), 'locked');
    assert.equal(await unlockTrackerFile(file, 'wrong'), null);
    const plain = await unlockTrackerFile(file, 'hunter2');
    assert.equal(plain, inside);
    const parsed = parseTrackerFile(plain!, id);
    assert.ok(parsed && parsed !== 'locked' && parsed.hrt.doses.length === 2);
});

test('a Tracker file packed small is unpacked, and a plain one is left alone', async () => {
    const inside = JSON.stringify({ events: [dose('a', 1)], labResults: [] });
    const gz = new Uint8Array(await new Response(new Blob([inside]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
    assert.equal(await unpackTrackerFile(JSON.stringify({ c: btoa(String.fromCharCode(...gz)) })), inside);
    assert.equal(await unpackTrackerFile(inside), inside);
});
