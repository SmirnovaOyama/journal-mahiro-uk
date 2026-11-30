// A duration row from the Wikipedia infobox's "Onset of action" and
// "Duration of action" (scripts/pharmacology.mjs keeps them as `onset` and
// `lasts` in `pharmacology.body`), for a substance whose own duration rows
// draw no curve: PsychonautWiki and TripSit don't time it, but the article
// does (most of Shulgin's phenethylamines, many medicines).
//
//   node scripts/infobox-durations.mjs
//
// Also writes the rows cited by hand in scripts/data/manual-durations.json,
// for a substance the infobox doesn't time either (methylephedrine).
//
// The row is timed from the dose (`elapsed`): the onset as when it's first
// felt, a "Peak:" or "Tmax" as when it's strongest, the duration as when it's
// over. Each route the infobox names ("Oral: 4–10 hours; Inhalation: 2–4
// hours") gets its own row. Words with no number ("Short", "Probably long"),
// a time to steady state, and a duration in days or weeks (a depot, a
// steroid) are left out. The row carries `source`, the article, and is
// written again on every run, so a source that times it later wins.
//
// Where the infobox gives no duration either, its elimination half-life
// draws the level in the body instead (`halfLife`, src/lib/time.ts
// halfLifeCourse): an estimate, said as one wherever it's shown.

import fs from 'node:fs';
import path from 'node:path';

const DIR = 'public/data/substances';
const MANUAL = JSON.parse(fs.readFileSync('scripts/data/manual-durations.json', 'utf8')).entries;

const UNIT = [
    [/^(s|sec|secs|second|seconds)$/, 's'],
    [/^(m|min|mins|minute|minutes)$/, 'min'],
    [/^(h|hr|hrs|hour|hours)$/, 'h'],
];

const ROUTE = [
    [/^(oral|by mouth|po)$/i, 'Oral'],
    [/^(iv|intravenous|intravenously)$/i, 'Intravenous'],
    [/^(im|intramuscular)$/i, 'Intramuscular'],
    [/^(s\.?c\.?|subcutaneous)$/i, 'Subcutaneous'],
    [/^(inhalation|inhaled|smoking|smoked|vaporized)$/i, 'Smoked'],
    [/^(intranasal|insufflated|nasal)$/i, 'Insufflated'],
    [/^(sublingual)$/i, 'Sublingual'],
    [/^(rectal)$/i, 'Rectal'],
];

/** "Oral: 1–2 hours; IV: Seconds" → { Oral: '1–2 hours', Intravenous: 'Seconds' }.
 *  Without route names, the whole under ''. A part naming a route we don't
 *  map is dropped. */
function byRoute(says) {
    const out = {};
    const parts = says.split(/;\s*/);
    let any = false;
    for (const part of parts) {
        const m = part.match(/^([A-Za-z. ]{1,20}):\s*(.*)$/);
        if (m && !/^(peak|tmax)$/i.test(m[1].trim())) {
            any = true;
            const route = ROUTE.find(([re]) => re.test(m[1].trim()))?.[1];
            if (route) out[route] = (out[route] ? out[route] + '; ' : '') + m[2];
        } else {
            out[''] = (out[''] ? out[''] + '; ' : '') + part;
        }
    }
    // "0.5 hours; Peak: 1 hour" stays together: Peak isn't a route.
    if (any && out['']) {
        for (const k of Object.keys(out)) if (k) out[k] += '; ' + out[''];
        delete out[''];
    }
    return out;
}

/** The first time span in words, as the data's "1–2 h" / "30 min". A figure
 *  only in brackets ('"Short" (~5 hours)') is read too, but not a range or
 *  an upper bound beside the main one ("(range 3–12 h)", "(but up to 24 hours)"). */
function span(text) {
    return spanIn(text) ?? spanIn(text.replace(/\((?:range|but|mean|up)[^)]*\)/gi, ' ').replace(/[()]/g, ' '));
}

function spanIn(text) {
    const clean = text
        .replace(/\(.*?\)/g, ' ')
        .replace(/\bwithin\b/gi, ' ')
        .replace(/\s*(?:±|\+\/-)\s*[\d.]+/g, '')
        .replace(/[~≈≤≥<>]|\bup to\b|\babout\b|\bapprox\.?/gi, ' ');
    // "30 seconds to 5 minutes", "20 min–5 h": two units, said in minutes.
    const two = clean.match(/(\d+(?:\.\d+)?)\s*([a-zA-Z]+)\s*(?:–|-|to)\s*(\d+(?:\.\d+)?)\s*([a-zA-Z]+)/);
    const u2 = two && [two[2], two[4]].map(w => UNIT.find(([re]) => re.test(w.toLowerCase()))?.[1]);
    if (two && u2[0] && u2[0] === u2[1] && parseFloat(two[3]) > parseFloat(two[1])) return `${parseFloat(two[1])}–${parseFloat(two[3])} ${u2[0]}`;
    if (two && u2[0] && u2[1] && u2[0] !== u2[1]) {
        const k = { s: 1 / 60, min: 1, h: 60 };
        const lo = +(parseFloat(two[1]) * k[u2[0]]).toFixed(2);
        const hi = +(parseFloat(two[3]) * k[u2[1]]).toFixed(2);
        return hi > lo ? `${lo}–${hi} min` : null;
    }
    const m = clean.match(/(\d+(?:\.\d+)?)\s*(?:(?:–|-|to)\s*(\d+(?:\.\d+)?))?\s*([a-zA-Z]+)/);
    if (!m) return null;
    const unit = UNIT.find(([re]) => re.test(m[3].toLowerCase()))?.[1];
    if (!unit) return null;
    const lo = parseFloat(m[1]);
    const hi = m[2] ? parseFloat(m[2]) : lo;
    if (!(hi >= lo) || hi === 0) return null;
    return lo === hi ? `${lo} ${unit}` : `${lo}–${hi} ${unit}`;
}

