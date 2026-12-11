import { Roll } from './RollText';
import { useMemo, useRef, useState } from 'react';
import {
    CPA_MIN_NGML,
    Ester,
    ExtraKey,
    GEL_SITE_ORDER,
    Route,
    SL_TIER_ORDER,
    SublingualTierParams,
    computeCalibration,
    convertToNgDl,
    convertToPgMl,
    getDoseAdvisory,
    interpolateConcentration_CPA,
    interpolateConcentration_E2,
    interpolateConcentration_T,
    isT_LabUnit,
    isUnmodelledDrug,
    labDoseContext,
    labInModelUnit,
    rawModelAtLab,
    runSimulation,
    type DoseEvent,
    type LabResult,
    type SimulationResult,
} from '../hrt/domain';
import { FREQUENCIES, PLAN_DRUGS, draftToItem, frequencyKey, planEvent, planStatus, regimensFromPlan, usualFor, type PlanItem } from '../hrt/plan';
import { defaultPack, detectRegimens, dosesAhead, packKindsFor, packUnitMG, supplyStatus, type Pack, type Supply } from '../hrt/regimen';
import { newId, useHrt } from '../lib/journal';
import { parseTrackerFile, unlockTrackerFile, unpackTrackerFile, type HrtMode } from '../lib/hrtData';
import { useWeight } from '../lib/store';
import { toast } from '../lib/eggs';
import { dateLocale, tr } from '../lib/i18n';
import Choice from './Choice';
import { ht } from '../hrt/text';
import HrtCalibration from './HrtCalibration';
import HrtCalibrationPlot from './HrtCalibrationPlot';
import Doodle, { type DoodleName } from './Doodle';
import { HrtIntro, hrtIntroSeen, markHrtIntroSeen } from './HrtIntro';
import { setFeature, useFeature } from '../lib/features';
import { HrtChart, type LevelPoint } from './HrtChart';
import LevelRail from './LevelRail';
import Segmented from './Segmented';
import { ChevronDown, ChevronLeft, ChevronRight, External, Plus, Trash } from './icons';

/* HRT inside the journal: what Oyama's HRT Tracker (hrt.mahiro.uk) does,
   on its own model (src/hrt, taken from the Tracker as it is). The level
   now and over time, today's doses from the plan with one press to log
   each, blood tests that calibrate the estimate, what's left of each
   medicine, and every dose listed to change or delete. Kept in the
   journal's record (lib/journal.ts), so it syncs and exports with it. */

const muted = 'text-[var(--text-muted)]';
const on = 'text-[var(--text)]';
const label = `block text-xs font-medium ${muted} mb-1.5`;
const H = 3600_000;
const DAY = 24 * H;
/** With no body weight in Settings, the Tracker's own starting weight. */
const DEFAULT_KG = 70;

export const drugName = (e: Ester): string =>
    ({
        [Ester.E2]: tr('Estradiol'),
        [Ester.EB]: tr('Estradiol benzoate'),
        [Ester.EV]: tr('Estradiol valerate'),
        [Ester.EC]: tr('Estradiol cypionate'),
        [Ester.EN]: tr('Estradiol enanthate'),
        [Ester.EU]: tr('Estradiol undecylate'),
        [Ester.CPA]: tr('Cyproterone acetate'),
        [Ester.SPIRO]: tr('Spironolactone'),
        [Ester.BICA]: tr('Bicalutamide'),
        [Ester.MPA]: tr('Medroxyprogesterone acetate'),
        [Ester.LEUP]: tr('Leuprorelin'),
        [Ester.TRIP]: tr('Triptorelin'),
        [Ester.RLX]: tr('Raloxifene'),
        [Ester.T]: tr('Testosterone'),
        [Ester.TC]: tr('Testosterone cypionate'),
        [Ester.TE]: tr('Testosterone enanthate'),
        [Ester.TU]: tr('Testosterone undecanoate'),
    })[e] ?? String(e);

export const routeName = (r: Route): string =>
    ({
        [Route.injection]: tr('Injection'),
        [Route.oral]: tr('Oral'),
        [Route.sublingual]: tr('Sublingual'),
        [Route.gel]: tr('Gel'),
        [Route.patchApply]: tr('Patch'),
    })[r as string] ?? String(r);

const tierName = (i: number) => {
    const k = SL_TIER_ORDER[i] ?? 'standard';
    return tr('Held {0} min', { 0: SublingualTierParams[k].hold });
};
const siteName = (i: number) => ({ arm: tr('Arm'), thigh: tr('Thigh'), scrotal: tr('Scrotum') })[GEL_SITE_ORDER[i] ?? 'arm'];

const freqName = (key: string): string => {
    const f = FREQUENCIES.find(x => x.key === key);
    if (!f) return key;
    if (f.everyDays <= 1) return f.timesPerDay === 1 ? tr('Once a day') : tr('{0} times a day', { 0: f.timesPerDay });
    if (f.everyDays === 3.5) return tr('Twice a week');
    if (f.everyDays === 7) return tr('Once a week');
    return tr('Every {0} days', { 0: f.everyDays });
};

const trim = (n: number) => String(Number(n.toFixed(3)));
const trim1 = (n: number) => String(Number(n.toFixed(1)));
export const unitName = (u: LabResult['unit']) => (u === 'pg/ml' ? 'pg/mL' : u === 'pmol/l' ? 'pmol/L' : u === 'ng/dl' ? 'ng/dL' : 'nmol/L');
export const amountOf = (d: Pick<DoseEvent, 'route' | 'doseMG' | 'extras'>) =>
    d.route === Route.patchApply ? `${trim(d.extras[ExtraKey.releaseRateUGPerDay] ?? 0)} µg/${tr('day')}` : `${trim(d.doseMG)} mg`;
