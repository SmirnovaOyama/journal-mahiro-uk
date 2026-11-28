// Whether a substance's file was written by hand (scripts/sync-substances.mjs:
// metformin, oxygen, the heart medicines of scripts/lib/heart-medicines.mjs):
// it says how it works, what it's for or its side effects in its own words,
// with no Wikipedia page behind them. The scripts that rewrite those
// sections, or the links beside them, from Wikipedia leave such a one be.
export const writtenByHand = (d) => [d.pharmacology, d.uses, d.sideEffects].some((s) => s?.text && !s.page);
