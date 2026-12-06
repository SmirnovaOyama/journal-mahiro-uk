import {
    DOSE_MG_MAX,
    EVENT_TIME_H_MAX,
    EVENT_TIME_H_MIN,
    Ester,
    Route,
    isDrugCode,
    isLabAssay,
    normalizeCalibrationMethod,
    type CalibrationHistoryMode,
    type CalibrationMethod,
    type DoseEvent,
    type LabResult,
} from '../hrt/domain';
import { normalizePlanItem, type PlanItem } from '../hrt/plan';
import { normalizeSupply, type Supply } from '../hrt/regimen';

/* HRT, as Oyama's HRT Tracker (hrt.mahiro.uk) keeps it, inside the journal:
   the doses in the Tracker's own shape (DoseEvent, hours since 1970, mg of
   the ester), blood tests, the plan, what's on hand, and the model's
   settings. It goes in the journal's record (lib/journal.ts), so it syncs,
   exports and imports with the rest; a deleted one leaves its id in the
   journal's `gone` like a dose.

   Nothing in this file touches the page or storage, so the merge and the
   cleaning can be tested on their own. */

export type HrtMode = 'transfem' | 'transmasc';

/** When it was logged or last changed, ms; for merging copies. */
type Stamped<T> = T & { at?: number };

export type HrtDose = Stamped<DoseEvent>;
export type HrtLab = Stamped<LabResult>;
export type HrtPlanItem = Stamped<PlanItem>;
export type HrtSupply = Stamped<Supply>;

export interface HrtSettings {
    mode: HrtMode;
    calibration: CalibrationMethod;
    history: CalibrationHistoryMode;
    /** Ages the model's clearance (popPK). null: not given. */
    birthYear: number | null;
    at?: number;
}

export interface HrtData {
    doses: HrtDose[];
    labs: HrtLab[];
    plan: HrtPlanItem[];
    supplies: HrtSupply[];
    settings?: HrtSettings;
}

export const DEFAULT_HRT_SETTINGS: HrtSettings = { mode: 'transfem', calibration: 'ou_kalman', history: 'retrospective', birthYear: null };

export const emptyHrt = (): HrtData => ({ doses: [], labs: [], plan: [], supplies: [] });

/* ── cleaning what's read ───────────────────────────────────────────── */

const MAX = 20000;
const arr = (x: unknown): unknown[] => (Array.isArray(x) ? x.slice(0, MAX) : []);
const stamp = (x: Record<string, unknown>) => {
    const t = Number(x.at ?? x.updatedAt);
    return Number.isFinite(t) && t > 0 ? { at: t } : {};
};
const ROUTES = new Set<string>(Object.values(Route));

export function cleanDose(raw: unknown): HrtDose | null {
    const x = raw as Record<string, unknown>;
    if (!x || typeof x !== 'object' || typeof x.id !== 'string') return null;
    if (!ROUTES.has(String(x.route))) return null;
    const timeH = Number(x.timeH);
    if (!Number.isFinite(timeH) || timeH < EVENT_TIME_H_MIN || timeH > EVENT_TIME_H_MAX) return null;
    const mg = Number(x.doseMG);
    const extras: Record<string, number> = {};
    if (x.extras && typeof x.extras === 'object')
        for (const [k, v] of Object.entries(x.extras as Record<string, unknown>)) if (typeof v === 'number' && Number.isFinite(v)) extras[k] = v;
    return {
        id: x.id,
        route: x.route as Route,
        timeH,
        doseMG: Number.isFinite(mg) ? Math.min(DOSE_MG_MAX, Math.max(0, mg)) : 0,
        ester: isDrugCode(x.ester) ? (x.ester as Ester) : Ester.E2,
        extras,
        ...stamp(x),
    };
}

export function cleanLab(raw: unknown): HrtLab | null {
    const x = raw as Record<string, unknown>;
    if (!x || typeof x !== 'object' || typeof x.id !== 'string') return null;
    const timeH = Number(x.timeH);
    const v = Number(x.concValue);
    if (!Number.isFinite(timeH) || !Number.isFinite(v) || v < 0) return null;
    const unit = x.unit === 'pg/ml' || x.unit === 'pmol/l' || x.unit === 'ng/dl' || x.unit === 'nmol/l' ? x.unit : 'pmol/l';
    return { id: x.id, timeH, concValue: v, unit, ...(isLabAssay(x.assay) ? { assay: x.assay } : {}), ...stamp(x) };
}

function cleanSettings(raw: unknown): HrtSettings | undefined {
    const s = raw as Record<string, unknown>;
    if (!s || typeof s !== 'object') return undefined;
    const by = Number(s.birthYear);
    return {
        mode: s.mode === 'transmasc' ? 'transmasc' : 'transfem',
        calibration: normalizeCalibrationMethod(typeof s.calibration === 'string' ? s.calibration : null),
        history: s.history === 'forward' ? 'forward' : 'retrospective',
        birthYear: s.birthYear != null && Number.isFinite(by) && by > 1900 && by < 2100 ? by : null,
        ...stamp(s),
    };
}

