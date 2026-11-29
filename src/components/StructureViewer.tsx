import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { drawMolecule, type StructureInfo } from './Molecule';
import Segmented from './Segmented';
import { Cite } from './Cite';
import { Close, Retry } from './icons';
import { tr } from '../lib/i18n';

/* A substance's structure, opened from its drawing or its formula: the flat
   drawing large, and the molecule in space, to turn with a finger and pinch
   closer. A sheet from the bottom on a phone, a card in the middle on a wide
   screen, in the page's own surfaces and ink.

   The shape in space is worked out when the data is built
   (scripts/shapes.py, from the same PubChem structure the drawing is made
   from) and kept on this site, one small file per compound, fetched only
   when the sheet is opened. A compound with no shape (one too large to place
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

/** How big each kind of atom is drawn, as a share of a carbon. */
const SIZE: Record<string, number> = { H: 0.62, C: 1, N: 0.97, O: 0.95, F: 0.9, Cl: 1.15, Br: 1.25, I: 1.4, S: 1.2, P: 1.2 };

/** The element tokens the stage sets (app.css, .structure-stage). */
const INKED = ['C', 'H', 'N', 'O', 'S', 'P', 'F', 'Cl', 'Br', 'I'];
const tokenOf = (el: string) => (INKED.includes(el) ? `--el-${el.toLowerCase()}` : '--el-other');

