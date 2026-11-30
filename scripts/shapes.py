# Writes public/data/shapes/<cid>.json: each drawn compound's shape in
# space (<id>.json for one drawn here that PubChem doesn't list, cid null),
# space, for the structure viewer (src/components/StructureViewer.tsx), as
#
#   { a: [[element, x, y, z], …], b: [[from, to, order], …] }
#
# x, y and z are in ångström times 100, hydrogens included.
#
# The shape is worked out here, from the same structure the flat drawing is
# made from (public/data/structures/, PubChem's 2D record with its wedges),
# with RDKit: ETKDG places the atoms, MMFF94 relaxes them. Nothing is fetched,
# and the page asks nobody but this site for it.
#
#   pip install rdkit
#   python3 scripts/shapes.py            what isn't written yet
#   python3 scripts/shapes.py --all      everything again
#
# A compound too big to place well (over 180 heavy atoms), or one RDKit
# can't place at all, gets no file: the viewer then shows the flat drawing only.

import json, os, sys, glob
from multiprocessing import Pool
from rdkit import Chem, RDLogger
from rdkit.Chem import AllChem
from rdkit.Geometry import Point3D

RDLogger.DisableLog('rdApp.*')
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SRC = os.path.join(ROOT, 'public/data/structures')
OUT = os.path.join(ROOT, 'public/data/shapes')
MAX_HEAVY = 180
ORDER = {1: Chem.BondType.SINGLE, 2: Chem.BondType.DOUBLE, 3: Chem.BondType.TRIPLE}


def to_mol(s):
    m = Chem.RWMol()
    for el, x, y, h, q in s['a']:
        a = Chem.Atom(el)
        a.SetFormalCharge(q)
        a.SetNumExplicitHs(h)
        a.SetNoImplicit(True)
        m.AddAtom(a)
    for f, t, o, st in s['b']:
        m.AddBond(f, t, ORDER.get(o, Chem.BondType.SINGLE))
        b = m.GetBondBetweenAtoms(f, t)
        if st == 1:
            b.SetBondDir(Chem.BondDir.BEGINWEDGE)
        elif st == 6:
            b.SetBondDir(Chem.BondDir.BEGINDASH)
    conf = Chem.Conformer(m.GetNumAtoms())
    for i, (_, x, y, *_r) in enumerate(s['a']):
        conf.SetAtomPosition(i, Point3D(x / 100, y / 100, 0))
    conf.Set3D(False)
    m.AddConformer(conf, assignId=True)
    mol = m.GetMol()
    Chem.SanitizeMol(mol)
    Chem.AssignChiralTypesFromBondDirs(mol)
    Chem.DetectBondStereochemistry(mol)
    Chem.AssignStereochemistry(mol, cleanIt=True, force=True)
    return mol


def shape(s):
    mol = to_mol(s)
    if mol.GetNumHeavyAtoms() > MAX_HEAVY or mol.GetNumHeavyAtoms() < 2:
        return None
    mol = Chem.AddHs(mol, addCoords=True)
    mol.RemoveAllConformers()
    p = AllChem.ETKDGv3()
    p.randomSeed = 0xC0FFEE
    p.timeout = 20
    if AllChem.EmbedMolecule(mol, p) != 0:
        p.useRandomCoords = True
        if AllChem.EmbedMolecule(mol, p) != 0:
            return None
    try:
        if AllChem.MMFFHasAllMoleculeParams(mol):
            AllChem.MMFFOptimizeMolecule(mol, maxIters=600)
        else:
            AllChem.UFFOptimizeMolecule(mol, maxIters=600)
    except Exception:
        pass
    # Bonds as the flat drawing has them: a ring's alternating single and
    # double bonds, not RDKit's aromatic ones.
    Chem.Kekulize(mol, clearAromaticFlags=True)
    c = mol.GetConformer()
    # Centred on the middle, so the viewer turns it about itself.
    pts = [c.GetAtomPosition(i) for i in range(mol.GetNumAtoms())]
    cx, cy, cz = (sum(getattr(q, k) for q in pts) / len(pts) for k in 'xyz')
    atoms = [[a.GetSymbol(), round((q.x - cx) * 100), round((q.y - cy) * 100), round((q.z - cz) * 100)] for a, q in zip(mol.GetAtoms(), pts)]
    order = {Chem.BondType.SINGLE: 1, Chem.BondType.DOUBLE: 2, Chem.BondType.TRIPLE: 3}
    bonds = [[b.GetBeginAtomIdx(), b.GetEndAtomIdx(), order.get(b.GetBondType(), 1)] for b in mol.GetBonds()]
    return {'a': atoms, 'b': bonds}


def work(item):
    cid, s = item
    try:
        return cid, shape(s)
    except Exception:
        return cid, None


def main():
    redo = '--all' in sys.argv
    os.makedirs(OUT, exist_ok=True)
    by_cid = {}
    for f in sorted(glob.glob(os.path.join(SRC, '*.json'))):
        for id_, v in json.load(open(f)).items():
            key = v and (v['cid'] or id_)
            if v and key not in by_cid:
                by_cid[key] = v
    todo = [(cid, s) for cid, s in by_cid.items() if redo or not os.path.exists(os.path.join(OUT, f'{cid}.json'))]
    done = skipped = 0
    with Pool() as pool:
        for cid, out in pool.imap_unordered(work, todo, chunksize=4):
            path = os.path.join(OUT, f'{cid}.json')
            if out is None:
                skipped += 1
                if os.path.exists(path):
                    os.remove(path)
                continue
            with open(path, 'w') as fh:
                json.dump(out, fh, separators=(',', ':'))
            done += 1
    print(f'{done} shapes written, {skipped} left flat, of {len(by_cid)} compounds')


if __name__ == '__main__':
    main()