const keep = <T>(xs: unknown[], f: (x: unknown) => T | null): T[] => xs.map(f).filter((x): x is T => x !== null);

export function cleanHrt(raw: unknown): HrtData | undefined {
    const h = raw as Record<string, unknown>;
    if (!h || typeof h !== 'object') return undefined;
    return {
        doses: keep(arr(h.doses), cleanDose).sort(byHour),
        labs: keep(arr(h.labs), cleanLab).sort(byHour),
        plan: keep(arr(h.plan), p => {
            const i = normalizePlanItem(p);
            return i ? { ...i, ...stamp(p as Record<string, unknown>) } : null;
        }),
        supplies: keep(arr(h.supplies), s => {
            const i = normalizeSupply(s);
            return i ? { ...i, ...stamp(s as Record<string, unknown>) } : null;
        }),
        ...(h.settings ? { settings: cleanSettings(h.settings) } : {}),
    };
}

const byHour = (a: { timeH: number; id: string }, b: { timeH: number; id: string }) => a.timeH - b.timeH || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/* ── merging two copies ─────────────────────────────────────────────── */

/** Each id once: the version changed last (the account's on a tie), and none
 *  that either copy deleted. */
export function mergeById<T extends { id: string; at?: number }>(local: T[], remote: T[], gone: Record<string, number>): T[] {
    const byId = new Map<string, T>();
    for (const x of remote) byId.set(x.id, x);
    for (const x of local) {
        const r = byId.get(x.id);
        if (!r || (x.at ?? 0) > (r.at ?? 0)) byId.set(x.id, x);
    }
    return [...byId.values()].filter(x => !(x.id in gone));
}

export function mergeHrt(local: HrtData | undefined, remote: HrtData | undefined, gone: Record<string, number>): HrtData | undefined {
    if (!local && !remote) return undefined;
    const l = local ?? emptyHrt();
    const r = remote ?? emptyHrt();
    const settings = !l.settings ? r.settings : !r.settings ? l.settings : (l.settings.at ?? 0) > (r.settings.at ?? 0) ? l.settings : r.settings;
    return {
        doses: mergeById(l.doses, r.doses, gone).sort(byHour),
        labs: mergeById(l.labs, r.labs, gone).sort(byHour),
        plan: mergeById(l.plan, r.plan, gone),
        supplies: mergeById(l.supplies, r.supplies, gone),
        ...(settings ? { settings } : {}),
    };
}

/* ── a file from the Tracker ────────────────────────────────────────── */

export interface TrackerImport {
    hrt: HrtData;
    /** Body weight in the file, kg, when it gave one. */
    weightKg?: number;
}

/** Reads a file exported from Oyama's HRT Tracker: its records export (v2,
 *  both modes; or v1, one flat list) or its complete backup. Returns null for
 *  anything else, and 'locked' for a file exported with a password: that one
 *  goes through unlockTrackerFile first. */
export function parseTrackerFile(text: string, newId: () => string): TrackerImport | 'locked' | null {
    let raw: Record<string, unknown>;
    try {
        raw = JSON.parse(text);
    } catch {
        return null;
    }
    if (!raw || typeof raw !== 'object') return null;
    if ('ciphertext' in raw || 'encrypted' in raw || ('iv' in raw && 'salt' in raw)) return 'locked';
    const modes: Record<string, unknown>[] = [];
    if (raw.modes && typeof raw.modes === 'object') {
        for (const m of Object.values(raw.modes as Record<string, unknown>)) if (m && typeof m === 'object') modes.push(m as Record<string, unknown>);
    } else if (Array.isArray(raw.events)) modes.push(raw);
    if (!modes.length) return null;

    const withId = (x: unknown) => {
        const o = x as Record<string, unknown>;
        return o && typeof o === 'object' ? { ...o, id: typeof o.id === 'string' ? o.id : newId() } : x;
    };
    const hrt = emptyHrt();
    for (const m of modes) {
        hrt.doses.push(...keep(arr(m.events).map(withId), cleanDose));
        hrt.labs.push(...keep(arr(m.labResults).map(withId), cleanLab));
        hrt.plan.push(...keep(arr(m.plan), p => normalizePlanItem(p)));
        hrt.supplies.push(...keep(arr(m.supplies), s => normalizeSupply(s)));
    }
    hrt.doses.sort(byHour);
    hrt.labs.sort(byHour);
    const cal = raw.calibration as Record<string, unknown> | undefined;
    const by = Number(raw.birthYear);
    hrt.settings = {
        mode: raw.mode === 'transmasc' ? 'transmasc' : 'transfem',
        calibration: normalizeCalibrationMethod(typeof cal?.method === 'string' ? cal.method : null),
        history: cal?.historyMode === 'forward' ? 'forward' : 'retrospective',
        birthYear: Number.isFinite(by) && by > 1900 && by < 2100 ? by : null,
    };
    const w = Number(raw.weight);
    return { hrt, ...(Number.isFinite(w) && w >= 20 && w <= 400 ? { weightKg: w } : {}) };
}

