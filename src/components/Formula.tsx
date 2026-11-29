/** A chemical formula as it's written: C8H10N4O2 with its figures set low,
 *  and a charge, if it has one, set high. */
export function Formula({ of }: { of: string }) {
    const parts = of.match(/[A-Z][a-z]?|\d+|[+-]\d*|./g) ?? [];
    return (
        <span className="whitespace-nowrap">
            {parts.map((p, i) =>
                /^\d+$/.test(p) || (p === 'n' && parts[i - 1] === ')') ? <sub key={i}>{p}</sub> : /^[+-]/.test(p) ? <sup key={i}>{p}</sup> : p,
            )}
        </span>
    );
}

