import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { drawMolecule, useStructure } from './Molecule';
import PageHeader, { PAGE_COLUMN } from './PageHeader';
import { Formula } from './Formula';
import { useDetail } from '../lib/useIndex';
import { nameOf, type IndexEntry } from '../lib/data';
import Segmented from './Segmented';
import { Cite } from './Cite';
import { isZh, tr } from '../lib/i18n';

/* A substance's structure, on a page of its own reached from its drawing or
   its formula: the molecule in space, to turn with a finger and pinch
   closer, or the flat drawing large. Drawn as the flat drawing is, in one
   ink on the page's paper: bonds as lines, every atom but carbon as its
   letter, the far side fading as a pen drawing gives depth.

   The shape in space is worked out when the data is built
   (scripts/shapes.py, from the same PubChem structure the drawing is made
   from) and kept on this site, one small file per compound, fetched only
   when the page is opened. A compound with no shape (one too large to place
   well) opens on the drawing alone. */

interface Shape {
    /** element, x, y, z (ångström × 100) */
    a: [string, number, number, number][];
    /** from, to, order */
    b: [number, number, number][];
}

const shapes = new Map<number, Promise<Shape | null>>();
function loadShape(cid: number): Promise<Shape | null> {
    let p = shapes.get(cid);
    if (!p) {
        p = fetch(`/data/shapes/${cid}.json`)
            .then(r => (r.ok && (r.headers.get('content-type') ?? '').includes('json') ? r.json() : null))
            .then(j => (j && Array.isArray(j.a) && j.a.length > 1 ? (j as Shape) : null))
            .catch(() => null);
        shapes.set(cid, p);
    }
    return p;
}

/** Whether a compound has a shape in space, for the badge that says so. */
export function useHasShape(cid: number | undefined): boolean {
    const [has, setHas] = useState(false);
    useEffect(() => {
        setHas(false);
        if (!cid) return;
        let live = true;
        loadShape(cid).then(s => live && setHas(!!s));
        return () => {
            live = false;
        };
    }, [cid]);
    return has;
}

/* ── the molecule in space ─────────────────────────────────────────────── */

type Mat = number[]; // 3×3, row-major

const IDENTITY: Mat = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const mul = (a: Mat, b: Mat): Mat => {
    const o = new Array(9).fill(0);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) o[i * 3 + j] += a[i * 3 + k] * b[k * 3 + j];
    return o;
};
const rotX = (t: number): Mat => [1, 0, 0, 0, Math.cos(t), -Math.sin(t), 0, Math.sin(t), Math.cos(t)];
const rotY = (t: number): Mat => [Math.cos(t), 0, Math.sin(t), 0, 1, 0, -Math.sin(t), 0, Math.cos(t)];

/** The molecule's own axes, longest first (Jacobi on its spread), so it
 *  opens seen broadside, as the flat drawing shows it, not end-on. */
function principalAxes(pts: number[][]): Mat {
    const c = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (const p of pts) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) c[i * 3 + j] += p[i] * p[j];
    const a = c.slice();
    let v = IDENTITY.slice();
    for (let sweep = 0; sweep < 24; sweep++) {
        for (const [p, q] of [
            [0, 1],
            [0, 2],
            [1, 2],
        ]) {
            const apq = a[p * 3 + q];
            if (Math.abs(apq) < 1e-9) continue;
            const theta = (a[q * 3 + q] - a[p * 3 + p]) / (2 * apq);
            const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
            const cs = 1 / Math.sqrt(t * t + 1),
                sn = t * cs;
            const r = IDENTITY.slice();
            r[p * 3 + p] = cs;
            r[q * 3 + q] = cs;
            r[p * 3 + q] = sn;
            r[q * 3 + p] = -sn;
            const rt = [r[0], r[3], r[6], r[1], r[4], r[7], r[2], r[5], r[8]];
            const na = mul(rt, mul(a, r));
            for (let i = 0; i < 9; i++) a[i] = na[i];
            v = mul(v, r);
        }
    }
    const order = [0, 1, 2].sort((i, j) => a[j * 3 + j] - a[i * 3 + i]);
    // Rows are the axes: x along the longest, y the next, z towards the eye.
    const rows = order.map(k => [v[k], v[3 + k], v[6 + k]]);
    const [x, y] = rows;
    const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
    return [...x, ...y, ...z];
}

