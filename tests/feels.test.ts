import test from 'node:test';
import assert from 'node:assert/strict';
import './setup';
import { cleanJournal, emptyJournal, feelsOf, merge, parseImport, sessionsOf, syncMerge, withoutDoses, type Ingestion } from '../src/lib/journal';

const H = 3600_000;
const t0 = Date.UTC(2026, 10, 1, 20);
const dose = (id: string, time: number): Ingestion => ({ id, substance: 'caffeine', name: 'Caffeine', route: 'Oral', dose: 100, unit: 'mg', estimate: false, time });

test('a feeling belongs to the session going on at its time', () => {
    const ingestions = [dose('a', t0), dose('b', t0 + 2 * H), dose('c', t0 + 48 * H)];
    const feels = [
        { id: 'f1', time: t0 + H, rating: '+' },
        { id: 'f2', time: t0 + 5 * H, note: 'coming down' },
        { id: 'f3', time: t0 + 49 * H, rating: '++' },
    ];
    const sessions = sessionsOf(ingestions);
    const [later, first] = sessions;
    assert.deepEqual(feelsOf(first, sessions, feels).map(f => f.id), ['f1', 'f2']);
    assert.deepEqual(feelsOf(later, sessions, feels).map(f => f.id), ['f3']);
});

test('deleting a whole session takes its feelings, and no other session’s', () => {
    const d = { ...emptyJournal(), ingestions: [dose('a', t0), dose('c', t0 + 48 * H)], feels: [{ id: 'f1', time: t0 + H, rating: '+' }, { id: 'f3', time: t0 + 49 * H, rating: '++' }] };
    const next = withoutDoses(d, ['a'], 5);
    assert.deepEqual(next.feels!.map(f => f.id), ['f3']);
    assert.equal(next.gone!.f1, 5);
});

test('syncing keeps feelings from both devices and none that was deleted', () => {
    const a = { ...emptyJournal(), feels: [{ id: 'x', time: t0, rating: '+', at: 10 }, { id: 'y', time: t0 + H, note: 'warm', at: 10 }] };
    const b = { ...emptyJournal(), gone: { y: 20 }, feels: [{ id: 'x', time: t0, rating: '++', at: 30 }, { id: 'z', time: t0 + 2 * H, note: 'tired', at: 10 }] };
    const m = syncMerge(a, b);
    assert.deepEqual(m.feels!.map(f => f.id), ['x', 'z']);
    assert.equal(m.feels![0].rating, '++');
    assert.deepEqual(syncMerge(b, a).feels, m.feels);
});

test('feelings survive storage, and a journal’s own export imports them once', () => {
    const d = { ...emptyJournal(), ingestions: [dose('a', t0)], feels: [{ id: 'f1', time: t0 + H, rating: '+', note: 'light' }, { id: 'bad' }] };
    assert.deepEqual(cleanJournal(JSON.parse(JSON.stringify(d))).feels!.map(f => f.id), ['f1']);
    const parsed = parseImport(JSON.stringify(d), () => undefined)!;
    const once = merge(emptyJournal(), parsed).next;
    assert.equal(once.feels!.length, 1);
    assert.equal(merge(once, parsed).next.feels!.length, 1);
});

test('PsychonautWiki Journal’s timed ratings and notes come in as feelings', () => {
    const file = JSON.stringify({
        experiences: [
            {
                title: 'Night',
                text: '',
                ingestions: [{ substanceName: 'Caffeine', time: t0, dose: 100, units: 'mg', administrationRoute: 'ORAL' }],
                ratings: [
                    { option: 'PLUS', time: t0 + H },
                    { option: 'TWO_PLUS', time: null },
                ],
                timedNotes: [{ note: 'music sounds good', time: t0 + 2 * H }],
            },
        ],
    });
    const parsed = parseImport(file, () => undefined)!;
    assert.deepEqual(
        parsed.feels!.map(f => [f.time, f.rating, f.note]),
        [
            [t0 + H, '+', undefined],
            [t0 + 2 * H, undefined, 'music sounds good'],
        ],
    );
    // The rating given with no time is the session's own.
    assert.equal(Object.values(parsed.meta!)[0].rating, '++');
});
