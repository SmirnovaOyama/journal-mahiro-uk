import { roaName } from '../lib/i18n';

/** A route's name, in the reader's language, with its can's colour before
 *  it where the route is one of a drink's cans (lib/data.ts `swatch`): the
 *  green original, the white Ultra. A ring keeps a pale colour visible on
 *  a pale chip. */
export function RouteName({ roa, swatch }: { roa: string; swatch?: string }) {
    if (!swatch) return <>{roaName(roa)}</>;
    return (
        <span className="inline-flex items-center gap-1.5">
            <span
                aria-hidden
                className="inline-block h-3 w-3 shrink-0 rounded-full"
                style={{ background: swatch, boxShadow: 'inset 0 0 0 1px color-mix(in srgb, var(--text) 22%, transparent)' }}
            />
            {roaName(roa)}
        </span>
    );
}
