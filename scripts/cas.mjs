// Each substance's CAS Registry Number: `cas` ("58-08-2") on every
// substance whose drawing is of the substance itself, the same ones that
// have a formula (scripts/formulas.mjs). A plant, a mixture, a product or a
// family of drugs has no single number and gets none. The number is the one
// for the compound drawn, so a salt where the drawing is of a salt, and the
// free base where it is of the base, which it nearly always is.
//
// Two sources must agree: Wikidata's CAS number (P231) on the item for the
// PubChem compound (P662), and PubChem's own list of registry numbers for
// that compound. Every number must pass its check digit. Where they don't
// agree, or either has none, the substance is left without one.
//
// A compound PubChem has no number for (ISRIB) can't be asked about at all:
// its number is written by hand beside its drawing in
// scripts/draw-structures.mjs, from the source its entry names, and still
// has to pass its check digit.
//
// The answers are kept in scripts/data/cas.json, by compound, and committed,
// so running the data sync again never loses them: only compounds not in it
// yet are asked about. A number corrected by hand there stays.
//
//   node scripts/cas.mjs            ask about what isn't in cas.json, then write
//   node scripts/cas.mjs --refetch  ask about every compound again
//   node scripts/cas.mjs --write    only write, from cas.json
//
// Run after fetch-structures.mjs, which settles each substance's compound.

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readStructures } from './lib/structures.mjs';
import { agreed, isCas } from './lib/cas.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'public/data');
const DIR = path.join(DATA, 'substances');
const TABLE = path.join(ROOT, 'scripts/data/cas.json');
const UA = 'substance-reference-sync/1.0 (harm-reduction reference; contact via site)';
const refetch = process.argv.includes('--refetch');
const offline = process.argv.includes('--write');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const chunks = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

async function fetchRetry(url, init = {}) {
    for (let k = 0; k < 6; k++) {
        try {
            const res = await fetch(url, { ...init, headers: { 'User-Agent': UA, ...(init.headers ?? {}) } });
            if (res.ok || res.status === 404) return res;
            await sleep(Number(res.headers.get('retry-after')) * 1000 || 3000 * (k + 1));
        } catch {
            await sleep(3000 * (k + 1));
        }
    }
    throw new Error(`gave up on ${url.slice(0, 100)}`);
}

const structures = await readStructures(ROOT);
// { cid: "58-08-2" | null }: null when asked and the sources didn't agree.
let table = {};
try {
    table = JSON.parse(await fs.readFile(TABLE, 'utf8'));
} catch {
    /* first run */
}

const cids = [...new Set(Object.values(structures).filter(s => s?.role === 'self' && s.cid).map(s => String(s.cid)))];
const unknown = refetch ? cids : cids.filter(c => !(c in table));
if (unknown.length && !offline) {
    console.log(`Asking Wikidata and PubChem for the CAS number of ${unknown.length} compounds…`);
    const wd = {};
    for (const part of chunks(unknown, 200)) {
        const query = `SELECT ?cid ?cas WHERE { VALUES ?cid { ${part.map(c => `"${c}"`).join(' ')} } ?item wdt:P662 ?cid; wdt:P231 ?cas. }`;
        const res = await fetchRetry('https://query.wikidata.org/sparql', {
            method: 'POST',
            headers: { Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' },
            body: `query=${encodeURIComponent(query)}`,
        });
        if (!res.ok) throw new Error(`Wikidata ${res.status}`);
        for (const b of (await res.json()).results.bindings) (wd[b.cid.value] ??= []).push(b.cas.value);
        await sleep(500);
    }
    const pc = {};
    for (const part of chunks(unknown, 100)) {
        const res = await fetchRetry('https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/xrefs/RN/JSON', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: `cid=${part.join(',')}`,
        });
        if (res.ok) for (const i of (await res.json()).InformationList?.Information ?? []) pc[i.CID] = i.RN ?? [];
        await sleep(400);
    }
    for (const c of unknown) {
        if (refetch && table[c] && !agreed(wd[c], pc[c])) console.log(`  ${c}: kept ${table[c]}, the sources no longer agree`);
        else table[c] = agreed(wd[c], pc[c]);
    }
    const sorted = Object.fromEntries(Object.keys(table).sort((a, b) => a - b).map(k => [k, table[k]]));
    await fs.writeFile(TABLE, JSON.stringify(sorted, null, 1) + '\n');
}

let given = 0;
const left = [];
const byId = {};
for (const f of (await fs.readdir(DIR)).filter(f => f.endsWith('.json'))) {
    const file = path.join(DIR, f);
    const d = JSON.parse(await fs.readFile(file, 'utf8'));
    const s = structures[d.id];
    // Where PubChem has no compound for it, the two sources can't be asked
    // to agree: the number is the one written by hand beside its drawing
    // (scripts/draw-structures.mjs), from the source the entry names.
    const cas = s?.role === 'self' ? (s.cid ? table[String(s.cid)] : (s.cas ?? null)) : null;
    const before = d.cas;
    delete d.cas;
    if (cas && isCas(cas)) {
        d.cas = cas;
        byId[d.id] = cas;
        given++;
    } else if (s?.role === 'self') left.push(d.id);
    if (d.cas !== before) await fs.writeFile(file, JSON.stringify(d));
}
// The index carries it too, so a search finds a substance by its number.
const indexFile = path.join(DATA, 'index.json');
const index = JSON.parse(await fs.readFile(indexFile, 'utf8'));
for (const e of index) {
    delete e.cas;
    if (byId[e.id]) e.cas = byId[e.id];
}
await fs.writeFile(indexFile, JSON.stringify(index));
await fs.mkdir(path.join(ROOT, 'scripts/.cache'), { recursive: true });
await fs.writeFile(path.join(ROOT, 'scripts/.cache/cas-left.txt'), left.sort().join('\n') + '\n');
console.log(`${given} of ${index.length} substances have a CAS number; ${left.length} drawn as themselves have none (scripts/.cache/cas-left.txt).`);