/** Routes said in brackets after each figure ("10–20 min (IV), 0.5–3 h
 *  (local)"): which figure is whose is left unread. */
const mixedRoutes = text => (text.match(/\((?:iv|intravenous|local|injection|by mouth|gel|non-gel)\)/gi) ?? []).length > 1;

/** Onset words → when first felt and, where given, when strongest. */
function onsetOf(text) {
    // "Slow over 3 hours or rapid", "Very slow": no time to go by.
    if (/steady|\bor rapid\b|\bslow\b/i.test(text) || mixedRoutes(text)) return { peak: null, onset: null };
    const peakPart = text.match(/(?:peak|tmax)\s*:?\s*([^;]*)/i);
    const tmaxOnly = /\b(tmax|cmax|peak plasma)\b|\((?:tmax|cmax|peak)\)/i.test(text) && !/;\s*peak/i.test(text);
    if (tmaxOnly) return { peak: span(text.replace(/tmax\s*:?/i, '')) };
    const first = text.split(/;\s*peak/i)[0];
    return {
        onset: /^\s*peak/i.test(first) ? null : span(first),
        peak: peakPart ? span(peakPart[1]) : null,
    };
}

function lastsOf(text) {
    if (/steady|tmax|\b(day|days|week|weeks)\b/i.test(text) || mixedRoutes(text)) return null;
    return span(text);
}

/** A half-life in hours or minutes, for people: not one measured in
 *  animals, a prodrug's conversion, a depot's, or one over two days (its
 *  curve would run past a week). */
function halfLifeOf(text) {
    if (/\b(cats?|dogs?|rats?|mice|horses?|convert|decanoate|days?|weeks?|unknown)\b/i.test(text)) return null;
    const t = span(text);
    if (!t) return null;
    const m = t.match(/([\d.]+)(?:–([\d.]+))? (s|min|h)$/);
    const hi = parseFloat(m[2] ?? m[1]) * { s: 1 / 3600, min: 1 / 60, h: 1 }[m[3]];
    return hi <= 48 ? t : null;
}

const wikipedia = d => d.helpfulLinks?.find(l => l.title === 'Wikipedia')?.url
    ?? (d.pharmacology?.source === 'Wikipedia' && d.pharmacology.url?.split('#')[0]);

const timed = s => /\d/.test(s ?? '');
let wrote = 0, changed = 0, halves = 0;
for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('.json'))) {
    const file = path.join(DIR, f);
    const d = JSON.parse(fs.readFileSync(file, 'utf8'));
    const before = JSON.stringify(d.durationRows);
    // This script's rows from the last run go first, so they're worked out again.
    d.durationRows = (d.durationRows ?? []).filter(r => !r.source);
    const own = d.durationRows.some(r => timed(r.total) || timed(r.peak) || timed(r.offset));
    const body = d.pharmacology?.body ?? [];
    const onset = body.find(b => b.what === 'onset')?.says;
    const lasts = body.find(b => b.what === 'lasts')?.says;
    const url = wikipedia(d);
    if (!own && lasts && url) {
        const onsets = onset ? byRoute(onset) : {};
        const totals = byRoute(lasts);
        const generalOnset = onsets[''];
        for (const [route, words] of Object.entries(totals)) {
            const total = lastsOf(words);
            if (!total) continue;
            const o = onsetOf(onsets[route] ?? generalOnset ?? '');
            // An untimed row for the same route (TripSit's onset alone) gives way.
            d.durationRows = d.durationRows.filter(r => r.roa !== (route || 'General'));
            d.durationRows.push({
                roa: route || 'General',
                ...(o.onset && { onset: o.onset }),
                ...(o.peak && { peak: o.peak }),
                total,
                elapsed: true,
                source: { name: 'Wikipedia infobox', url },
            });
        }
    }
    // A page cited by hand (scripts/data/manual-durations.json).
    const manual = MANUAL[d.id];
    if (manual && !own && !d.durationRows.some(r => r.source?.name === 'Wikipedia infobox')) {
        for (const row of manual.rows) {
            d.durationRows = d.durationRows.filter(r => r.roa !== row.roa);
            d.durationRows.push({ ...row, source: manual.source });
        }
    }
    // Nothing times its effects: its half-life draws the level in the body.
    const half = body.find(b => b.what === 'halfLife')?.says;
    const drawn = own || d.durationRows.some(r => r.source);
    // A depot's half-life is its release from the muscle, not the drug's.
    const depot = /decanoate|enanthate|palmitate|undecanoate/.test(d.id);
    const t = !drawn && !depot && half && url ? halfLifeOf(half) : null;
    if (t) {
        const tmax = onset && /tmax|cmax|peak/i.test(onset) ? onsetOf(onset).peak : null;
        d.durationRows = d.durationRows.filter(r => r.roa !== 'General');
        d.durationRows.push({
            roa: 'General',
            halfLife: t,
            ...(tmax && { peak: tmax }),
            source: { name: 'Wikipedia infobox', url },
        });
        halves++;
    }
    if (d.durationRows.some(r => r.source?.name === 'Wikipedia infobox' && !r.halfLife)) wrote++;
    if (JSON.stringify(d.durationRows) !== before) {
        fs.writeFileSync(file, JSON.stringify(d));
        changed++;
    }
}
console.log(`${wrote} substances timed from Wikipedia's infobox, ${halves} by their half-life alone (${changed} files changed)`);
