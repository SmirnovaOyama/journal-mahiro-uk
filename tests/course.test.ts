import './setup';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { courseOf } from '../src/lib/time';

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

test('with no total and no peak there is no course; a total alone draws a guessed one', () => {
    assert.equal(courseOf(row({ onset: '30–60 min' })), null);
    assert.equal(courseOf(row({ onset: '5 h', total: '4–6 h' })), null);
    const c = courseOf(row({ total: '4–6 h' }))!;
    assert.equal(c.guessed, true);
    assert.equal(c.firstEffects, 0);
    assert.equal(c.over, 300);
    assert.ok(c.peakStart > 0 && c.peakEnd > c.peakStart && c.peakEnd < c.over);
});

test('a peak with no total or offset (as for carisoprodol) wears off over as long, marked guessed', () => {
    const c = courseOf(row({ onset: '15–60 min', peak: '2–5 h', afterEffects: '1–12 h' }))!;
    assert.equal(c.guessed, true);
    assert.equal(c.peakEnd - c.peakStart, 210);
    assert.equal(c.over - c.peakEnd, 210);
});

test('phases that overrun the total (as for tyrosine) fall back to a guessed shape from the total', () => {
    const c = courseOf(row({ onset: '30–90 min', peak: '1–3 h', afterEffects: '6–12 h', total: '2–4 h' }))!;
    assert.equal(c.guessed, true);
    assert.equal(c.over, 180);
});

test('windows timed from the dose (the reference profiles) draw a course without a guess', () => {
    const c = courseOf({ roa: 'Oral', elapsed: true, onset: '0.5–2 h', peak: '2–4 h', afterEffects: '6–8 h', total: '8–12 h' })!;
    assert.equal(c.guessed, undefined);
    assert.equal(c.firstEffects, 30);
    assert.equal(c.peakStart, 120);
    assert.equal(c.peakEnd, 240);
    assert.equal(c.over, 600);
    assert.equal(c.afterEnd, null);
    const lsd = courseOf({ roa: 'Oral', elapsed: true, total: '9–12 h', onset: '45–180 min', peak: '3–5 h', offset: '7–12 h', afterEffects: '12–36 h' })!;
    assert.equal(lsd.peakStart, 180);
    assert.equal(lsd.over, 630);
    assert.equal(lsd.afterEnd, 2160);
});

test('windows with only a total still draw a guessed course', () => {
    const c = courseOf({ roa: 'Oral', elapsed: true, total: '8–16 h' })!;
    assert.equal(c.guessed, true);
    assert.equal(c.over, 720);
});

test('a half-life alone draws the level in the body, guessed and marked as from the half-life', () => {
    const c = courseOf({ roa: 'Oral', halfLife: '3–6 h', peak: '2–3 h' })!;
    assert.equal(c.guessed, true);
    assert.equal(c.fromHalfLife, true);
    assert.equal(c.peakStart, 150);
    assert.equal(c.over, 150 + 4 * 270);
    const quick = courseOf({ roa: 'General', halfLife: '30 min' })!;
    assert.equal(quick.peakStart, 15);
    assert.equal(quick.over, 135);
});
