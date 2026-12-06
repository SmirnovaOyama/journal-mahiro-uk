"""A molecule's 2D drawing from its SMILES, worked out here with RDKit
rather than fetched from PubChem: prints a V2000 molfile, with bonds about
1 unit long as PubChem's are, and wedges at each stereocentre, and after it
one line of its formula and weight, for a compound PubChem has no number
for (scripts/draw-structures.mjs reads it).

    python3 scripts/draw-structure.py 'SMILES'

scripts/draw-structures.mjs runs it. Needs RDKit: pip install rdkit
"""

import sys

from rdkit import Chem
from rdkit.Chem import Descriptors, rdDepictor, rdMolDescriptors

smiles = sys.argv[1]
mol = Chem.MolFromSmiles(smiles)
if mol is None:
    sys.exit(f"not a SMILES RDKit can read: {smiles}")
parsed = mol

# CoordGen lays out rings and their links the way chemists draw them, ring
# systems upright and chains in zigzags; then the drawing is turned so its
# longest side runs across.
rdDepictor.SetPreferCoordGen(True)
rdDepictor.Compute2DCoords(mol, canonOrient=True)

# RDKit's bonds are 1.5 long, PubChem's 1: so every drawing is the same size.
conf = mol.GetConformer()
lengths = [
    (conf.GetAtomPosition(b.GetBeginAtomIdx()) - conf.GetAtomPosition(b.GetEndAtomIdx())).Length()
    for b in mol.GetBonds()
]
scale = 1 / (sum(lengths) / len(lengths)) if lengths else 1
for i in range(mol.GetNumAtoms()):
    p = conf.GetAtomPosition(i)
    conf.SetAtomPosition(i, (p.x * scale, p.y * scale, 0))

# Wedges go on bonds between heavy atoms, as PubChem draws them; then its
# hydrogens are added beside their atoms, which scripts/lib/structures.mjs
# counts onto each atom (OH, CH2) as it does PubChem's.
Chem.WedgeMolBonds(mol, conf)
mol = Chem.AddHs(mol, addCoords=True)
for b in mol.GetBonds():
    if b.GetBeginAtom().GetAtomicNum() == 1 or b.GetEndAtom().GetAtomicNum() == 1:
        b.SetBondDir(Chem.BondDir.NONE)
print(Chem.MolToMolBlock(mol, forceV3000=False))
# The formula and weight of the molecule as drawn, for formulas.mjs to use
# where there is no PubChem compound to ask about.
print(f"#props {rdMolDescriptors.CalcMolFormula(parsed)} {Descriptors.MolWt(parsed):.2f}")
