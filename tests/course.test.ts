import './setup';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { courseFromElapsed, courseOf } from '../src/lib/time';

/* How long a dose lasts, laid out from the data's timings (lib/time.ts). */

const row = (r: Record<string, string>) => ({ roa: 'Oral', onset: '—', comeup: '—', peak: '—', offset: '—', afterEffects: '—', total: '—', ...r });

test('a full PsychonautWiki row is laid out end to end, nothing guessed', () => {
    const c = courseOf(row({ onset: '20–40 min', comeup: '30–60 min', peak: '2–3 h', offset: '1–2 h' }))!;
    assert.equal(c.firstEffects, 30);
    assert.equal(c.peakStart, 75);
    assert.equal(c.peakEnd, 225);
    assert.equal(c.over, 315);
    assert.equal(c.guessed, undefined);
});

test('an onset and a total with no peak (TripSit, as for paracetamol) still make a curve, marked guessed', () => {
    const c = courseOf(row({ roa: 'General', onset: '60–60 min', afterEffects: '1–2 h', total: '4–6 h' }))!;
    assert.ok(c, 'a course');
    assert.equal(c.guessed, true);
    assert.equal(c.firstEffects, 60);
    assert.equal(c.over, 300);
    // It comes up over time rather than standing straight up, and peaks before it wears off.
    assert.ok(c.peakStart > c.firstEffects);
    assert.ok(c.peakEnd > c.peakStart && c.peakEnd < c.over);
    assert.equal(c.afterEnd, 390);
    assert.equal(c.spans.peak, undefined);
});

test('an onset range with no peak comes up across it', () => {
    const c = courseOf(row({ onset: '15–60 min', total: '3–5 h' }))!;
    assert.equal(c.firstEffects, 15);
    assert.equal(c.peakStart, 60);
    assert.equal(c.over, 240);
});

test('with no total and no peak, or no onset at all, there is no course', () => {
    assert.equal(courseOf(row({ onset: '30–60 min' })), null);
    assert.equal(courseOf(row({ total: '4–6 h' })), null);
    assert.equal(courseOf(row({ onset: '5 h', total: '4–6 h' })), null);
});

test('elapsed peak windows are positioned from exposure, without adding the onset', () => {
    const c = courseFromElapsed({ onset: '0.5–2 h', peak: '2–4 h', afterEffects: '6–8 h', total: '8–12 h' });
    assert.ok(c);
    assert.equal(c.firstEffects, 75);
    assert.equal(c.peakStart, 120);
    assert.equal(c.peakEnd, 240);
    assert.equal(c.over, 600);
    assert.equal(c.afterEnd, null);
});

test('sparse elapsed timings produce an estimate only when onset and total are usable', () => {
    const c = courseFromElapsed({ onset: '20–40 min', total: '3–5 h' });
    assert.ok(c?.guessed);
    assert.equal(c.over, 240);
    assert.equal(c.spans.peak, undefined);
    assert.equal(courseFromElapsed({ total: '14–53 min' }), null);
    assert.equal(courseFromElapsed({ onset: '2–4 h', total: '2–3 h' }), null);
});
