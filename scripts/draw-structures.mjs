// Draws a molecule here, from its SMILES, with RDKit (scripts/draw-structure.py),
// for a substance PubChem can't be reached for, or whose drawing should be
// worked out locally. The drawing goes into public/data/structures as
// scripts/fetch-structures.mjs writes them, under the compound's PubChem
// CID, so that script keeps it on its next run rather than fetching it again.
//
//   node scripts/draw-structures.mjs            everything below
//   node scripts/draw-structures.mjs sugar      those
//
// Needs Python with RDKit (pip install rdkit). Nothing is sent anywhere.

import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseMolfile, readStructures, writeStructures } from './lib/structures.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/* What to draw: the compound's name as the page gives it, its PubChem CID
   (for the page's link, and so fetch-structures knows the drawing is of
   the same compound), and its SMILES with every stereocentre. */
const LOCAL = {
    // White sugar: α-D-glucopyranosyl-(1→2)-β-D-fructofuranoside.
    sugar: {
        name: 'Sucrose',
        cid: 5988,
        role: 'self',
        smiles: 'C([C@@H]1[C@H]([C@@H]([C@H]([C@H](O1)O[C@]2([C@H]([C@@H]([C@H](O2)CO)O)O)CO)O)O)O)O',
    },
};

const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(LOCAL);
const all = await readStructures(ROOT);
for (const id of ids) {
    const want = LOCAL[id];
    if (!want) throw new Error(`nothing to draw for ${id}: add it to LOCAL`);
    const molfile = execFileSync('python3', [path.join(ROOT, 'scripts/draw-structure.py'), want.smiles], { encoding: 'utf8' });
    const mol = parseMolfile(molfile);
    if (!mol) throw new Error(`no drawing for ${id}`);
    all[id] = { cid: want.cid, name: want.name, role: want.role, drawn: 'RDKit', ...mol };
    console.log(`${id}: ${mol.a.length} atoms, ${mol.b.length} bonds`);
}
await writeStructures(ROOT, all);
