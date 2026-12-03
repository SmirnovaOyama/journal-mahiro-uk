import type { MixRow } from '../lib/mix';
import { tr } from '../lib/i18n';
import { Link } from './Link';
import { Molecule } from './Molecule';
import { mixTone } from './MixBond';

export interface MixGroup {
    title: string;
    says: string;
    items: MixRow[];
}

/* What a substance mixes with, on its page: a block of tiles per verdict,
   most serious first, each tile the other substance's drawing and name on
   a wash of the verdict's colour. Three to a row, all one size, so nothing
   wraps raggedly; a tile opens the mix checker on that pair. */
export function MixGroups({ groups, self, name }: { groups: MixGroup[]; self: string; name: (r: MixRow) => string }) {
    return (
        <div className="grid gap-5 mt-3">
            {groups.map(g => (
                <div key={g.title} className={`mix-${mixTone(g.items[0].verdict)}`}>
                    <h3 className="mixt-head">
                        <span className="mixt-key" />
                        {tr(g.title)}
                        <span className="mixt-count">{g.items.length}</span>
                    </h3>
                    <p className="mixt-says">{tr(g.says)}</p>
                    <ul className="mixt-grid">
                        {g.items.map(r => {
                            const body = (
                                <>
                                    {r.entry && (
                                        <span className="mixt-art">
                                            <Molecule id={r.entry.id} form={r.entry.form} size="sm" />
                                        </span>
                                    )}
                                    <span className="mixt-name">{name(r)}</span>
                                    {r.source === 'AI' && <span className="mixt-ai">AI</span>}
                                </>
                            );
                            return (
                                <li key={r.entry?.id ?? r.name} className={`mix-${mixTone(r.verdict)}`}>
                                    {r.entry ? (
                                        <Link to={{ page: 'mix', ids: [self, r.entry.id] }} className="mixt-tile">
                                            {body}
                                        </Link>
                                    ) : (
                                        <span className="mixt-tile">{body}</span>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </div>
            ))}
        </div>
    );
}