const dateOf = (t: number) => new Date(t).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' });
const clockOf = (t: number) => new Date(t).toLocaleTimeString(dateLocale(), { hour: '2-digit', minute: '2-digit', hour12: false });
function toLocalInput(t: number) {
    const d = new Date(t);
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function TimeField({ id, value, onChange }: { id: string; value: number; onChange: (t: number) => void }) {
    return (
        <div className="flex items-end gap-3">
            <input
                id={id}
                type="datetime-local"
                className="input-base flex-1 tabular-nums is-inked"
                value={toLocalInput(value)}
                onChange={e => {
                    const t = new Date(e.target.value).getTime();
                    if (Number.isFinite(t)) onChange(t);
                }}
            />
            <button
                type="button"
                className="inline-flex h-8 items-center px-2.5 text-sm font-medium rounded-full text-[var(--accent-ink)] hover:bg-[var(--accent-subtle)]"
                onClick={() => onChange(Date.now())}
            >
                {tr('Now')}
            </button>
        </div>
    );
}

function Actions({ ok, editing, onCancel, onDelete }: { ok: boolean; editing: boolean; onCancel: () => void; onDelete?: () => void }) {
    return (
        <div className="flex items-center gap-3 pt-1">
            <button type="submit" className="btn-primary" disabled={!ok}>
                {editing ? tr('Save') : tr('Log it')}
            </button>
            <button type="button" className="btn-secondary" onClick={onCancel}>
                {tr('Cancel')}
            </button>
            {onDelete && (
                <button
                    type="button"
                    className="ms-auto inline-flex h-9 items-center gap-1 px-3 text-sm font-medium rounded-full text-[var(--danger)] hover:bg-[var(--surface-hover)]"
                    onClick={onDelete}
                >
                    <Trash size={18} strokeWidth={1.5} />
                    {tr('Delete')}
                </button>
            )}
        </div>
    );
}

/* ── what and how: shared by a dose, a plan item and a supply ─────────── */

interface What {
    route: Route;
    ester: Ester;
    slTier: number;
    gelSite: number;
}

function WhatFields({ mode, value, onChange }: { mode: HrtMode; value: What; onChange: (w: What) => void }) {
    const drugs = PLAN_DRUGS[mode];
    const routes = Object.keys(drugs) as Route[];
    const esters = drugs[value.route] ?? [];
    return (
        <>
            <div>
                <span className={label}>{tr('How')}</span>
                <Segmented
                    aria-label={tr('How')}
                    options={routes.map(r => ({ id: r, label: routeName(r) }))}
                    value={value.route}
                    onChange={r => {
                        const next = drugs[r] ?? [];
                        onChange({ ...value, route: r, ester: next.includes(value.ester) ? value.ester : next[0] });
                    }}
                />
            </div>
            <div className="flex flex-col">
                <span className={label}>{tr('What')}</span>
                <Choice label={tr('What')} options={esters.map(e => ({ id: e, label: drugName(e) }))} value={value.ester} onChange={e => onChange({ ...value, ester: e })} />
            </div>
            {value.route === Route.sublingual && (
                <div>
                    <span className={label}>{tr('Held under the tongue')}</span>
                    <Segmented
                        aria-label={tr('Held under the tongue')}
                        options={SL_TIER_ORDER.map((_, i) => ({ id: String(i), label: `${SublingualTierParams[SL_TIER_ORDER[i]].hold} min` }))}
                        value={String(value.slTier)}
                        onChange={i => onChange({ ...value, slTier: Number(i) })}
                    />
                </div>
            )}
            {value.route === Route.gel && (
                <div>
                    <span className={label}>{tr('Where it’s applied')}</span>
                    <Segmented
                        aria-label={tr('Where it’s applied')}
                        options={GEL_SITE_ORDER.map((_, i) => ({ id: String(i), label: siteName(i) }))}
                        value={String(value.gelSite)}
                        onChange={i => onChange({ ...value, gelSite: Number(i) })}
                    />
                </div>
            )}
        </>
    );
}

const firstWhat = (mode: HrtMode): What => {
    const route = Object.keys(PLAN_DRUGS[mode])[0] as Route;
    return { route, ester: PLAN_DRUGS[mode][route]![0], slTier: 2, gelSite: 0 };
};
const whatOf = (d: Pick<DoseEvent, 'route' | 'ester' | 'extras'>): What => ({
    route: d.route,
    ester: d.ester,
    slTier: d.extras[ExtraKey.sublingualTier] ?? 2,
    gelSite: d.extras[ExtraKey.gelSite] ?? 0,
});

/* ── a dose ─────────────────────────────────────────────────────────── */

function DoseForm({
    mode,
    editing,
    onSave,
    onCancel,
    onDelete,
}: {
    mode: HrtMode;
    editing?: DoseEvent;
    onSave: (d: DoseEvent) => void;
    onCancel: () => void;
    onDelete?: () => void;
}) {
    const [what, setWhat] = useState<What>(() => (editing ? whatOf(editing) : firstWhat(mode)));
    const patch = what.route === Route.patchApply;
    const [text, setText] = useState(() =>
        editing ? trim(editing.route === Route.patchApply ? (editing.extras[ExtraKey.releaseRateUGPerDay] ?? 0) : editing.doseMG) : '',
    );
    const [wear, setWear] = useState(() => trim((editing?.extras[ExtraKey.patchWearH] ?? 84) / 24));
    const [time, setTime] = useState(editing ? editing.timeH * H : Date.now());
    const n = Number(text.replace(',', '.'));
    const wearDays = Number(wear.replace(',', '.'));
    const ok = text.trim() !== '' && n > 0 && n <= 5000 && (!patch || (wearDays > 0 && wearDays <= 14));
    return (
        <form
            className="flex flex-col gap-5"
            onSubmit={e => {
                e.preventDefault();
                if (!ok) return;
                const item = draftToItem({ route: what.route, ester: what.ester, dose: String(n), freq: 'd1', slTier: what.slTier, gelSite: what.gelSite }, '');
                if (!item) return;
                onSave({
                    id: editing?.id ?? newId(),
                    route: what.route,
                    ester: what.ester,
                    doseMG: item.doseMG,
                    extras: patch ? { ...item.extras, [ExtraKey.patchWearH]: wearDays * 24 } : item.extras,
                    timeH: time / H,
                });
            }}
        >
            <WhatFields mode={mode} value={what} onChange={setWhat} />
            <div>
                <label className={label} htmlFor="hrt-amount">
                    {patch ? tr('Release rate') : tr('Amount')}
                </label>
                <div className="flex items-center gap-3">
                    <input
                        id="hrt-amount"
                        className={`input-base flex-1 text-lg tabular-nums ${text ? 'is-inked' : ''}`}
                        inputMode="decimal"
                        autoComplete="off"
                        placeholder={usualFor(what.route, what.ester).dose}
                        value={text}
                        onChange={e => setText(e.target.value)}
                        aria-invalid={text !== '' && !ok}
                    />
                    <span className={`text-sm ${muted} shrink-0`}>{patch ? `µg/${tr('day')}` : 'mg'}</span>
                </div>
                {!patch && what.ester !== Ester.E2 && what.ester !== Ester.T && !isUnmodelledDrug(what.ester) && what.ester !== Ester.CPA && (
                    <p className={`mt-1.5 text-xs ${muted}`}>{tr('The amount of {0} itself, as the label gives it.', { 0: drugName(what.ester) })}</p>
                )}
            </div>
            {patch && (
                <div>
                    <label className={label} htmlFor="hrt-wear">
                        {tr('Wear time')}
                    </label>
                    <div className="flex items-center gap-3">
                        <input id="hrt-wear" className="input-base flex-1 tabular-nums is-inked" inputMode="decimal" value={wear} onChange={e => setWear(e.target.value)} />
                        <span className={`text-sm ${muted} shrink-0`}>{tr('days')}</span>
                    </div>
                </div>
            )}
            <div>
                <label className={label} htmlFor="hrt-time">
                    {tr('Taken at')}
                </label>
                <TimeField id="hrt-time" value={time} onChange={setTime} />
            </div>
            <Actions ok={ok} editing={!!editing} onCancel={onCancel} onDelete={onDelete} />
        </form>
    );
}

/* ── a plan item ────────────────────────────────────────────────────── */

function PlanForm({ mode, editing, onSave, onCancel, onDelete }: { mode: HrtMode; editing?: PlanItem; onSave: (p: PlanItem) => void; onCancel: () => void; onDelete?: () => void }) {
    const [what, setWhatRaw] = useState<What>(() => (editing ? whatOf(editing) : firstWhat(mode)));
    const [dose, setDose] = useState(() =>
        editing ? trim(editing.route === Route.patchApply ? (editing.extras[ExtraKey.releaseRateUGPerDay] ?? 0) : editing.doseMG) : usualFor(what.route, what.ester).dose,
    );
    const [freq, setFreq] = useState(() => (editing ? frequencyKey(editing) : usualFor(what.route, what.ester).freq));
    const setWhat = (w: What) => {
        // A new drug or route starts from its usual amount and rhythm.
        if (w.route !== what.route || w.ester !== what.ester) {
            const u = usualFor(w.route, w.ester);
            setDose(u.dose);
            setFreq(u.freq);
        }
        setWhatRaw(w);
    };
    const item = draftToItem({ route: what.route, ester: what.ester, dose: dose.replace(',', '.'), freq, slTier: what.slTier, gelSite: what.gelSite }, editing?.id ?? newId());
    const known = FREQUENCIES.some(f => f.key === freq);
    return (
        <form
            className="flex flex-col gap-5"
            onSubmit={e => {
                e.preventDefault();
                if (item) onSave(item);
            }}
        >
            <WhatFields mode={mode} value={what} onChange={setWhat} />
            <div>
                <label className={label} htmlFor="hrt-plan-amount">
                    {what.route === Route.patchApply ? tr('Release rate') : tr('Each dose')}
                </label>
                <div className="flex items-center gap-3">
                    <input id="hrt-plan-amount" className={`input-base flex-1 text-lg tabular-nums ${dose ? 'is-inked' : ''}`} inputMode="decimal" value={dose} onChange={e => setDose(e.target.value)} />
                    <span className={`text-sm ${muted} shrink-0`}>{what.route === Route.patchApply ? `µg/${tr('day')}` : 'mg'}</span>
                </div>
            </div>
            <div className="flex flex-col">
                <span className={label}>{tr('How often')}</span>
                <Choice
                    label={tr('How often')}
                    options={[...FREQUENCIES.map(f => ({ id: f.key, label: freqName(f.key) })), ...(known ? [] : [{ id: freq, label: freqName(freq) }])]}
                    value={freq}
                    onChange={setFreq}
                />
            </div>
            <Actions ok={!!item} editing onCancel={onCancel} onDelete={onDelete} />
        </form>
    );
}

/* ── a blood test ───────────────────────────────────────────────────── */

function LabForm({ mode, editing, onSave, onCancel, onDelete }: { mode: HrtMode; editing?: LabResult; onSave: (l: LabResult) => void; onCancel: () => void; onDelete?: () => void }) {
    const [unit, setUnit] = useState<LabResult['unit']>(editing?.unit ?? (mode === 'transmasc' ? 'ng/dl' : 'pg/ml'));
    const [text, setText] = useState(editing ? trim(editing.concValue) : '');
    const [time, setTime] = useState(editing ? editing.timeH * H : Date.now());
    const n = Number(text.replace(',', '.'));
    const ok = text.trim() !== '' && n > 0 && n < 100000;
    return (
        <form
            className="flex flex-col gap-5"
            onSubmit={e => {
                e.preventDefault();
                if (ok) onSave({ id: editing?.id ?? newId(), timeH: time / H, concValue: n, unit, ...(editing?.assay ? { assay: editing.assay } : {}) });
            }}
        >
            <div>
                <span className={label}>{tr('What was measured')}</span>
                <Segmented
                    aria-label={tr('What was measured')}
                    options={[
                        { id: 'pg/ml', label: 'E2 pg/mL' },
                        { id: 'pmol/l', label: 'E2 pmol/L' },
                        { id: 'ng/dl', label: 'T ng/dL' },
                        { id: 'nmol/l', label: 'T nmol/L' },
                    ]}
                    value={unit}
                    onChange={setUnit}
                />
            </div>
            <div>
                <label className={label} htmlFor="hrt-lab-value">
                    {tr('Result')}
                </label>
                <input
                    id="hrt-lab-value"
                    className={`input-base w-full text-lg tabular-nums ${text ? 'is-inked' : ''}`}
                    inputMode="decimal"
                    autoComplete="off"
                    value={text}
                    onChange={e => setText(e.target.value)}
                    aria-invalid={text !== '' && !ok}
                />
            </div>
            <div>
                <label className={label} htmlFor="hrt-lab-time">
                    {tr('Blood drawn at')}
                </label>
                <TimeField id="hrt-lab-time" value={time} onChange={setTime} />
            </div>
            <Actions ok={ok} editing={!!editing} onCancel={onCancel} onDelete={onDelete} />
        </form>
    );
}

/* ── what's on hand ─────────────────────────────────────────────────── */

const packName = (k: Pack['kind']) => ({ vial: tr('Vials'), pill: tr('Tablets'), pump: tr('Pumps of gel'), sachet: tr('Sachets'), patch: tr('Patches'), bulk: 'mg' })[k];

function SupplyForm({ mode, editing, onSave, onCancel, onDelete }: { mode: HrtMode; editing?: Supply; onSave: (s: Supply) => void; onCancel: () => void; onDelete?: () => void }) {
    const [what, setWhatRaw] = useState<What>(() => (editing ? { route: editing.route, ester: editing.ester, slTier: 2, gelSite: 0 } : firstWhat(mode)));
    const [pack, setPack] = useState<Pack>(() => editing?.pack ?? defaultPack(packKindsFor(what.route)[0]));
    const [count, setCount] = useState(editing ? trim(editing.count) : '');
    const setWhat = (w: What) => {
        if (w.route !== what.route) setPack(defaultPack(packKindsFor(w.route)[0]));
        setWhatRaw(w);
    };
    const n = Number(count.replace(',', '.'));
    const sizeOk = pack.kind === 'vial' ? pack.ml > 0 && pack.mgPerMl > 0 : pack.kind === 'pill' || pack.kind === 'pump' || pack.kind === 'sachet' ? pack.mg > 0 : true;
    const ok = count.trim() !== '' && n > 0 && n < 1e6 && sizeOk;
    const num = (id: string, text: string, v: number, set: (n: number) => void, unit: string) => (
        <div className="flex-1">
            <label className={label} htmlFor={id}>
                {text}
            </label>
            <div className="flex items-center gap-2">
                <input id={id} className="input-base w-full tabular-nums is-inked" inputMode="decimal" defaultValue={trim(v)} onChange={e => set(Number(e.target.value.replace(',', '.')))} />
                <span className={`text-sm ${muted} shrink-0`}>{unit}</span>
            </div>
        </div>
    );
    return (
        <form
            className="flex flex-col gap-5"
            onSubmit={e => {
                e.preventDefault();
                // Counting starts again from now whenever what's on hand is typed in.
                if (ok) onSave({ id: editing?.id ?? newId(), route: what.route, ester: what.ester, pack, count: n, startedAt: Date.now() });
            }}
        >
            <WhatFields mode={mode} value={what} onChange={setWhat} />
            {packKindsFor(what.route).length > 1 && (
                <div>
                    <span className={label}>{tr('Counted in')}</span>
                    <Segmented aria-label={tr('Counted in')} options={packKindsFor(what.route).map(k => ({ id: k, label: packName(k) }))} value={pack.kind} onChange={k => setPack(defaultPack(k))} />
                </div>
            )}
            {pack.kind === 'vial' && (
                <div className="flex gap-4" key="vial">
                    {num('hrt-vial-ml', tr('Each vial holds'), pack.ml, ml => setPack({ ...pack, ml }), 'mL')}
                    {num('hrt-vial-conc', tr('Strength'), pack.mgPerMl, mgPerMl => setPack({ ...pack, mgPerMl }), 'mg/mL')}
                </div>
            )}
            {(pack.kind === 'pill' || pack.kind === 'pump' || pack.kind === 'sachet') && (
                <div className="flex gap-4" key={pack.kind}>
                    {num('hrt-unit-mg', tr('Each one holds'), pack.mg, mg => setPack({ ...pack, mg }), 'mg')}
                </div>
            )}
            <div>
                <label className={label} htmlFor="hrt-supply-count">
                    {tr('In stock')}
                </label>
                <div className="flex items-center gap-3">
                    <input id="hrt-supply-count" className={`input-base flex-1 text-lg tabular-nums ${count ? 'is-inked' : ''}`} inputMode="decimal" value={count} onChange={e => setCount(e.target.value)} />
                    <span className={`text-sm ${muted} shrink-0`}>{packName(pack.kind)}</span>
                </div>
            </div>
            <Actions ok={ok} editing onCancel={onCancel} onDelete={onDelete} />
        </form>
    );
}

/* ── a row that opens to its form ───────────────────────────────────── */

function Row({ title, side, sub, icon, open, onToggle, children }: { title: string; side?: string; sub?: string; icon?: DoodleName; open: boolean; onToggle: () => void; children: React.ReactNode }) {
    return (
        <div>
            <button
                type="button"
                onClick={onToggle}
                aria-expanded={open}
                className={`w-[calc(100%+1rem)] -mx-2 px-2 py-3 flex items-center gap-3 text-start rounded-[var(--radius-md)] hover:bg-[var(--surface-hover)] ${open ? 'bg-[var(--surface-hover)]' : ''}`}
            >
                {icon && <Doodle name={icon} size={2} />}
                <span className="flex-1 min-w-0">
                    <span className="flex items-baseline justify-between gap-3">
                        <span className={`text-sm font-medium ${on} min-w-0 break-words`}>{title}</span>
                        {side && <span className={`text-xs tabular-nums ${muted} shrink-0`}>{side}</span>}
                    </span>
                    {sub && <span className={`mt-0.5 block text-xs ${muted}`}>{sub}</span>}
                </span>
                <ChevronDown size={16} className={`chev ${muted} shrink-0 ${open ? 'rotate-180' : ''}`} />
            </button>
            <div className="disclosure" data-open={open} {...(open ? {} : { inert: '' })}>
                <div className="disclosure-inner">{open && <div className="pt-3 pb-5">{children}</div>}</div>
            </div>
        </div>
    );
}

function AddButton({ open, onClick, children }: { open: boolean; onClick: () => void; children: string }) {
    // The form it opens has its own Cancel, so while that is open this steps aside.
    if (open) return null;
    return (
        <button type="button" className="inline-flex h-8 items-center gap-1 px-2.5 -ms-2.5 text-sm font-medium rounded-full text-[var(--accent-ink)] hover:bg-[var(--accent-subtle)]" onClick={onClick}>
            <Plus size={16} />
            {children}
        </button>
    );
}

/* ── the model, run ─────────────────────────────────────────────────── */

const RANGES = [
    { id: '7', label: '7 d', ahead: 4 },
    { id: '30', label: '30 d', ahead: 10 },
    { id: '90', label: '90 d', ahead: 14 },
    { id: '365', label: '1 y', ahead: 14 },
] as const;

function sample(sim: SimulationResult | null, from: number, to: number, value: (h: number) => number): LevelPoint[] {
    if (!sim || !sim.timeH.length || to <= from) return [];
    const a = Math.max(from, sim.timeH[0] * H);
    const b = Math.min(to, sim.timeH[sim.timeH.length - 1] * H);
    if (b <= a) return [];
    // Every half hour, or every hour over a year.
    const n = Math.min(9000, Math.max(240, Math.round((b - a) / (H / 2))));
    const out: LevelPoint[] = [];
    for (let i = 0; i <= n; i++) {
        const t = a + ((b - a) * i) / n;
        const v = value(t / H);
        out.push({ t, v: Number.isFinite(v) && v > 0 ? v : 0 });
    }
    return out;
}


/** A few choices in one joined pill, as the Tracker's chart has its range. */
function Pills<K extends string>({ options, value, onChange, label }: { options: readonly { id: K; label: string }[]; value: K; onChange: (k: K) => void; label: string }) {
    return (
        <div role="group" aria-label={label} className="inline-flex shrink-0 gap-0.5">
            {options.map(o => (
                <button
                    key={o.id}
                    type="button"
                    aria-pressed={o.id === value}
                    onClick={() => onChange(o.id)}
                    className={`h-7 rounded-full px-3 text-xs font-medium tabular-nums transition-colors ${o.id === value ? 'bg-[var(--surface-muted)] text-[var(--text)]' : 'text-[var(--text-muted)]'}`}
                >
                    {o.label}
                </button>
            ))}
        </div>
    );
}

const routeDoodle = (r: Route): DoodleName => (r === Route.injection ? 'injection' : r === Route.gel ? 'gel' : r === Route.patchApply ? 'patchApply' : r === Route.sublingual ? 'sublingual' : 'oral') as DoodleName;

export function HrtLog({ now, adding, setAdding }: { now: number; adding: boolean; setAdding: (v: boolean) => void }) {
    const wanted = useFeature('hrt');
    const [intro, setIntro] = useState(() => !hrtIntroSeen());
    const endIntro = () => {
        markHrtIntroSeen();
        setIntro(false);
    };
    const { hrt, settings, save, remove, setSettings, importTracker } = useHrt();
    const body = useWeight();
    const mode = settings.mode;
    const masc = mode === 'transmasc';
    const kg = body.kg ?? DEFAULT_KG;
    const [form, setForm] = useState<null | 'plan' | 'lab' | 'supply'>(null);
    const [openRow, setOpenRow] = useState<string | null>(null);
    const [range, setRange] = useState<(typeof RANGES)[number]['id']>('7');
    const [showAll, setShowAll] = useState(false);
    const [page, setPageRaw] = useState<'overview' | 'doses' | 'labs' | 'supplies' | 'model'>('overview');
    const [calOpen, setCalOpen] = useState(false);
    const pageNames = { overview: tr('Overview'), doses: tr('Doses'), labs: ht('lab.title'), supplies: tr('Supplies'), model: tr('The model') };
    const setPage = (p: typeof page) => {
        setPageRaw(p);
        setCalOpen(false);
        setForm(null);
        setOpenRow(null);
    };
    const [note, setNote] = useState('');
    const file = useRef<HTMLInputElement>(null);
    const toggle = (id: string) => setOpenRow(o => (o === id ? null : id));

    const { doses, labs, plan, supplies } = hrt;
    // The clock to the hour: the model reruns when a dose changes, not every minute.
    const nowH = now / H;
    const hourH = Math.floor(nowH);

    const sim = useMemo(() => (doses.length ? runSimulation(doses, kg, settings.birthYear) : null), [doses, kg, settings.birthYear]);
    const regimens = useMemo(
        () => (plan.length ? regimensFromPlan(plan, doses, hourH) : detectRegimens(doses, hourH)),
        [plan, doses, hourH],
    );
    const aheadSim = useMemo(() => {
        const next = dosesAhead(regimens, hourH, hourH + 14 * 24);
        if (!next.length) return null;
        return runSimulation([...doses.filter(d => d.timeH >= hourH - 120 * 24), ...next], kg, settings.birthYear);
    }, [regimens, doses, kg, settings.birthYear, hourH]);
    const calibration = useMemo(
        () => computeCalibration(sim, doses, kg, labs, settings.calibration, settings.history, settings.birthYear),
        [sim, doses, kg, labs, settings.calibration, settings.history, settings.birthYear],
    );
    const factor = calibration.factorFn;
    const level = (s: SimulationResult | null) => (h: number) =>
        !s ? 0 : masc ? interpolateConcentration_T(s, h) || 0 : (interpolateConcentration_E2(s, h) || 0) * factor(h);

    const current = level(sim)(nowH);
    const cpa = sim && !masc ? interpolateConcentration_CPA(sim, nowH) || 0 : 0;
    const band = masc ? { low: 300, high: 1000 } : { low: 100, high: 200 };
    const domain: [number, number] = masc ? [30, 3000] : [10, 1000];
    const unit = masc ? 'ng/dL' : 'pg/mL';
    const status = !sim
        ? ''
        : masc
          ? current > 1000
              ? tr('Above reference range')
              : current >= 600
                ? tr('Near upper limit')
                : current >= 300
                  ? tr('In male range')
                  : current >= 100
                    ? tr('Below target range')
                    : tr('Below male reference')
          : current > 300
            ? tr('Above reference range')
            : current >= 100 && current <= 200
              ? tr('In GAHT target range')
              : current >= 70
                ? tr('Luteal-phase level')
                : current >= 30
                  ? tr('Follicular-phase level')
                  : current >= 8
                    ? tr('In male range')
                    : tr('Below reference range');

    const from = now - Number(range) * DAY;
    const to = now + (aheadSim ? RANGES.find(r => r.id === range)!.ahead * DAY : DAY);
    // Worked out over the longest range, so switching ranges only slides the
    // chart's window over the same line.
    const pastFrom = now - Math.max(...RANGES.map(r => Number(r.id))) * DAY;
    const aheadTo = now + Math.max(...RANGES.map(r => r.ahead)) * DAY;
    const past = useMemo(() => sample(sim, pastFrom, now, level(sim)), [sim, pastFrom, now, factor, masc]); // eslint-disable-line react-hooks/exhaustive-deps
    const ahead = useMemo(() => sample(aheadSim, now, aheadTo, level(aheadSim)), [aheadSim, now, aheadTo, factor, masc]); // eslint-disable-line react-hooks/exhaustive-deps
    const labDots = labs.filter(l => isT_LabUnit(l.unit) === masc).map(l => ({ t: l.timeH * H, v: masc ? convertToNgDl(l.concValue, l.unit) : convertToPgMl(l.concValue, l.unit) }));

    const advisory = useMemo(() => getDoseAdvisory(doses, hourH), [doses, hourH]);
    const advisoryText = !advisory
        ? ''
        : {
              e2: tr('Your recent estradiol dose looks a bit high. Going higher won’t work any faster, and it can add a little extra clotting risk.'),
              t: tr('Your recent testosterone dose looks a bit high. Staying up there mostly just thickens the blood a little, without much extra benefit.'),
              cpa: tr('Your recent cyproterone dose looks a bit high. More doesn’t block testosterone any better, and the risk builds up gradually.'),
              e2_cpa: tr('Your recent estradiol and cyproterone doses both look a bit high. Estradiol mainly adds some clotting risk, while cyproterone’s risk builds up over time.'),
          }[advisory.kind];

    const newestFirst = [...doses].reverse();
    const shownDoses = showAll ? newestFirst : newestFirst.slice(0, 5);
    const dayGroups: { key: string; label: string; doses: typeof doses }[] = [];
    for (const d of shownDoses) {
        const at = new Date(d.timeH * H);
        const key = `${at.getFullYear()}-${at.getMonth()}-${at.getDate()}`;
        const last = dayGroups[dayGroups.length - 1];
        if (last && last.key === key) last.doses.push(d);
        else dayGroups.push({ key, label: at.toLocaleDateString(dateLocale(), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }), doses: [d] });
    }
    const labsNewest = [...labs].sort((a, b) => b.timeH - a.timeH);
    const calSummary =
        settings.calibration === 'off'
            ? ht('cal.off')
            : !calibration.points.length
              ? ht(`cal.${settings.calibration}`)
              : [ht(`cal.${settings.calibration}`), `×${calibration.scale.toFixed(2)}`, calibration.fitErrPct !== null ? `±${calibration.fitErrPct.toFixed(0)}%` : null].filter(Boolean).join(', ');
    const empty = !doses.length && !plan.length && !labs.length && !supplies.length;

    // A file locked with a password waits here for it.
    const [locked, setLocked] = useState<string | null>(null);
    const [pass, setPass] = useState('');
    const importText = async (packed: string) => {
        const text = await unpackTrackerFile(packed);
        const parsed = parseTrackerFile(text, newId);
        if (parsed === 'locked') {
            setLocked(text);
            setPass('');
            return setNote(tr('This file is locked with a password.'));
        }
        setLocked(null);
        if (!parsed) return setNote(tr('This file isn’t an export from Oyama’s HRT Tracker.'));
        const added = importTracker(parsed.hrt);
        if (!hrt.settings && parsed.hrt.settings) setSettings(parsed.hrt.settings);
        if (parsed.weightKg && body.kg == null) body.save(parsed.weightKg, body.unit);
        setNote(added ? (added === 1 ? tr('Added 1 record.') : tr('Added {0} records.', { 0: added })) : tr('Nothing new to import: everything in it is already here.'));
    };
    const doImport = async (f: File) => importText(await f.text());
    const unlock = async () => {
        if (!locked || !pass) return;
        const plain = await unlockTrackerFile(locked, pass);
        if (plain === null) return setNote(tr('Wrong password.'));
        await importText(plain);
    };

    const importRow = (
        <div>
            <input
                ref={file}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={e => {
                    const f = e.target.files?.[0];
                    if (f) void doImport(f);
                    e.target.value = '';
                }}
            />
            <button type="button" className="link-button text-sm" onClick={() => file.current?.click()}>
                {tr('Import from Oyama’s HRT Tracker')}
            </button>
            {note && (
                <p className={`mt-1.5 text-xs ${muted}`} aria-live="polite">
                    {note}
                </p>
            )}
            {locked !== null && (
                <form
                    className="mt-2 flex items-center gap-2"
                    onSubmit={e => {
                        e.preventDefault();
                        void unlock();
                    }}
                >
                    <input type="password" className="input-base w-44 is-inked" autoComplete="off" aria-label={tr('Password')} placeholder={tr('Password')} value={pass} onChange={e => setPass(e.target.value)} />
                    <button type="submit" className="btn-secondary btn-sm" disabled={!pass}>
                        {tr('Open')}
                    </button>
                </form>
            )}
        </div>
    );

    if (!wanted)
        return (
            <div className="flex flex-col items-center text-center pt-6 pb-10">
                <Doodle name="chart" size={4.5} />
                <p className={`mt-4 text-sm font-medium ${on}`}>{tr('HRT is turned off')}</p>
                <button type="button" className="btn-primary mt-5" onClick={() => setFeature('hrt', true)}>
                    {tr('Turn on HRT')}
                </button>
            </div>
        );

    return (
        <div>
            {intro && (
                <HrtIntro
                    mode={mode}
                    onMode={m => setSettings({ mode: m })}
                    onPlan={() => {
                        endIntro();
                        setForm('plan');
                    }}
                    onImport={() => {
                        endIntro();
                        file.current?.click();
                    }}
                    onClose={endIntro}
                />
            )}
            <div className="disclosure" data-open={adding} {...(adding ? {} : { inert: '' })}>
                <div className="disclosure-inner">
                    {adding && (
                        <div className="pb-8">
                            <DoseForm
                                key={mode}
                                mode={mode}
                                onSave={d => {
                                    save('doses', d);
                                    setAdding(false);
                                    toast(tr('Dose logged.'));
                                }}
                                onCancel={() => setAdding(false)}
                            />
                        </div>
                    )}
                </div>
            </div>

            {empty && form === null && !adding ? (
                <div className="flex flex-col items-center text-center pt-6 pb-10">
                    <Doodle name="chart" size={4.5} />
                    <p className={`mt-4 text-sm font-medium ${on}`}>{tr('No HRT logged yet')}</p>
                    <div className="mt-5 flex flex-col items-center gap-3">
                        <button type="button" className="btn-primary" onClick={() => setForm('plan')}>
                            {tr('Add plan')}
                        </button>
                        {importRow}
                        <button type="button" className="link-button text-sm" onClick={() => setSettings({ mode: masc ? 'transfem' : 'transmasc' })}>
                            {masc ? tr('Tracking testosterone. Switch to estradiol') : tr('Tracking estradiol. Switch to testosterone')}
                        </button>
                    </div>
                </div>
            ) : (
                <>
                    {page !== 'overview' && !calOpen && (
                        <div className="mb-5">
                            <button type="button" onClick={() => setPage('overview')} className="tap-target -ms-1 inline-flex items-center gap-0.5 text-sm font-medium text-[var(--accent-ink)]">
                                <ChevronLeft size={16} />
                                {tr('Overview')}
                            </button>
                            <h2 className={`mt-3 text-xl font-semibold tracking-tight ${on}`}>{pageNames[page]}</h2>
                        </div>
                    )}
                    {page === 'overview' && sim && (
                        <section className="mb-8">
                            <p className={`text-sm ${muted}`}>{masc ? tr('Estimated total testosterone') : tr('Estimated estradiol')}</p>
                            <div className="mt-3 flex items-baseline gap-2">
                                <span className={`text-[44px] leading-none font-light tracking-tight tabular-nums ${on}`}>
                                    <Roll text={current > 0 ? current.toFixed(masc ? 0 : 1) : '--'} />
                                </span>
                                <span className={`text-sm ${muted}`}>{unit}</span>
                                {masc && current > 0 && (
                                    <span className={`ms-auto whitespace-nowrap text-sm tabular-nums ${muted}`}>
                                        <Roll className={on} text={(current / 28.842).toFixed(1)} /> nmol/L
                                    </span>
                                )}
                                {!masc && cpa >= CPA_MIN_NGML && (
                                    <span className={`ms-auto whitespace-nowrap text-sm tabular-nums ${muted}`}>
                                        CPA <Roll className={on} text={cpa.toFixed(1)} /> ng/mL
                                    </span>
                                )}
                            </div>
                            {current > 0 && (
                                <div className="mt-7">
                                    <LevelRail value={current} band={band} domain={domain} label={status} tone="text-[var(--accent-ink)]" />
                                </div>
                            )}
                            {advisoryText && (
                                <p className="mt-4 border-s-2 border-[var(--warning,var(--accent))] ps-3 text-sm leading-relaxed text-[var(--text)]">
                                    {advisoryText} {tr('The estimate could be off: a blood test is the way to know.')}
                                </p>
                            )}
                        </section>
                    )}

                    {page === 'overview' && (plan.length > 0 || form === 'plan') && (
                        <section className="mb-8">
                            <h2 className="group-heading mb-1">{tr('Today')}</h2>
                            <div className="settings-section">
                                {plan.map(item => {
                                    const st = planStatus(item, doses, nowH);
                                    const line =
                                        st.kind === 'taken'
                                            ? tr('Done for today')
                                            : st.kind === 'rest'
                                              ? tr('Next on {0}', { 0: new Date(st.nextH * H).toLocaleDateString(dateLocale(), { weekday: 'short', day: 'numeric', month: 'short' }) })
                                              : st.total > 1
                                                ? tr('{0} of {1} taken today', { 0: st.done, 1: st.total })
                                                : tr('Due today');
                                    const open = openRow === item.id;
                                    return (
                                        <div key={item.id}>
                                            <div className="flex items-center gap-3 py-3">
                                                <Doodle name={routeDoodle(item.route)} size={2.25} asleep={st.kind !== 'due'} />
                                                <button type="button" className="flex-1 min-w-0 text-start" aria-expanded={open} onClick={() => toggle(item.id)}>
                                                    <span className={`block text-sm font-medium ${on} break-words`}>{`${drugName(item.ester)} ${amountOf(item)}`}</span>
                                                    <span className={`mt-0.5 block text-xs ${muted}`}>
                                                        {`${routeName(item.route)}, ${freqName(frequencyKey(item))}`}
                                                        <span className={st.kind === 'due' ? 'text-[var(--accent-ink)]' : ''}>{`, ${line}`}</span>
                                                    </span>
                                                </button>
                                                <button
                                                    type="button"
                                                    className={`shrink-0 inline-flex h-9 items-center px-3 -me-3 text-sm font-medium rounded-full hover:bg-[var(--surface-hover)] ${st.kind === 'due' ? 'text-[var(--accent-ink)]' : muted}`}
                                                    onClick={() => {
                                                        save('doses', planEvent(item, newId(), Date.now()));
                                                        toast(tr('Dose logged.'));
                                                    }}
                                                >
                                                    {st.kind === 'taken' ? tr('Again') : tr('Take')}
                                                </button>
                                            </div>
                                            <div className="disclosure" data-open={open} {...(open ? {} : { inert: '' })}>
                                                <div className="disclosure-inner">
                                                    {open && (
                                                        <div className="pt-1 pb-5">
                                                            <PlanForm
                                                                mode={mode}
                                                                editing={item}
                                                                onSave={p => {
                                                                    save('plan', p);
                                                                    setOpenRow(null);
                                                                }}
                                                                onCancel={() => setOpenRow(null)}
                                                                onDelete={() => {
                                                                    remove('plan', item.id);
                                                                    setOpenRow(null);
                                                                }}
                                                            />
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                            <div className="mt-2">
                                <AddButton open={form === 'plan'} onClick={() => setForm(f => (f === 'plan' ? null : 'plan'))}>
                                    {tr('Add to the plan')}
                                </AddButton>
                            </div>
                            {form === 'plan' && (
                                <div className="pt-3 pb-2 m-appear">
                                    <PlanForm
                                        key={mode}
                                        mode={mode}
                                        onSave={p => {
                                            save('plan', p);
                                            setForm(null);
                                        }}
                                        onCancel={() => setForm(null)}
                                    />
                                </div>
                            )}
                        </section>
                    )}
                    {page === 'overview' && plan.length === 0 && form !== 'plan' && (
                        <section className="mb-8">
                            <h2 className="group-heading mb-1">{tr('Plan')}</h2>
                            <div className="mt-2">
                                <AddButton open={false} onClick={() => setForm('plan')}>
                                    {tr('Add to the plan')}
                                </AddButton>
                            </div>
                        </section>
                    )}

                    {page === 'overview' && sim && (
                        <section className="mb-9 border-t-(length:--hairline) border-[var(--border)] pt-6">
                            <div className="flex items-center justify-between gap-3">
                                <h2 className={`text-base font-medium ${on}`}>{tr('Level over time (predicted)')}</h2>
                                <Pills label={tr('Range')} options={RANGES} value={range} onChange={setRange} />
                            </div>
                            <div className="mt-3">
                                <HrtChart glide past={past} ahead={ahead} labs={labDots} band={band} unit={unit} decimals={masc ? 0 : 1} now={now} from={from} to={to} />
                            </div>
                        </section>
                    )}

                    {page === 'overview' && (
                        <section className="mb-8 border-t-(length:--hairline) border-[var(--border)]">
                            {(
                                [
                                    ['doses', doses.length ? String(doses.length) : ''],
                                    ['labs', labs.length ? String(labs.length) : ''],
                                    ['supplies', supplies.length ? String(supplies.length) : ''],
                                    ['model', masc ? tr('Testosterone') : tr('Estradiol')],
                                ] as const
                            ).map(([id, value]) => (
                                <button
                                    key={id}
                                    type="button"
                                    onClick={() => setPage(id)}
                                    className="w-full flex items-center justify-between gap-3 py-4 text-start hover:bg-[var(--surface-hover)] border-b-(length:--hairline) border-[var(--border)]"
                                >
                                    <span className={`text-sm ${on}`}>{pageNames[id]}</span>
                                    <span className="flex items-center gap-2">
                                        <Roll className={`text-sm tabular-nums ${muted}`} text={value} />
                                        <ChevronRight size={16} className={`${muted} shrink-0`} />
                                    </span>
                                </button>
                            ))}
                            <div className="pt-5">{importRow}</div>
                        </section>
                    )}
                    {page === 'labs' && calOpen && (
                        <section className="mb-8">
                            <HrtCalibration
                                method={settings.calibration}
                                setMethod={m => setSettings({ calibration: m })}
                                historyMode={settings.history}
                                setHistoryMode={h => setSettings({ history: h })}
                                calibration={calibration}
                                onBack={() => setCalOpen(false)}
                            />
                        </section>
                    )}
                    {page === 'labs' && !calOpen && (
                        <section className="mb-8">
                            {/* The Tracker's Lab page: the calibration row, the results, then the plot. */}
                            <button
                                type="button"
                                onClick={() => setCalOpen(true)}
                                className="w-full flex items-center justify-between gap-3 pb-4 text-start hover:bg-[var(--surface-hover)] border-b-(length:--hairline) border-[var(--border)]"
                            >
                                <span className="min-w-0">
                                    <span className={`block text-sm ${on}`}>{ht('cal.settings')}</span>
                                    <span className={`mt-0.5 block text-xs tabular-nums ${muted}`}>{calSummary}</span>
                                </span>
                                <ChevronRight size={16} className={`${muted} shrink-0`} />
                            </button>
                            {labsNewest.length === 0 && form !== 'lab' ? (
                                <div className="flex flex-col items-center py-16 text-center">
                                    <Doodle name="vial" size={5} />
                                    <p className={`mt-6 mb-1 text-sm font-semibold ${on}`}>{ht('lab.empty')}</p>
                                    {!masc && <p className={`text-sm ${muted} max-w-xs text-balance`}>{ht('onboarding.how_calibrate_desc')}</p>}
                                    <button type="button" onClick={() => setForm('lab')} className="btn-primary mt-6">
                                        {ht('lab.add_title')}
                                    </button>
                                </div>
                            ) : (
                                <div>
                                    {labsNewest.map(res => {
                                        const d = res.timeH * H;
                                        const isEditing = openRow === res.id;
                                        const pt = calibration.points.find(x => x.id === res.id);
                                        const isT = isT_LabUnit(res.unit);
                                        const unused = !pt && !isT;
                                        const tModel = isT ? rawModelAtLab(sim, res) : null;
                                        const cmp = pt ? { pred: pt.pred, pct: Math.round((pt.ratio - 1) * 100) } : tModel != null ? { pred: tModel, pct: Math.round((labInModelUnit(res) / tModel - 1) * 100) } : null;
                                        const pct = cmp?.pct ?? 0;
                                        const timing = labDoseContext(res, doses);
                                        const since = timing ? (timing.hoursBefore < 48 ? ht('lab.hours', { n: trim1(timing.hoursBefore) }) : ht('lab.days', { n: trim1(timing.hoursBefore / 24) })) : '';
                                        return (
                                            <div key={res.id} className="border-b-(length:--hairline) border-[var(--border)] last:border-b-0">
                                                <button
                                                    type="button"
                                                    aria-expanded={isEditing}
                                                    className={`w-[calc(100%+1rem)] py-3.5 flex items-start gap-3 text-start cursor-pointer -mx-2 px-2 rounded-md hover:bg-[var(--surface-hover)] ${isEditing ? 'bg-[var(--surface-hover)]' : ''}`}
                                                    onClick={() => toggle(res.id)}
                                                >
                                                    <span className={`mt-[7px] w-1.5 h-1.5 rounded-full shrink-0 ${unused ? 'bg-[var(--border-strong)]' : 'bg-[var(--accent)]'}`} />
                                                    <span className="flex-1 min-w-0">
                                                        <span className="flex items-center justify-between mb-1">
                                                            <span className="text-sm">
                                                                <span className={`font-medium tabular-nums ${on}`}>
                                                                    {trim(res.concValue)} {unitName(res.unit)}
                                                                </span>
                                                                <span className={muted}>
                                                                    {', '}
                                                                    {ht(isT ? 'label.t' : 'label.e2')}
                                                                </span>
                                                            </span>
                                                            <span className={`text-xs tabular-nums ${muted} shrink-0`}>{clockOf(d)}</span>
                                                        </span>
                                                        <span className="flex items-center justify-between gap-2">
                                                            <span className={`text-xs tabular-nums ${muted}`}>
                                                                {dateOf(d)}
                                                                {timing && `, ${ht('lab.after_dose', { when: since })}`}
                                                            </span>
                                                            {cmp && (
                                                                <span className="flex items-center gap-1.5 text-xs tabular-nums shrink-0">
                                                                    <span className={muted}>
                                                                        {ht('cal.plot.before')} {Math.round(cmp.pred)}
                                                                    </span>
                                                                    <span className="px-1.5 py-0.5 rounded font-medium" style={{ color: 'var(--accent-ink)', background: 'var(--accent-subtle)' }}>
                                                                        {pct === 0 ? '±0%' : ht(pct > 0 ? 'lab.ratio_above' : 'lab.ratio_below', { pct: Math.abs(pct) })}
                                                                    </span>
                                                                </span>
                                                            )}
                                                        </span>
                                                        {unused && <span className={`block text-xs ${muted} mt-1`}>{ht('lab.not_used')}</span>}
                                                    </span>
                                                </button>
                                                <div className="disclosure" data-open={isEditing} {...(isEditing ? {} : { inert: '' })}>
                                                    <div className="disclosure-inner">
                                                        {isEditing && (
                                                            <div className="pb-4 pt-1">
                                                                <LabForm
                                                                    mode={mode}
                                                                    editing={res}
                                                                    onSave={x => {
                                                                        save('labs', x);
                                                                        setOpenRow(null);
                                                                    }}
                                                                    onCancel={() => setOpenRow(null)}
                                                                    onDelete={() => {
                                                                        remove('labs', res.id);
                                                                        setOpenRow(null);
                                                                    }}
                                                                />
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                    <div className="py-2">
                                        <AddButton open={form === 'lab'} onClick={() => setForm(f => (f === 'lab' ? null : 'lab'))}>
                                            {ht('lab.add_title')}
                                        </AddButton>
                                    </div>
                                    {form === 'lab' && (
                                        <div className="pt-3 pb-2 m-appear">
                                            <LabForm
                                                key={mode}
                                                mode={mode}
                                                onSave={l => {
                                                    save('labs', l);
                                                    setForm(null);
                                                }}
                                                onCancel={() => setForm(null)}
                                            />
                                        </div>
                                    )}
                                </div>
                            )}
                            {calibration.points.length > 0 && <HrtCalibrationPlot calibration={calibration} t={ht} />}
                        </section>
                    )}

                    <section className="mb-8" hidden={page !== 'supplies'}>
                        {supplies.length > 0 && (
                            <div className="settings-section">
                                {supplies.map(s => {
                                    const st = supplyStatus(s, doses, regimens, nowH);
                                    const per = packUnitMG(s.pack);
                                    const left = s.pack.kind === 'bulk' ? `${trim(st.remaining)} mg` : `${trim(Math.round((st.remaining / per) * 10) / 10)} ${packName(s.pack.kind)}`;
                                    const days = st.runOutH === null ? null : (st.runOutH - nowH) / 24;
                                    return (
                                        <Row
                                            key={s.id}
                                            title={`${drugName(s.ester)}, ${routeName(s.route)}`}
                                            side={tr('{0} left', { 0: left })}
                                            sub={
                                                days === null
                                                    ? undefined
                                                    : days < 1
                                                      ? tr('Runs out today')
                                                      : tr('Until {0}, {1} days', { 0: dateOf(st.runOutH! * H), 1: Math.floor(days) })
                                            }
                                            open={openRow === s.id}
                                            onToggle={() => toggle(s.id)}
                                        >
                                            <SupplyForm
                                                mode={mode}
                                                editing={s}
                                                onSave={x => {
                                                    save('supplies', x);
                                                    setOpenRow(null);
                                                }}
                                                onCancel={() => setOpenRow(null)}
                                                onDelete={() => {
                                                    remove('supplies', s.id);
                                                    setOpenRow(null);
                                                }}
                                            />
                                        </Row>
                                    );
                                })}
                            </div>
                        )}
                        <div className="mt-2">
                            <AddButton open={form === 'supply'} onClick={() => setForm(f => (f === 'supply' ? null : 'supply'))}>
                                {tr('Add a medicine on hand')}
                            </AddButton>
                        </div>
                        {form === 'supply' && (
                            <div className="pt-3 pb-2 m-appear">
                                <SupplyForm
                                    key={mode}
                                    mode={mode}
                                    onSave={s => {
                                        save('supplies', s);
                                        setForm(null);
                                    }}
                                    onCancel={() => setForm(null)}
                                />
                            </div>
                        )}
                    </section>

                    {page === 'doses' && doses.length === 0 && <p className={`text-sm ${muted}`}>{tr('No doses yet')}</p>}
                    {page === 'doses' && doses.length > 0 && (
                        <section className="mb-8">
                            <h2 className="group-heading mb-1">{doses.length === 1 ? tr('1 dose') : tr('{0} doses', { 0: doses.length })}</h2>
                            {dayGroups.map(g => (
                                <div key={g.key} className="mt-4 first:mt-2">
                                    <p className={`text-xs tabular-nums ${muted}`}>{g.label}</p>
                                    <div className="settings-section">
                                        {g.doses.map(d => (
                                    <Row
                                                key={d.id}
                                                title={`${drugName(d.ester)} ${amountOf(d)}`}
                                                side={clockOf(d.timeH * H)}
                                                icon={routeDoodle(d.route)}
                                                sub={[routeName(d.route), d.route === Route.sublingual ? tierName(d.extras[ExtraKey.sublingualTier] ?? 2) : '', d.route === Route.gel ? siteName(d.extras[ExtraKey.gelSite] ?? 0) : '']
                                                    .filter(Boolean)
                                                    .join(', ')}
                                                open={openRow === d.id}
                                                onToggle={() => toggle(d.id)}
                                            >
                                                <DoseForm
                                                    mode={mode}
                                                    editing={d}
                                                    onSave={x => {
                                                        save('doses', x);
                                                        setOpenRow(null);
                                                    }}
                                                    onCancel={() => setOpenRow(null)}
                                                    onDelete={() => {
                                                        remove('doses', d.id);
                                                        setOpenRow(null);
                                                    }}
                                                />
                                            </Row>
        ))}
                                    </div>
                                </div>
                            ))}
                            {newestFirst.length > 5 && (
                                <button type="button" className="link-button mt-2 text-sm" onClick={() => setShowAll(a => !a)}>
                                    {showAll ? tr('Show fewer') : tr('Show all {0}', { 0: newestFirst.length })}
                                </button>
                            )}
                        </section>
                    )}

                    <section className="mb-8" hidden={page !== 'model'}>
                        <>
                            <div className="flex flex-col gap-5 pb-4">
                                <div>
                                    <span className={label}>{tr('Hormone')}</span>
                                    <Segmented
                                        aria-label={tr('Hormone')}
                                        options={[
                                            { id: 'transfem', label: tr('Estradiol') },
                                            { id: 'transmasc', label: tr('Testosterone') },
                                        ]}
                                        value={mode}
                                        onChange={m => setSettings({ mode: m })}
                                    />
                                </div>
                                <div>
                                    <label className={label} htmlFor="hrt-birth">
                                        {tr('Year of birth')}
                                    </label>
                                    <input
                                        id="hrt-birth"
                                        className="input-base w-32 tabular-nums is-inked"
                                        inputMode="numeric"
                                        placeholder="2000"
                                        defaultValue={settings.birthYear ?? ''}
                                        onBlur={e => {
                                            const y = Number(e.target.value);
                                            setSettings({ birthYear: e.target.value.trim() && y > 1900 && y <= new Date().getFullYear() ? y : null });
                                        }}
                                    />
                                </div>
                                <a href="https://hrt.mahiro.uk" target="_blank" rel="noreferrer" className="link-button inline-flex items-center gap-1 text-sm self-start">
                                    {tr('The same model as Oyama’s HRT Tracker')}
                                    <External size={14} />
                                </a>
                            </div>
                        </>
                    </section>
                </>
            )}
        </div>
    );
}