interface Palette {
    bg: string;
    rim: string;
    el: Record<string, string>;
}
function readPalette(host: HTMLElement): Palette {
    const cs = getComputedStyle(host);
    const v = (n: string) => cs.getPropertyValue(n).trim();
    const el: Record<string, string> = {};
    for (const e of [...INKED, 'other']) el[e] = v(tokenOf(e === 'other' ? 'X' : e));
    return { bg: v('--stage-bg') || '#fff', rim: v('--stage-rim') || 'rgba(0,0,0,.25)', el };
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
    const radius = useRef(1);
    const palette = useRef<Palette | null>(null);

    useEffect(() => {
        const raw = shape.a.map(([, x, y, z]) => [x / 100, y / 100, z / 100]);
        const axes = principalAxes(raw);
        pts.current = raw;
        state.current.base = axes;
        // Rotated a little, so it reads as a thing in space from the start.
        state.current.rot = mul(rotX(-0.32), mul(rotY(0.42), axes));
        radius.current = Math.max(1.6, ...raw.map(p => Math.hypot(p[0], p[1], p[2]))) + 0.55;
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
        const scale = ((Math.min(w, h) / 2) * 0.92 * zoom) / radius.current;
        const cam = radius.current * 3.2;
        const show = shape.a.map(([el]) => hydrogens || el !== 'H');
        const P = pts.current.map(p => {
            const x = rot[0] * p[0] + rot[1] * p[1] + rot[2] * p[2];
            const y = rot[3] * p[0] + rot[4] * p[1] + rot[5] * p[2];
            const z = rot[6] * p[0] + rot[7] * p[1] + rot[8] * p[2];
            const f = cam / (cam - z);
            return { x: w / 2 + x * scale * f, y: h / 2 - y * scale * f, z, f };
        });
        const R = radius.current;
        /** Far is faded into the stage, near is drawn full. */
        const fog = (z: number) => Math.min(0.45, Math.max(0, (R - z) / (2 * R)) * 0.55);
        const atomR = (i: number) => 0.34 * (SIZE[shape.a[i][0]] ?? 1.1) * scale * P[i].f;
        const colour = (i: number) => {
            const el = shape.a[i][0];
            return pal.el[INKED.includes(el) ? el : 'other'] || pal.el.C;
        };

        type Item = { z: number; paint: () => void };
        const items: Item[] = [];
        const stick = Math.max(1.8, 0.085 * scale);

        shape.b.forEach(([i, j, order]) => {
            if (!show[i] || !show[j]) return;
            const a = P[i],
                b = P[j];
            const dx = b.x - a.x,
                dy = b.y - a.y;
            const len = Math.hypot(dx, dy) || 1;
            const nx = -dy / len,
                ny = dx / len;
            const n = Math.round(order) || 1;
            const gap = stick * 1.25;
            const offsets = n === 1 ? [0] : n === 2 ? [-gap / 2, gap / 2] : [-gap, 0, gap];
            const width = n === 1 ? stick : stick * (n === 2 ? 0.62 : 0.5);
            // Each half in its own atom's colour, faded by its own depth.
            for (const [from, to, k] of [
                [a, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, i],
                [b, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, j],
            ] as const) {
                const z = (P[i].z + P[j].z) / 2 + (k === i ? (a.z - b.z) / 4 : (b.z - a.z) / 4);
                items.push({
                    z: z - 0.001,
                    paint: () => {
                        ctx.lineCap = 'round';
                        for (const o of offsets) {
                            ctx.beginPath();
                            ctx.moveTo(from.x + nx * o, from.y + ny * o);
                            ctx.lineTo(to.x + nx * o, to.y + ny * o);
                            ctx.lineWidth = width * P[k].f;
                            ctx.strokeStyle = colour(k);
                            ctx.globalAlpha = 1;
                            ctx.stroke();
                            ctx.strokeStyle = pal.bg;
                            ctx.globalAlpha = fog(z);
                            ctx.stroke();
                        }
                        ctx.globalAlpha = 1;
                    },
                });
            }
        });

        P.forEach((p, i) => {
            if (!show[i]) return;
            items.push({
                z: p.z,
                paint: () => {
                    const r = atomR(i);
                    ctx.globalAlpha = 1;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
                    ctx.fillStyle = colour(i);
                    ctx.fill();
                    // Lit from the upper left: a soft glint, a shaded edge.
                    const g = ctx.createRadialGradient(p.x - r * 0.38, p.y - r * 0.42, r * 0.05, p.x, p.y, r);
                    g.addColorStop(0, 'rgba(255,255,255,0.62)');
                    g.addColorStop(0.35, 'rgba(255,255,255,0.12)');
                    g.addColorStop(0.75, 'rgba(0,0,0,0)');
                    g.addColorStop(1, 'rgba(0,0,0,0.28)');
                    ctx.fillStyle = g;
                    ctx.fill();
                    ctx.lineWidth = 0.75;
                    ctx.strokeStyle = pal.rim;
                    ctx.stroke();
                    const f = fog(p.z);
                    if (f > 0) {
                        ctx.globalAlpha = f;
                        ctx.fillStyle = pal.bg;
                        ctx.fill();
                        ctx.globalAlpha = 1;
                    }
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
        <div ref={host} className="structure-stage-3d">
            <canvas ref={canvas} className="structure-canvas" role="img" aria-label={label} />
        </div>
    );
}

/* ── the sheet ─────────────────────────────────────────────────────────── */

const ELEMENT_NAMES: Record<string, string> = {
    C: 'Carbon',
    H: 'Hydrogen',
    N: 'Nitrogen',
    O: 'Oxygen',
    S: 'Sulfur',
    P: 'Phosphorus',
    F: 'Fluorine',
    Cl: 'Chlorine',
    Br: 'Bromine',
    I: 'Iodine',
};

export interface StructureViewerProps {
    open: boolean;
    onClose: () => void;
    /** the substance's id, for its drawing */
    id: string;
    structure: StructureInfo;
    /** what the page calls the compound drawn */
    title: string;
    /** a line under the title: what the drawing is of, where it isn't the substance itself */
    note?: string;
    /** the formula, already set (subscripts), and its molar mass */
    formula?: React.ReactNode;
    molarMass?: number | null;
}

type View = '3d' | '2d';

export function StructureViewer({ open, onClose, id, structure, title, note, formula, molarMass }: StructureViewerProps) {
    const [shape, setShape] = useState<Shape | null | undefined>(undefined);
    const [markup, setMarkup] = useState<string | null | undefined>(undefined);
    const [view, setView] = useState<View>('3d');
    const [hydrogens, setHydrogens] = useState(true);
    const [shown, setShown] = useState(open);
    const [leaving, setLeaving] = useState(false);
    const closeRef = useRef<HTMLButtonElement>(null);
    const opener = useRef<Element | null>(null);

    // Stays mounted through its closing slide.
    useLayoutEffect(() => {
        if (open) {
            setShown(true);
            setLeaving(false);
        } else if (shown) {
            setLeaving(true);
            const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
            const t = setTimeout(() => setShown(false), reduce ? 0 : 240);
            return () => clearTimeout(t);
        }
    }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        if (!open) return;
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
    }, [open, id, structure.cid]);

    // Escape closes; the page behind stays where it was.
    useEffect(() => {
        if (!open) return;
        opener.current = document.activeElement;
        const key = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', key);
        const html = document.documentElement;
        const before = html.style.overflow;
        html.style.overflow = 'hidden';
        requestAnimationFrame(() => closeRef.current?.focus({ preventScroll: true }));
        return () => {
            document.removeEventListener('keydown', key);
            html.style.overflow = before;
            (opener.current as HTMLElement | null)?.focus?.({ preventScroll: true });
        };
    }, [open, onClose]);

    if (!shown) return null;

    const elements = shape ? [...new Set(shape.a.map(a => a[0]))].sort((a, b) => (a === 'C' ? -1 : b === 'C' ? 1 : a === 'H' ? -1 : b === 'H' ? 1 : a.localeCompare(b))) : [];
    const hasH = elements.includes('H');
    const options = shape ? [
        { id: '3d' as const, label: tr('3D') },
        { id: '2d' as const, label: tr('Flat', undefined, 'structure') },
    ] : [];

    return createPortal(
        <div className={`structure-sheet-root ${leaving ? 'is-leaving' : ''}`}>
            <div className="structure-scrim" onClick={onClose} aria-hidden="true" />
            <div className="structure-sheet" role="dialog" aria-modal="true" aria-labelledby="structure-title">
                <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-[var(--text-muted)]">{tr('Structure')}</p>
                        <h2 id="structure-title" className="mt-0.5 text-lg font-semibold leading-snug text-[var(--text)] [overflow-wrap:anywhere]">
                            {title}
                        </h2>
                        {(formula || molarMass != null) && (
                            <p className="mt-0.5 text-sm text-[var(--text)]">
                                {formula}
                                {molarMass != null && <span className="text-xs text-[var(--text-muted)]">{tr(', {0} g/mol', { 0: molarMass })}</span>}
                            </p>
                        )}
                        {note && <p className="mt-1 text-xs text-[var(--text-muted)]">{note}</p>}
                    </div>
                    <button ref={closeRef} type="button" className="structure-close tap-target" aria-label={tr('Close')} onClick={onClose}>
                        <Close size={18} />
                    </button>
                </div>

                {options.length > 0 && (
                    <div className="mt-4 flex items-center justify-between gap-3">
                        <Segmented options={options} value={view} onChange={setView} aria-label={tr('View')} />
                        {view === '3d' && hasH && (
                            <button type="button" aria-pressed={hydrogens} onClick={() => setHydrogens(h => !h)} className={`chip tap-target whitespace-nowrap ${hydrogens ? 'chip-on' : 'chip-static'}`}>
                                {tr('Hydrogens')}
                            </button>
                        )}
                    </div>
                )}

                <div className="structure-stage mt-3">
                    {view === '3d' && shape ? (
                        <Stage shape={shape} hydrogens={hydrogens} label={tr('{0}, in 3D', { 0: title })} />
                    ) : markup ? (
                        <span className="structure-flat molecule-ink" role="img" aria-label={title} dangerouslySetInnerHTML={{ __html: markup }} />
                    ) : (
                        <span className="structure-wait" aria-hidden="true" />
                    )}
                    {view === '3d' && shape && (
                        <p className="structure-hint" aria-hidden="true">
                            <Retry size={12} />
                            {tr('Drag to turn, pinch to zoom')}
                        </p>
                    )}
                </div>

                {view === '3d' && shape && (
                    <ul className="structure-legend mt-3" aria-label={tr('Atoms')}>
                        {elements
                            .filter(e => hydrogens || e !== 'H')
                            .map(e => (
                                <li key={e}>
                                    <span className="structure-dot" style={{ background: `var(${tokenOf(e)})` }} />
                                    <span className="font-medium text-[var(--text)]">{e}</span>
                                    {ELEMENT_NAMES[e] && <span className="text-[var(--text-muted)]">{tr(ELEMENT_NAMES[e], undefined, 'element')}</span>}
                                </li>
                            ))}
                    </ul>
                )}

                <Cite
                    className="!mt-4"
                    items={[
                        { what: tr('Structure'), name: 'PubChem', page: `CID ${structure.cid}`, url: `https://pubchem.ncbi.nlm.nih.gov/compound/${structure.cid}` },
                        ...(shape ? [{ what: tr('3D shape'), name: tr('worked out with RDKit'), url: 'https://www.rdkit.org/' }] : []),
                    ]}
                />
                {shape && view === '3d' && (
                    <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
                        {tr('One likely shape of the molecule, worked out from its structure. In the body it bends and turns between many.')}
                    </p>
                )}
            </div>
        </div>,
        document.body,
    );
}