/** Adds what a file brought to what's here, leaving out what's already
 *  here: the same drug by the same route in the same minute, a test at the
 *  same minute with the same value, a plan item or supply with an id already
 *  kept. Ids that were deleted here come in new, or the deletion would win
 *  again at the next sync. */
export function mergeTrackerImport(
    into: HrtData | undefined,
    from: HrtData,
    gone: Record<string, number>,
    newId: () => string,
    t = Date.now(),
): { next: HrtData; added: number } {
    const base = into ?? emptyHrt();
    const fresh = <T extends { id: string }>(x: T, ids: Set<string>): T => {
        const id = ids.has(x.id) || x.id in gone ? newId() : x.id;
        ids.add(id);
        return { ...x, id, at: t };
    };
    let added = 0;
    const doseKey = (d: DoseEvent) => `${d.route}|${d.ester}|${Math.round(d.timeH * 60)}|${d.doseMG}`;
    const seenD = new Set(base.doses.map(doseKey));
    const idsD = new Set(base.doses.map(d => d.id));
    const doses = [...base.doses];
    for (const d of from.doses) {
        if (seenD.has(doseKey(d))) continue;
        seenD.add(doseKey(d));
        doses.push(fresh(d, idsD));
        added++;
    }
    const labKey = (l: LabResult) => `${Math.round(l.timeH * 60)}|${l.concValue}|${l.unit}`;
    const seenL = new Set(base.labs.map(labKey));
    const idsL = new Set(base.labs.map(l => l.id));
    const labs = [...base.labs];
    for (const l of from.labs) {
        if (seenL.has(labKey(l))) continue;
        seenL.add(labKey(l));
        labs.push(fresh(l, idsL));
        added++;
    }
    const idsP = new Set(base.plan.map(p => p.id));
    const plan = [...base.plan];
    for (const p of from.plan) if (!idsP.has(p.id)) (plan.push(fresh(p, idsP)), added++);
    const idsS = new Set(base.supplies.map(s => s.id));
    const supplies = [...base.supplies];
    for (const s of from.supplies) if (!idsS.has(s.id)) (supplies.push(fresh(s, idsS)), added++);
    return {
        next: {
            doses: doses.sort(byHour),
            labs: labs.sort(byHour),
            plan,
            supplies,
            settings: base.settings ?? (from.settings ? { ...from.settings, at: t } : undefined),
        },
        added,
    };
}

const fromB64 = (b64: string) => Uint8Array.from(atob(b64), c => c.charCodeAt(0));

/** Opens a Tracker export locked with a password (PBKDF2-SHA256 into AES-GCM,
 *  as the Tracker's src/domain/crypto.ts writes it), giving the text inside,
 *  or null when the password is wrong or the file isn't one. */
export async function unlockTrackerFile(text: string, password: string): Promise<string | null> {
    try {
        const bundle = JSON.parse(text) as { iv: string; salt: string; data: string; iter?: unknown };
        // The count is the file's to state, so it is held to what the Tracker has ever written.
        const iter = typeof bundle.iter === 'number' && Number.isSafeInteger(bundle.iter) && bundle.iter >= 100000 && bundle.iter <= 1000000 ? bundle.iter : 100000;
        const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
        const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: fromB64(bundle.salt), iterations: iter }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
        const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(bundle.iv) }, key, fromB64(bundle.data));
        return new TextDecoder().decode(plain);
    } catch {
        return null;
    }
}

/** The Tracker also writes an export packed small, as {"c": gzip in base64}.
 *  Gives the text inside one, and any other text back as it is. Stops at
 *  32 MB unpacked, well past any real export. */
export async function unpackTrackerFile(text: string): Promise<string> {
    try {
        const raw = JSON.parse(text) as { c?: unknown };
        if (!raw || typeof raw.c !== 'string' || typeof DecompressionStream === 'undefined') return text;
        const reader = new Blob([fromB64(raw.c)]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
        const parts: Uint8Array[] = [];
        let size = 0;
        for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            size += value.length;
            if (size > 32 * 1024 * 1024) {
                await reader.cancel();
                return text;
            }
            parts.push(value);
        }
        return await new Blob(parts).text();
    } catch {
        return text;
    }
}
