// Gathers what AI made of every substance in the catalogue, batch by batch
// (scripts/data/ai-check/out/*.json, written under the rules in
// scripts/data/ai-check/RULES.md), into the files the data is built from:
//
// - scripts/data/ai-checked.json: each source's English passage (summary,
//   how it works, uses, recreational use, side effects) in 正體中文 and
//   简体中文, keyed to the English it was made from, so a passage the
//   sources later change loses its translation; what each substance does in
//   the body that matters in a mix (its `traits`, lib/traits.ts); and where
//   the AI thought the catalogue's data was wrong (`flag`), to be looked at.
// - scripts/data/ai-written.json: the sections no source has anything for,
//   added beside what is there (scripts/ai-fill.mjs then puts them in).
//
//   node scripts/ai-check.mjs && node scripts/ai-fill.mjs
//
// The 简体中文 is Wikipedia's converter's (scripts/lib/hans.mjs), asked once
// for each line: a line already converted is kept.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { toHans } from './lib/hans.mjs';
import { hansQuotes, mendPairs } from './lib/pairs.mjs';

const DIR = 'scripts/data/ai-check';
const OUT = 'scripts/data/ai-checked.json';
const WRITTEN = 'scripts/data/ai-written.json';
const PASSAGES = ['summary', 'pharmacology', 'uses', 'recreational', 'sideEffects'];
const SECTIONS = ['pharmacology', 'uses', 'sideEffects'];

/** The first characters of a hash of the English, to know it's the same.
 *  Brackets, quote marks and spacing don't count, so a passage whose
 *  punctuation a later script mends keeps its translation. */
export const of = en =>
    crypto
        .createHash('sha1')
        .update(en.replace(/[()[\]{}"'“”‘’「」]/g, '').replace(/\s+/g, ' ').trim())
        .digest('hex')
        .slice(0, 10);

// The words a trait may be: those lib/traits.ts knows.
const TRAITS = new Set([...fs.readFileSync('src/lib/traits.ts', 'utf8').split('export type Trait =')[1].split(';')[0].matchAll(/\|\s*'(\w+)'/g)].map(m => m[1]));

const input = new Map();
for (const f of fs.readdirSync(path.join(DIR, 'in')).filter(f => f.endsWith('.json')))
    for (const it of JSON.parse(fs.readFileSync(path.join(DIR, 'in', f), 'utf8'))) input.set(it.id, it);
const got = {};
for (const f of fs.readdirSync(path.join(DIR, 'out')).filter(f => f.endsWith('.json')).sort())
    Object.assign(got, JSON.parse(fs.readFileSync(path.join(DIR, 'out', f), 'utf8')));

const before = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : { entries: {} };
const written = JSON.parse(fs.readFileSync(WRITTEN, 'utf8'));
const hansOf = new Map();
for (const e of Object.values(before.entries)) for (const t of Object.values(e.tr ?? {})) if (t.zhHans) hansOf.set(t.zh, t.zhHans);
for (const e of Object.values(written.entries)) for (const t of Object.values(e)) if (t?.zh && t.zhHans) hansOf.set(t.zh, t.zhHans);

/** The substance by its Chinese name where the AI left its English one
 *  standing ("Zolpidem 是…"), unless the Chinese name is already there
 *  and the English only glosses it. */
const zhNameOf = id => {
    try {
        return JSON.parse(fs.readFileSync(`public/data/substances/${id}.json`, 'utf8')).zh;
    } catch {
        return undefined;
    }
};
const named = (id, name, zh) => {
    const own = zhNameOf(id);
    zh = mendPairs(zh);
    if (!own || !name || zh.includes(own)) return zh;
    const re = new RegExp(`(?<![A-Za-z0-9-])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z0-9-])`, 'gi');
    // No space is left between it and the Chinese beside it ("佐沛眠是").
    return zh.replace(re, own).replace(/(?<=[\u3400-\u9fff])[ \u00a0]+(?=[\u3400-\u9fff])/g, '');
};

const entries = { ...before.entries };
/** The sections of ai-written.json this script put there, by id/section. */
const wrote = new Set(before.wrote ?? []);
const count = { substances: 0, translated: 0, written: 0, traits: 0, dropped: 0, flags: 0 };
const fresh = [];
for (const [id, r] of Object.entries(got)) {
    const src = input.get(id);
    if (!src) {
        console.warn(`not asked for: ${id}`);
        continue;
    }
    count.substances++;
    const e = {};
    for (const k of PASSAGES) {
        const en = src.translate?.[k];
        const zh = r.tr?.[k] && named(id, src.name, r.tr[k].trim());
        if (!en || !zh) continue;
        e.tr ??= {};
        e.tr[k] = { of: of(en), zh };
        count.translated++;
        if (!hansOf.has(zh)) fresh.push(zh);
    }
    const traits = (r.traits ?? []).filter(t => TRAITS.has(t));
    count.dropped += (r.traits ?? []).length - traits.length;
    e.traits = [...new Set(traits)];
    if (traits.length) count.traits++;
    if (r.flag) {
        e.flag = r.flag;
        count.flags++;
    }
    for (const k of SECTIONS) {
        const w = r.write?.[k];
        if (!src.write?.includes(k) || !w?.en || !w?.zh) continue;
        written.entries[id] ??= {};
        const zh = named(id, src.name, w.zh.trim());
        const had = written.entries[id][k];
        // One this script wrote before is written again; one from elsewhere stays.
        if (had && !wrote.has(`${id}/${k}`)) continue;
        wrote.add(`${id}/${k}`);
        written.entries[id][k] = { en: w.en.trim(), zh, ...(had?.zh === zh && had.zhHans ? { zhHans: had.zhHans } : {}) };
        count.written++;
        if (!hansOf.has(zh)) fresh.push(zh);
    }
    entries[id] = e;
}

// Every new line in 简体, as Wikipedia's converter writes it.
const lines = [...new Set(fresh)];
if (lines.length) {
    console.log(`${lines.length} lines to put into 简体中文`);
    const out = await toHans(lines, (i, n) => process.stdout.write(`\r${i}/${n}`));
    console.log();
    lines.forEach((l, k) => hansOf.set(l, out[k]));
}
const hansFor = (zh, had) => mendPairs(hansQuotes(hansOf.get(zh) ?? had ?? zh));
for (const e of Object.values(entries)) for (const t of Object.values(e.tr ?? {})) t.zhHans = hansFor(t.zh, t.zhHans);
for (const e of Object.values(written.entries)) for (const t of Object.values(e)) if (t?.zh && !t.zhHans) t.zhHans = hansFor(t.zh);

const sorted = Object.fromEntries(Object.keys(entries).sort().map(k => [k, entries[k]]));
fs.writeFileSync(
    OUT,
    JSON.stringify(
        {
            by: 'Claude (Anthropic)',
            date: '2026-11-28',
            rules: 'Each source passage put into 正體中文 faithfully and whole, nothing added; 简体中文 from Wikipedia’s converter. Traits: what each substance does in the body that matters in a mix, from what is well established of it or its close class. See scripts/data/ai-check/RULES.md.',
            entries: sorted,
            wrote: [...wrote].sort(),
        },
        null,
        1,
    ) + '\n',
);
written.rules = `${written.rules.replace(/ zhHans is .*$/, '')} zhHans is zh converted by Wikipedia's converter (zh-cn), or OpenCC (tw2sp) for the first ones.`;
fs.writeFileSync(WRITTEN, JSON.stringify(written, null, 1) + '\n');
console.log(count);
