import { nameOf, type IndexEntry } from '../lib/data';
import type { Verdict } from '../lib/mix';
import { Molecule } from './Molecule';

/** A verdict's colour and line, shared by everything that shows a mix. */
export const mixTone = (v: Verdict, unchecked?: boolean) =>
    unchecked || v === 'Unknown' ? 'unknown' : v === 'Dangerous' ? 'dangerous' : v === 'Unsafe' ? 'unsafe' : v === 'Caution' ? 'caution' : v === 'Synergy' ? 'synergy' : 'low';

interface Edge { a: IndexEntry; b: IndexEntry; verdict: Verdict; unchecked?: boolean }

/* The substances as their drawings, each pair joined by a bond in its
   verdict's colour: two side by side, more around a ring. */
export function MixBond({ nodes, edges, label }: { nodes: IndexEntry[]; edges: Edge[]; label?: string }) {
    const n = nodes.length;
    const at = (i: number): [number, number] => {
        if (n === 2) return [i ? 84 : 16, 50];
        const t = (i / n) * Math.PI * 2 - Math.PI / 2;
        return [50 + 36 * Math.cos(t), 50 + 34 * Math.sin(t) + (n === 3 ? 8 : 0)];
    };
    const pos = new Map(nodes.map((e, i) => [e.id, at(i)]));
    const cut = n === 2 ? 0.2 : n === 3 ? 0.24 : 0.27;
    return (
        <div className={`mixbond ${n === 2 ? 'mixbond-two' : ''}`} style={n > 2 ? { height: n > 4 ? 300 : 250 } : undefined}>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                {[...edges].reverse().map(e => {
                    const p = pos.get(e.a.id);
                    const q = pos.get(e.b.id);
                    if (!p || !q) return null;
                    const x1 = p[0] + (q[0] - p[0]) * cut;
                    const y1 = p[1] + (q[1] - p[1]) * cut;
                    const x2 = q[0] + (p[0] - q[0]) * cut;
                    const y2 = q[1] + (p[1] - q[1]) * cut;
                    return <line key={e.a.id + e.b.id} x1={x1} y1={y1} x2={x2} y2={y2} className={`mixbond-line mix-${mixTone(e.verdict, e.unchecked)}`} />;
                })}
            </svg>
            {n === 2 && label && <span className={`mixbond-label mix-${mixTone(edges[0].verdict, edges[0].unchecked)}`}>{label}</span>}
            {nodes.map(e => {
                const [x, y] = pos.get(e.id)!;
                return (
                    <span key={e.id} className="mixbond-node" style={{ left: `${x}%`, top: `${y}%` }}>
                        <Molecule id={e.id} form={e.form} size="sm" />
                        <span className="mixbond-name">{nameOf(e)}</span>
                    </span>
                );
            })}
        </div>
    );
}
