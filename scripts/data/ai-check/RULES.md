# Checking every substance with AI

A harm-reduction reference (journal.mahiro.uk) shows each substance in
English, 正體中文 and 简体中文. Its passages on how a drug works, what it is
used for and its side effects come from Wikipedia and PsychonautWiki in
English, and most have no Chinese; many have no side effects at all; and
the mix checker knows too little of what most drugs do. You do one batch.

Input: `in/NN.json`, a list of substances. Each has `id`, `name`, maybe
`zh` (its name in 正體中文), `kind`, `family`, `class`, and:

- `translate`: English passages to put into 正體中文 (keys `summary`,
  `pharmacology`, `uses`, `recreational`, `sideEffects`).
- `write`: sections the sources have nothing for (`pharmacology`, `uses`,
  `sideEffects`), with `about` (what the sources say it is) to go on.

Every substance, whether or not it has either, gets `traits` (below).

## Output

Write JSON files `out/NN-1.json`, `out/NN-2.json`, … (NN is your batch),
about 15 substances each, so no one file is huge. Each file is one object
keyed by id:

```json
{
  "zolpidem": {
    "tr": { "summary": "…", "pharmacology": "…" },
    "write": { "sideEffects": { "en": "…", "zh": "…" }, "uses": null },
    "traits": ["sedating", "breathing"],
    "flag": "optional: a short English note if the input looks wrong (e.g. kind 'Psychedelic' for a sleeping pill)"
  }
}
```

- `tr` has exactly the keys of its `translate`; leave out `tr` if none.
- `write` has exactly the keys of its `write`; a key is `null` where you
  don't know. Leave out `write` if none.
- `traits` always, possibly `[]`. `flag` only when something is wrong.

When done, check with
`python3 -c "import json,glob;…"` that every id of `in/NN.json` is in your
out files, every `translate` key has its `tr`, and every file parses.

## Translating

- 正體中文 as written in Taiwan (藥物, 受體, 鴉片類藥物, 苯二氮平類, 血清素,
  巴金森氏症, 思覺失調症). Plain, accurate, the register of a good drug
  leaflet; not literary.
- Faithful and whole: every sentence and fact, nothing added, nothing
  dropped, no softening of what it says. Numbers, units, doses and years as
  they are (Arabic numerals).
- The substance itself by its `zh` name where given; another drug by its
  usual Taiwanese name, or the English name where it has none in common use.
  Receptors, genes and codes as written (GABAA as GABA-A), e.g.
  「5-HT2A 受體」, 「CYP3A4」.
- A half-width space between Chinese and Latin letters or digits
  (「與 GBL 併用」, 「約 30 分鐘」), none next to full-width punctuation.
  Full-width punctuation: ，。；：「」（）.
- Leftover wiki debris (“[citation needed]”, “(INN)”, stray brackets)
  can go.

## Writing what's missing

Only where you know it well. 1–3 sentences in English (`en`) and the same
in 正體中文 (`zh`). Rules, as for the AI words already on the site:

- No doses, amounts, timings or half-lives. Nothing on what is or isn't
  safe to mix.
- A research chemical or little-studied compound: say plainly that little
  is known in people; its `sideEffects` may be its class's, said as such
  (“Little is known about it in people. Opioids like it can cause…”).
- `uses`: medical uses, or that it has none / is a research chemical /
  was never marketed. `pharmacology`: what it acts on and how.
- `null` rather than a guess about a specific compound.

## Traits

What it does in the body that matters when it meets another drug. The
checker turns pairs of these into warnings (two `breathing` → Dangerous;
`maoi` + `serotonin` → Dangerous; …), so a trait missed can hide a danger
and a trait added wrongly raises a false alarm. Give every trait that holds
at ordinary doses, from what is well established for this compound or, for
a little-studied one, for its close class. Use only these words:

| trait | means |
|---|---|
| sedating | makes you drowsy and slows you down |
| breathing | can slow breathing in itself at a high enough dose (opioids, benzodiazepines, barbiturates, GHB, alcohol, Z-drugs, gabapentinoids) |
| serotonin | raises serotonin (SSRIs, SNRIs, tricyclics, tramadol, MDMA, DXM) |
| maoi | blocks monoamine oxidase |
| stimulant | pushes heart rate, blood pressure and body temperature up |
| anticholinergic | blocks acetylcholine: dry mouth, heat, confusion |
| dopamine | raises dopamine or acts like it |
| antidopamine | blocks dopamine |
| dizzy | can make you dizzy, unsteady or muddled without being a sedative |
| qt | stretches the heart's QT interval |
| seizure | makes a seizure more likely |
| lowbp | lowers blood pressure |
| nitrate | a nitrate, widens blood vessels at once (poppers, nitroglycerin) |
| pde5 | sildenafil and the like |
| bleeding | makes bleeding more likely |
| nsaid | an NSAID (keeps lithium in the body) |
| lithium | lithium itself |
| antabuse | makes alcohol poisonous (disulfiram) |
| ethanol | alcohol itself |
| liver | hard on the liver |
| lactic | metformin-like: lactic acidosis |
| acidosis | makes the blood more acidic itself (topiramate, zonisamide) |
| overheat | can overheat and dry the body out (MDMA, amphetamines, cathinones) |
| adrenergic | releases noradrenaline or keeps it acting (cocaine, amphetamines, cathinones, MDMA) |
| cocaine | cocaine itself |
| bpmed | a medicine for blood pressure or the heart taken every day |
| betablocker | a beta blocker |
| ratecalcium | verapamil, diltiazem |
| slowheart | slows the heart |
| raas | an ACE inhibitor or a sartan |
| keepk | makes the body keep potassium |
| diuretic | a diuretic |
| alpha1 | an alpha-1 blocker |
| digoxin | digoxin |
| cyp3a4 | strongly changes how other drugs are cleared (CYP3A4 inhibitor/inducer), or is itself changed a lot by that |
| psychedelic | a classic or other psychedelic |
| dissociative | a dissociative (NMDA antagonist) |
| cannabinoid | acts on cannabinoid receptors |

Examples: zolpidem `sedating breathing dizzy`; heroin `sedating breathing`;
MDMA `stimulant serotonin overheat adrenergic`; LSD `psychedelic`;
ketamine `dissociative dizzy`; diphenhydramine `sedating anticholinergic`;
pregabalin `sedating breathing dizzy`; a cream with no body-wide effect `[]`.