interface Palette {
    bg: string;
    ink: string;
    muted: string;
    font: string;
}
function readPalette(host: HTMLElement): Palette {
    const cs = getComputedStyle(host);
    const v = (n: string) => cs.getPropertyValue(n).trim();
    return { bg: v('--bg') || '#fff', ink: v('--illustration-line') || '#c77', muted: v('--text-muted') || '#888', font: v('--font-sans') || 'system-ui, sans-serif' };
}

function Stage({ shape, hydrogens, label }: { shape: Shape; hydrogens: boolean; label: string }) {
    const host = useRef<HTMLDivElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const state = useRef({
        rot: IDENTITY,
        base: IDENTITY,
        zoom: 1,
        spinX: 0,
        spinY: 0,
        auto: !matchMedia('(prefers-reduced-motion: reduce)').matches,
        dirty: true,
    });
    const pts = useRef<number[][]>([]);
    const radii = useRef([1, 1]);
    const palette = useRef<Palette | null>(null);

    useEffect(() => {
        const raw = shape.a.map(([, x, y, z]) => [x / 100, y / 100, z / 100]);
        const axes = principalAxes(raw);
        pts.current = raw;
        state.current.base = axes;
        // Rotated a little, so it reads as a thing in space from the start.
        state.current.rot = mul(rotX(-0.32), mul(rotY(0.42), axes));
        const reach = (keep: (el: string) => boolean) => Math.max(1.6, ...raw.filter((_, i) => keep(shape.a[i][0])).map(p => Math.hypot(p[0], p[1], p[2]))) + 0.45;
        radii.current = [reach(el => el !== 'H'), reach(() => true)];
        state.current.dirty = true;
    }, [shape]);

    useEffect(() => {
        state.current.dirty = true;
    }, [hydrogens]);

    // The theme can change while it's open.
    useEffect(() => {
        const refresh = () => {
            if (host.current) palette.current = readPalette(host.current);
            state.current.dirty = true;
        };
        refresh();
        const mo = new MutationObserver(refresh);
        mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme', 'style'] });
        return () => mo.disconnect();
    }, []);

    const draw = useCallback(() => {
        const cv = canvas.current,
            pal = palette.current;
        if (!cv || !pal) return;
        const w = cv.clientWidth,
            h = cv.clientHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, 3);
        if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
            cv.width = Math.round(w * dpr);
            cv.height = Math.round(h * dpr);
        }
        const ctx = cv.getContext('2d');
        if (!ctx) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        const { rot, zoom } = state.current;
        // Framed on what's drawn: without its hydrogens, the skeleton fills the page.
        const reach = radii.current[hydrogens ? 1 : 0];
        const scale = ((Math.min(w, h) / 2) * 0.96 * zoom) / reach;
        const cam = reach * 3.2;
        const show = shape.a.map(([el]) => hydrogens || el !== 'H');
        const P = pts.current.map(p => {
            const x = rot[0] * p[0] + rot[1] * p[1] + rot[2] * p[2];
            const y = rot[3] * p[0] + rot[4] * p[1] + rot[5] * p[2];
            const z = rot[6] * p[0] + rot[7] * p[1] + rot[8] * p[2];
            const f = cam / (cam - z);
            return { x: w / 2 + x * scale * f, y: h / 2 - y * scale * f, z, f };
        });
        const R = reach;
        /** Near is full ink, far fades into the paper, as a pen drawing gives depth. */
        const ink = (z: number) => 0.42 + 0.58 * Math.min(1, Math.max(0, (z + R) / (2 * R)));
        const font = Math.max(11, 0.5 * scale);
        /** An atom written as its letter, as the flat drawing writes it: every
         *  one but carbon. */
        const lettered = (i: number) => shape.a[i][0] !== 'C';
        const gapFor = (i: number) => (lettered(i) ? font * (shape.a[i][0].length > 1 ? 0.62 : 0.5) * P[i].f : 0);

        type Item = { z: number; paint: () => void };
        const items: Item[] = [];
        const pen = Math.max(1.5, 0.055 * scale);

        shape.b.forEach(([i, j, order]) => {
            if (!show[i] || !show[j]) return;
            const a = P[i],
                b = P[j];
            const dx = b.x - a.x,
                dy = b.y - a.y;
            const len = Math.hypot(dx, dy) || 1;
            const ux = dx / len,
                uy = dy / len;
            // Stops short of a letter, as in the flat drawing.
            const ga = Math.min(gapFor(i), len * 0.4),
                gb = Math.min(gapFor(j), len * 0.4);
            const x1 = a.x + ux * ga,
                y1 = a.y + uy * ga,
                x2 = b.x - ux * gb,
                y2 = b.y - uy * gb;
            const n = Math.round(order) || 1;
            const gap = Math.max(3, 0.13 * scale) * ((a.f + b.f) / 2);
            const offsets = n === 1 ? [0] : n === 2 ? [-gap / 2, gap / 2] : [-gap, 0, gap];
            const z = (a.z + b.z) / 2;
            const f = (a.f + b.f) / 2;
            items.push({
                z,
                paint: () => {
                    ctx.lineCap = 'round';
                    // A ribbon of paper under each bond, so a nearer bond
                    // passes over a farther one instead of tangling with it.
                    for (const pass of [0, 1]) {
                        for (const o of offsets) {
                            ctx.beginPath();
                            ctx.moveTo(x1 - uy * o, y1 + ux * o);
                            ctx.lineTo(x2 - uy * o, y2 + ux * o);
                            if (pass === 0) {
                                ctx.globalAlpha = 1;
                                ctx.strokeStyle = pal.bg;
                                ctx.lineWidth = pen * f + 5;
                            } else {
                                ctx.globalAlpha = ink(z);
                                ctx.strokeStyle = pal.ink;
                                ctx.lineWidth = pen * f;
                            }
                            ctx.stroke();
                        }
                    }
                    ctx.globalAlpha = 1;
                },
            });
        });

        P.forEach((p, i) => {
            if (!show[i]) return;
            const el = shape.a[i][0];
            if (el === 'C') {
                // A joint: a dot so faint it only rounds the corner.
                return;
            }
            items.push({
                z: p.z + 0.01,
                paint: () => {
                    const size = font * p.f * (el === 'H' ? 0.8 : 1);
                    ctx.globalAlpha = ink(p.z);
                    ctx.fillStyle = el === 'H' ? pal.muted : pal.ink;
                    ctx.font = `${el === 'H' ? 400 : 500} ${size}px ${pal.font}`;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(el, p.x, p.y + size * 0.04);
                    ctx.globalAlpha = 1;
                },
            });
        });

        items.sort((x, y) => x.z - y.z);
        for (const it of items) it.paint();
    }, [shape, hydrogens]);

    // One loop while it's open: turning by itself until touched, then
    // coasting to a stop after a flick.
    useEffect(() => {
        let raf = 0;
        let last = performance.now();
        const tick = (t: number) => {
            const dt = Math.min(64, t - last) / 16.67;
            last = t;
            const s = state.current;
            if (s.auto) {
                s.rot = mul(rotY(0.0045 * dt), s.rot);
                s.dirty = true;
            } else if (Math.abs(s.spinX) + Math.abs(s.spinY) > 0.0002) {
                s.rot = mul(rotX(s.spinX * dt), mul(rotY(s.spinY * dt), s.rot));
                const k = Math.pow(0.94, dt);
                s.spinX *= k;
                s.spinY *= k;
                s.dirty = true;
            }
            if (s.dirty) {
                s.dirty = false;
                draw();
            }
            raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        const ro = new ResizeObserver(() => (state.current.dirty = true));
        if (canvas.current) ro.observe(canvas.current);
        return () => {
            cancelAnimationFrame(raf);
            ro.disconnect();
        };
    }, [draw]);

    // Turning, pinching, and the wheel.
    useEffect(() => {
        const el = canvas.current;
        if (!el) return;
        const pointers = new Map<number, { x: number; y: number }>();
        let pinch = 0;
        let lastTap = 0;
        const s = state.current;
        const speed = () => 3.2 / Math.max(160, Math.min(el.clientWidth, el.clientHeight));
        const down = (e: PointerEvent) => {
            el.setPointerCapture(e.pointerId);
            pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
            s.auto = false;
            s.spinX = s.spinY = 0;
            if (pointers.size === 2) {
                const [p, q] = [...pointers.values()];
                pinch = Math.hypot(p.x - q.x, p.y - q.y);
            }
            if (pointers.size === 1) {
                const now = performance.now();
                // Twice quickly: back to how it opened.
                if (now - lastTap < 300) {
                    s.rot = mul(rotX(-0.32), mul(rotY(0.42), s.base));
                    s.zoom = 1;
                    s.dirty = true;
                }
                lastTap = now;
            }
        };
        const move = (e: PointerEvent) => {
            const prev = pointers.get(e.pointerId);
            if (!prev) return;
            const cur = { x: e.clientX, y: e.clientY };
            pointers.set(e.pointerId, cur);
            if (pointers.size === 1) {
                const k = speed();
                const ay = (cur.x - prev.x) * k,
                    ax = (cur.y - prev.y) * k;
                s.rot = mul(rotX(ax), mul(rotY(ay), s.rot));
                s.spinX = ax * 0.9;
                s.spinY = ay * 0.9;
                s.dirty = true;
            } else if (pointers.size === 2) {
                const [p, q] = [...pointers.values()];
                const d = Math.hypot(p.x - q.x, p.y - q.y);
                if (pinch > 0) s.zoom = Math.min(3.2, Math.max(0.55, s.zoom * (d / pinch)));
                pinch = d;
                s.spinX = s.spinY = 0;
                s.dirty = true;
            }
        };
        const up = (e: PointerEvent) => {
            pointers.delete(e.pointerId);
            if (pointers.size < 2) pinch = 0;
            if (pointers.size) s.spinX = s.spinY = 0;
        };
        const wheel = (e: WheelEvent) => {
            e.preventDefault();
            s.zoom = Math.min(3.2, Math.max(0.55, s.zoom * Math.exp(-e.deltaY * 0.0015)));
            s.dirty = true;
        };
        el.addEventListener('pointerdown', down);
        el.addEventListener('pointermove', move);
        el.addEventListener('pointerup', up);
        el.addEventListener('pointercancel', up);
        el.addEventListener('wheel', wheel, { passive: false });
        return () => {
            el.removeEventListener('pointerdown', down);
            el.removeEventListener('pointermove', move);
            el.removeEventListener('pointerup', up);
            el.removeEventListener('pointercancel', up);
            el.removeEventListener('wheel', wheel);
        };
    }, []);

    return (
        <div ref={host} className="absolute inset-0">
            <canvas ref={canvas} className="structure-canvas" role="img" aria-label={label} />
        </div>
    );
}

