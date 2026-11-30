import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Detail, Quoted } from '../src/lib/data';
import { reportedRuler } from '../src/lib/reportedDose';
import { courseOf, parseSpan } from '../src/lib/time';

function read(path: string) {
    return JSON.parse(readFileSync(path, 'utf8'));
}

test('published profiles retain the cited route evidence in all three languages', () => {
    const profiles = read('scripts/data/reference-profiles.json');
    for (const id of Object.keys(profiles)) {
        const detail: Detail = read(`public/data/substances/${id}.json`);
        assert.deepEqual(detail.routeEvidence, profiles[id].routeEvidence, id);
        assert.deepEqual(detail.mixEvidence, profiles[id].mixEvidence, id);
        assert.ok(detail.toleranceEvidence?.source, id);
        assert.ok(detail.subjectiveEffects.length || detail.effectsEvidence?.source, id);
        const routes = detail.routeEvidence ?? [];
        assert.ok(routes.length, id);
        assert.equal(new Set(routes.map(row => row.roa)).size, routes.length, id);
        const passages: (Quoted | undefined)[] = [detail.mixEvidence];
        for (const row of routes) {
            passages.push(row.amount, row.timing);
            if (row.study) passages.push(row.study);
            for (const value of Object.values(row.elapsed ?? row.phases ?? {})) {
                const span = parseSpan(value);
                assert.ok(span && span.max >= span.min, `${id}: ${value}`);
            }
        }
        for (const passage of passages) {
            assert.ok(passage?.text && passage.tr?.zh && passage.tr.zhHans, id);
            assert.ok(passage.source && passage.url?.startsWith('https://'), id);
        }
    }
});

test('delta-8 THC keeps separate oral and inhaled observations with their matching trials', () => {
    const detail: Detail = read('public/data/substances/8-tetrahydrocannabinol.json');
    assert.deepEqual(detail.routeEvidence?.map(row => [row.roa, row.study?.url]), [
        ['Oral', 'https://pubmed.ncbi.nlm.nih.gov/40288059/'],
        ['Inhaled', 'https://pubmed.ncbi.nlm.nih.gov/40334328/'],
    ]);
    assert.equal(detail.doseRows.length, 0);
});

test('the display ruler preserves published bands and never manufactures a missing tier', () => {
    const detail: Detail = read('public/data/substances/8-tetrahydrocannabinol.json');
    const oral = detail.routeEvidence?.find(row => row.roa === 'Oral');
    assert.ok(oral?.reportedDose);
    const row = reportedRuler('Oral', oral.reportedDose);
    assert.ok(row);
    assert.deepEqual(row.segments, { light: [10, 25], common: [25, 50], heavy: [50, 100] });
    assert.equal(row.heavy, '50–100 mg');
    assert.equal(oral.elapsed?.peak, '2–4 h');
    assert.equal(reportedRuler('Oral', { ...oral.reportedDose, light: '10–30 mg' }), null);
});

test('FreeODwiki DMXE is attributed on the nasal route and keeps phase durations', () => {
    const detail: Detail = read('public/data/substances/dxme.json');
    const nasal = detail.routeEvidence?.find(row => row.roa === 'Insufflated');
    assert.equal(nasal?.amount.source, 'FreeODwiki');
    assert.equal(nasal?.reportedDose?.common, '20–35 mg');
    assert.equal(nasal?.phases?.peak, '1–3 h');
    assert.ok(detail.doseRows.every(row => row.roa !== 'Insufflated'));
});

test('every timed route of a reference profile draws a curve wherever durations are read', () => {
    const profiles = read('scripts/data/reference-profiles.json');
    for (const [id, profile] of Object.entries<any>(profiles)) {
        const detail = read(`public/data/substances/${id}.json`);
        for (const route of profile.routeEvidence ?? []) {
            if (!route.phases && !route.elapsed) continue;
            const row = detail.durationRows.find((r: any) => r.roa === route.roa);
            assert.ok(row, `${id} ${route.roa} has a duration row`);
            assert.ok(courseOf(row), `${id} ${route.roa} draws a curve`);
        }
    }
});
