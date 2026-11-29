// Puts what an AI wrote into each substance's file, as its `ai` key, only
// where the sources left that section empty. Run last in `npm run data`,
// after the scripts that write the sourced sections, so a section a source
// fills later loses its AI words on the next run.
//
//   node scripts/ai-fill.mjs
//
// The words live in scripts/data/ai-written.json, keyed by substance id:
// { summary, pharmacology, uses, sideEffects, fact } each as
// { en, zh (正體中文), zhHans (简体中文, from OpenCC) }, and `contains`, the
// ids of a plant's or mixture's main compounds. They were written by Claude
// (Anthropic) on 2026-11-27 under rules kept with them (`rules` in the
// file): no doses, timings or half-lives, nothing on what mixes, and
// nothing where it didn't know. To take them all out, delete that file and
// run this again.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { hansQuotes, mendPairs } from './lib/pairs.mjs';

const DIR = 'public/data/substances';
const SOURCE = 'scripts/data/ai-written.json';
const TEXT = ['summary', 'pharmacology', 'uses', 'sideEffects', 'fact'];

const written = fs.existsSync(SOURCE) ? JSON.parse(fs.readFileSync(SOURCE, 'utf8')) : { entries: {} };
const files = fs.readdirSync(DIR).filter(f => f.endsWith('.json'));
const all = new Map(files.map(f => [f.slice(0, -5), JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'))]));

// Is this section empty in what the sources gave?
const empty = (d, k) => {
    if (k === 'fact') return true;
    if (k === 'summary') return !d.summary;
    return !d[k]?.text;
};

const count = Object.fromEntries([...TEXT, 'contains'].map(k => [k, 0]));
let changed = 0;
for (const [id, d] of all) {
    const w = written.entries?.[id];
    const ai = {};
    if (w) {
        // OpenCC gives the 简体 its characters but keeps 正體中文's 「」, so
        // its quotation marks are 简体's here, and every pair is whole.
        for (const k of TEXT)
            if (w[k]?.en && w[k]?.zh && empty(d, k))
                ai[k] = { ...w[k], en: mendPairs(w[k].en), zh: mendPairs(w[k].zh), ...(w[k].zhHans ? { zhHans: mendPairs(hansQuotes(w[k].zhHans)) } : {}) };
        // Each compound's formula is the catalogue's own, from PubChem: none
        // is taken from the AI.
        if (!d.formula && w.contains?.length) {
            const parts = w.contains
                .map(c => all.get(c))
                .filter(c => c?.formula)
                .map(c => ({ id: c.id, name: c.name, ...(c.zh ? { zh: c.zh } : {}), formula: c.formula }));
            if (parts.length) ai.contains = parts;
        }
    }
    const before = JSON.stringify(d.ai ?? null);
    if (Object.keys(ai).length) {
        d.ai = { by: written.by, date: written.date, ...ai };
        for (const k of Object.keys(ai)) if (k in count) count[k]++;
    } else delete d.ai;
    if (JSON.stringify(d.ai ?? null) !== before) {
        fs.writeFileSync(path.join(DIR, `${id}.json`), JSON.stringify(d));
        changed++;
    }
}
console.log(`AI words in ${changed} files changed:`, count);

/* And what AI made of every substance (scripts/ai-check.mjs): each
   source's English passage in Chinese, where it was made from the English
   the file has now, and in the index what each one does in the body that
   matters in a mix (lib/traits.ts). */
const CHECKED = 'scripts/data/ai-checked.json';
const checked = fs.existsSync(CHECKED) ? JSON.parse(fs.readFileSync(CHECKED, 'utf8')).entries : {};
// As scripts/ai-check.mjs keys it: brackets, quote marks and spacing don't count.
const of = en =>
    crypto
        .createHash('sha1')
        .update(en.replace(/[()[\]{}"'“”‘’「」]/g, '').replace(/\s+/g, ' ').trim())
        .digest('hex')
        .slice(0, 10);
const pick = (t, en) => (t && en && t.of === of(en) ? { zh: t.zh, zhHans: t.zhHans } : undefined);
const put = (o, k, v) => (v ? (o[k] = v) : delete o[k]);
let translated = 0;
let touched = 0;
for (const [id, d] of all) {
    const tr = checked[id]?.tr ?? {};
    const before = JSON.stringify(d);
    put(d, 'summaryTr', pick(tr.summary, d.summary));
    for (const k of ['pharmacology', 'uses', 'sideEffects']) if (d[k]) put(d[k], 'tr', pick(tr[k], d[k].text));
    if (d.uses) put(d.uses, 'recreationalTr', pick(tr.recreational, d.uses.recreational));
    translated += [d.summaryTr, d.pharmacology?.tr, d.uses?.tr, d.uses?.recreationalTr, d.sideEffects?.tr].filter(Boolean).length;
    if (JSON.stringify(d) !== before) {
        fs.writeFileSync(path.join(DIR, `${id}.json`), JSON.stringify(d));
        touched++;
    }
}
/* And the corrections made where the AI flagged the catalogue's own data
   as wrong and a second, more careful AI pass agreed (scripts/data/
   corrections.json): a kind, a family, the groups the mix checker reads,
   a Chinese name. Applied here, after every script that writes them, so
   the next sync keeps them. */
const CORRECTIONS = 'scripts/data/corrections.json';
const corrections = fs.existsSync(CORRECTIONS) ? JSON.parse(fs.readFileSync(CORRECTIONS, 'utf8')).entries : {};
const fixName = (o, k, from, to) => {
    if (o[k] === undefined) return;
    const left = o[k]
        .split(/\s*,\s*/)
        .filter(n => n && n !== from && n !== to);
    if (left.length) o[k] = left.join(', ');
    else delete o[k];
};
const correct = (o, c, file) => {
    if (c.category) o.category = c.category;
    if (c.chemicalClass !== undefined) o.chemicalClass = c.chemicalClass;
    if (c.groups) {
        if (c.groups.length) o.groups = c.groups;
        else delete o.groups;
    }
    for (const [k, other, alias] of [
        ['zh', 'zhOther', 'zhAliases'],
        ['zhHans', 'zhHansOther', 'zhAliases'],
    ]) {
        if (!c[k] || o[k] === c[k]) continue;
        const was = o[k];
        o[k] = c[k];
        // A name that was another substance's (coca's 古柯鹼, cocaine)
        // leaves search, and the opening that came with it goes; one only
        // miswritten (Γ for γ) or one of two in use stays to search by.
        if (!was || !c.wrongName) continue;
        fixName(o, other, was, c[k]);
        fixName(o, alias, was, c[k]);
        if (file) {
            delete o.summaryZh;
            delete o.summaryZhHans;
            if (o.helpfulLinks) o.helpfulLinks = o.helpfulLinks.filter(l => !l.description?.startsWith('zh:'));
        }
    }
};
let corrected = 0;
for (const [id, c] of Object.entries(corrections)) {
    const d = all.get(id);
    if (!d) continue;
    const before = JSON.stringify(d);
    correct(d, c, true);
    if (JSON.stringify(d) !== before) {
        fs.writeFileSync(path.join(DIR, `${id}.json`), JSON.stringify(d));
        corrected++;
    }
}

const INDEX = 'public/data/index.json';
const index = JSON.parse(fs.readFileSync(INDEX, 'utf8'));
for (const e of index) if (corrections[e.id]) correct(e, corrections[e.id], false);
let traited = 0;
for (const e of index) {
    const t = checked[e.id]?.traits;
    if (t?.length) {
        e.traits = t;
        traited++;
    } else delete e.traits;
}
fs.writeFileSync(INDEX, JSON.stringify(index));
console.log(`${translated} passages in Chinese, in ${touched} files changed; traits for ${traited} substances; ${corrected} files corrected`);
