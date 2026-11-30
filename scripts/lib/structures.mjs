// The drawings, kept as one small file per first letter of the substance's
// id (public/data/structures/a.json…), so a page loads only the letters it
// shows rather than three thousand drawings at once. src/components/Molecule.tsx
// reads them the same way.
import fs from 'node:fs/promises';
import path from 'node:path';

export const shardOf = id => (/^[a-z0-9]/.test(id) ? id[0] : '_');

export async function readStructures(root) {
    const dir = path.join(root, 'public/data/structures');
    const out = {};
    try {
        for (const f of await fs.readdir(dir)) if (f.endsWith('.json')) Object.assign(out, JSON.parse(await fs.readFile(path.join(dir, f), 'utf8')));
    } catch {
        /* none yet */
    }
    // Before the shards: one file.
    try {
        const old = JSON.parse(await fs.readFile(path.join(root, 'public/data/structures.json'), 'utf8'));
        for (const [k, v] of Object.entries(old)) if (!(k in out)) out[k] = v;
    } catch {
        /* gone */
    }
    return out;
}

export async function writeStructures(root, all) {
    const dir = path.join(root, 'public/data/structures');
    await fs.rm(dir, { recursive: true, force: true });
    await fs.mkdir(dir, { recursive: true });
    const shards = {};
    for (const [id, s] of Object.entries(all)) (shards[shardOf(id)] ??= {})[id] = s;
    for (const [k, v] of Object.entries(shards)) await fs.writeFile(path.join(dir, `${k}.json`), JSON.stringify(v));
    await fs.rm(path.join(root, 'public/data/structures.json'), { force: true });
}

const CHARGE = { 1: 3, 2: 2, 3: 1, 5: -1, 6: -2, 7: -3 };

/** A 2D V2000 molfile, PubChem's or one RDKit drew (scripts/draw-structures.mjs),
 *  as atoms and bonds to draw. */
export function parseMolfile(text) {
    const lines = text.split('\n');
    const counts = lines[3] ?? '';
    const nA = parseInt(counts.slice(0, 3)),
        nB = parseInt(counts.slice(3, 6));
    if (!nA) return null;
    const atoms = [];
    for (let i = 0; i < nA; i++) {
        const l = lines[4 + i];
        atoms.push({
            x: parseFloat(l.slice(0, 10)),
            y: parseFloat(l.slice(10, 20)),
            el: l.slice(31, 34).trim(),
            c: CHARGE[parseInt(l.slice(36, 39))] ?? 0,
            h: 0,
        });
    }
    const bonds = [];
    for (let i = 0; i < nB; i++) {
        const l = lines[4 + nA + i];
        bonds.push({
            a: parseInt(l.slice(0, 3)) - 1,
            b: parseInt(l.slice(3, 6)) - 1,
            o: parseInt(l.slice(6, 9)),
            s: parseInt(l.slice(9, 12)) || 0,
        });
    }
    for (const l of lines.slice(4 + nA + nB)) {
        if (!l.startsWith('M  CHG')) continue;
        const f = l.slice(6).trim().split(/\s+/).map(Number);
        for (let k = 1; k + 1 < f.length; k += 2) atoms[f[k] - 1].c = f[k + 1];
    }

    // Keep the largest piece (a salt's counter-ion goes).
    const adj = atoms.map(() => []);
    bonds.forEach(b => {
        adj[b.a].push(b.b);
        adj[b.b].push(b.a);
    });
    const comp = new Array(atoms.length).fill(-1);
    let best = -1,
        bestSize = 0;
    for (let i = 0; i < atoms.length; i++) {
        if (comp[i] !== -1) continue;
        const stack = [i];
        comp[i] = i;
        let heavy = 0;
        while (stack.length) {
            const v = stack.pop();
            if (atoms[v].el !== 'H') heavy++;
            for (const w of adj[v]) if (comp[w] === -1) (comp[w] = i), stack.push(w);
        }
        if (heavy > bestSize) (bestSize = heavy), (best = i);
    }

    // Hydrogens become counts on their atom, unless drawn as a stereo wedge
    // from a stereocentre, where the H is part of the drawing.
    const keep = atoms.map((a, i) => comp[i] === best && a.el !== 'H');
    for (const b of bonds) {
        const [x, y] = [atoms[b.a], atoms[b.b]];
        if (comp[b.a] !== best) continue;
        if (y.el === 'H' && x.el !== 'H') {
            if (b.s) keep[b.b] = true;
            else x.h++;
        } else if (x.el === 'H' && y.el !== 'H') {
            y.h++;
        }
    }
    const map = new Map();
    const a = [];
    atoms.forEach((at, i) => {
        if (!keep[i]) return;
        map.set(i, a.length);
        a.push([at.el, Math.round(at.x * 100), Math.round(at.y * 100), at.el === 'H' ? 0 : at.h, at.c]);
    });
    const bOut = bonds.filter(b => map.has(b.a) && map.has(b.b)).map(b => [map.get(b.a), map.get(b.b), b.o, b.s]);
    return a.length ? { a, b: bOut } : null;
}
