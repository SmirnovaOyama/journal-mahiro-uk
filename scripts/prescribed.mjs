// Writes each medicine's label maximum beside its dose levels: a dose row's
// `prescribed`, from scripts/lib/prescribed.mjs, for the rows whose levels
// come from recreational use. Run after scripts/sync-substances.mjs, which
// writes the rows afresh; a row the table no longer covers loses its figure.
//
//   node scripts/prescribed.mjs

import fs from 'node:fs/promises';
import path from 'node:path';
import { PRESCRIBED, prescribedFor } from './lib/prescribed.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIR = path.join(ROOT, 'public/data/substances');

let written = 0;
const unmatched = [];
for (const f of await fs.readdir(DIR)) {
    if (!f.endsWith('.json')) continue;
    const file = path.join(DIR, f);
    const before = await fs.readFile(file, 'utf8');
    const d = JSON.parse(before);
    let hit = false;
    for (const row of d.doseRows ?? []) {
        const p = prescribedFor(d.id, row);
        if (p) {
            row.prescribed = p;
            hit = true;
        } else delete row.prescribed;
    }
    if (PRESCRIBED[d.id] && !hit) unmatched.push(d.id);
    const after = JSON.stringify(d);
    if (after !== before) {
        await fs.writeFile(file, after);
        written++;
    }
}
const missing = Object.keys(PRESCRIBED).filter(id => !unmatched.includes(id)).length;
console.log(`${missing} of ${Object.keys(PRESCRIBED).length} medicines carry their label's maximum (${written} files written).`);
if (unmatched.length) {
    console.log(`No dose row for: ${unmatched.join(', ')}`);
    process.exitCode = 1;
}
