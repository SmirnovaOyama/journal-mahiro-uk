# Checking the flags

A harm-reduction drug reference (journal.mahiro.uk) files each substance
under a `kind` and a `family`, and gives it a Chinese name. An earlier AI
pass flagged entries where these look wrong, or where the source text is
broken. You check each flag and say what to do. Your answer is applied to
the site, and the kind decides warnings: an "Opioid" or "Depressant" is
warned as Dangerous with alcohol and other depressants, a "Stimulant" with
MAOIs. So be right rather than quick, and when you are not sure, keep what
is there.

Input `in-K.json`: a list of entries with `id`, `name`, `source`, `kind`,
`family`, `groups`, `zh` (正體中文 name), `zhHans` (简体), `flag` (what
the earlier pass said), and the start of its `summary` and `pharmacology`
as the sources have them.

## For each entry, decide

- `kind`: one of exactly these, the one a reader would look for it under
  by what it does in people:
  Psychedelic, Dissociative, Stimulant, Empathogen, Depressant, Opioid,
  Endocrine, Cannabinoid, Nootropic, Deliriant, Antidepressant,
  Antipsychotic, Cardiovascular, Other.
  "Other" for anything that is not one of these (an antibiotic, a
  pesticide, a solvent, a vitamin, a local anaesthetic, an antiemetic, a
  research tool with no effect of that kind). A drug studied for
  depression but never used for it, or used for something else, is not an
  Antidepressant. An opioid antagonist or a peptide with no opioid effect
  in people is not an Opioid. A benzodiazepine-site agonist, Z-drug,
  barbiturate or GABAergic sedative is a Depressant; an inverse agonist or
  antagonist at that site is not.
- `family`: its chemical family, only from families.json (the ones the site
  has Chinese for), or "" for none. Don't invent one.
- `groups`: the families the mix checker reads, only from: opioids,
  benzodiazepines, barbiturates, ssris, maois, amphetamines, nbomes. List
  the ones that truly hold (an SNRI is not in ssris; a nonbenzodiazepine is
  not in benzodiazepines; a 5-HT2A antagonist is not in nbomes). Leave out
  `groups` to keep what is there.
- `zh` / `zhHans`: only if the Chinese name is wrong (it names another
  substance, or is in the wrong script or case). Give the correct name in
  each, as Taiwan and the mainland write it. Leave out otherwise.
- `text`: true if the flag is about broken or mismatched source text
  (fragments, a placeholder, text about another compound). Nothing is
  rewritten from it; it only marks the entry.
- `notDrug`: true only for an entry that is not a substance at all (a
  disambiguation page, a whole class or a joke page).

## Output

Write `out-K.json` in the same folder: one object keyed by id, each value
holding only the fields that change, plus `why` (a short English reason),
or `{"keep": true, "why": "..."}` when the flag is wrong or too unsure to
act on. Every input id must be a key. Check with python3 that it parses,
every id is there, every `kind` is from the list, every `family` is "" or
in families.json, and every group is from the list.
