// A CAS Registry Number: two to seven digits, two digits, one check digit
// ("58-08-2"). The check digit is the sum of the other digits, each times
// its place counted from the right (1, 2, 3…), modulo 10.

export function isCas(s) {
    const m = /^(\d{2,7})-(\d{2})-(\d)$/.exec(s ?? '');
    if (!m) return false;
    const digits = (m[1] + m[2]).split('').reverse();
    const sum = digits.reduce((t, d, i) => t + Number(d) * (i + 1), 0);
    return sum % 10 === Number(m[3]);
}

/** The number both sources give, or null. Wikidata's values for the item
 *  with this PubChem compound come first; one is taken only when PubChem's
 *  registry numbers for the same compound list it too, and only when that
 *  leaves exactly one. */
export function agreed(wikidata, pubchem) {
    const pc = new Set((pubchem ?? []).filter(isCas));
    const both = [...new Set((wikidata ?? []).filter(isCas))].filter(c => pc.has(c));
    return both.length === 1 ? both[0] : null;
}