/* ── the page ──────────────────────────────────────────────────────────── */

type View = '3d' | '2d';

/** A substance's structure on a page of its own (/s/<id>/structure), reached
 *  from its drawing or its formula, with the way back in its title. */
export function StructurePage({ id, index }: { id: string; index: IndexEntry[] | null }) {
    const { detail, failed } = useDetail(id);
    const structure = useStructure(id);
    const [shape, setShape] = useState<Shape | null | undefined>(undefined);
    const [markup, setMarkup] = useState<string | null | undefined>(undefined);
    const [view, setView] = useState<View>('3d');
    const [hydrogens, setHydrogens] = useState(false);

    useEffect(() => {
        if (!structure) return;
        let live = true;
        loadShape(structure.cid).then(s => {
            if (!live) return;
            setShape(s);
            if (!s) setView('2d');
        });
        drawMolecule(id).then(m => live && setMarkup(m));
        return () => {
            live = false;
        };
    }, [id, structure]);

    const name = detail ? nameOf(detail) : '';
    useEffect(() => {
        if (name) document.title = `${name} · ${tr('Structure')}`;
    }, [name]);

    /** The compound drawn, in the reader's language where the catalogue has it. */
    const drawnName = useMemo(() => {
        if (!structure) return '';
        const shown = isZh() ? index?.find(e => e.name.toLowerCase() === structure.name.toLowerCase()) : undefined;
        return shown ? nameOf(shown) : structure.name;
    }, [structure, index]);

    const self = structure?.role === 'self';
    const note = !structure || self
        ? ''
        : structure.role === 'active'
          ? tr('Shown: its main active compound, {0}. ', { 0: drawnName })
          : structure.role === 'core'
            ? tr('Shown: the family’s parent structure, {0}. ', { 0: drawnName })
            : structure.role === 'example'
              ? tr('Shown: the family’s best-known member, {0}. ', { 0: drawnName })
              : structure.role === 'unit'
                ? tr('Shown: the unit its chains are built from, {0}. ', { 0: drawnName })
                : '';
    const hasH = !!shape?.a.some(a => a[0] === 'H');
    const options = shape
        ? [
              { id: '3d' as const, label: tr('3D') },
              { id: '2d' as const, label: tr('Flat', undefined, 'structure') },
          ]
        : [];

    return (
        <div className="pb-24">
            <PageHeader title={name || tr('Structure')} backTo subtitle={tr('Structure')} />
            <div className={PAGE_COLUMN}>
                {failed && <p className="mt-4 text-sm text-[var(--text-muted)]">{tr('Check your connection and reload the page.')}</p>}
                {detail && (
                    <p className="text-sm text-[var(--text)]">
                        {self && detail.formula ? (
                            <>
                                <Formula of={detail.formula} />
                                {detail.molarMass != null && <span className="text-xs text-[var(--text-muted)]">{tr(', {0} g/mol', { 0: detail.molarMass })}</span>}
                            </>
                        ) : (
                            <span className="text-xs text-[var(--text-muted)]">{note.trim()}</span>
                        )}
                    </p>
                )}

                {options.length > 0 && (
                    <div className="mt-4 flex items-center justify-between gap-3">
                        <Segmented options={options} value={view} onChange={setView} aria-label={tr('View')} />
                        {view === '3d' && hasH && (
                            <button
                                type="button"
                                aria-pressed={hydrogens}
                                onClick={() => setHydrogens(h => !h)}
                                className={`chip tap-target whitespace-nowrap ${hydrogens ? 'chip-on' : 'chip-static'}`}
                            >
                                {tr('Hydrogens')}
                            </button>
                        )}
                    </div>
                )}

                <div className="structure-stage mt-2">
                    {view === '3d' && shape ? (
                        <Stage shape={shape} hydrogens={hydrogens} label={tr('{0}, in 3D', { 0: drawnName || name })} />
                    ) : markup ? (
                        <span key="flat" className="structure-flat molecule-ink" role="img" aria-label={drawnName || name} dangerouslySetInnerHTML={{ __html: markup }} />
                    ) : structure === null || markup === null ? null : (
                        <span className="structure-wait" aria-hidden="true" />
                    )}
                </div>
                {view === '3d' && shape && <p className="structure-hint">{tr('Drag to turn, pinch to zoom')}</p>}

                {structure && (
                    <div className="mt-6 border-t-(length:--hairline) border-[var(--border)] pt-4">
                        <Cite
                            items={[
                                { what: tr('Structure'), name: 'PubChem', page: `CID ${structure.cid}`, url: `https://pubchem.ncbi.nlm.nih.gov/compound/${structure.cid}` },
                                ...(shape ? [{ what: tr('3D shape'), name: tr('worked out with RDKit'), url: 'https://www.rdkit.org/' }] : []),
                            ]}
                        />
                        {shape && (
                            <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
                                {tr('One likely shape of the molecule, worked out from its structure. In the body it bends and turns between many.')}
                            </p>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
