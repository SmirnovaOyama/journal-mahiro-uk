import { useSyncExternalStore } from 'react';
import { applyMerged, cleanJournal, emptyJournal, getJournal, onLocalChange, syncMerge, type JournalData } from './journal';
import {
    applySavedLog,
    applyWeight,
    getSavedLog,
    getWeight,
    mergeSaved,
    mergeWeight,
    onSavedChange,
    onWeightChange,
    type BodyWeight,
    type SavedLog,
} from './store';
import {
    b64url,
    forgetKeys,
    keepKey,
    keptKey,
    nameKey,
    newJournalKey,
    newRecoveryCode,
    passkeyKek,
    passwordKeys,
    PASSKEY_SALT,
    recoveryKeys,
    seal,
    unb64url,
    unseal,
    unwrap,
    wrap,
    type Keys,
    type Wrapped,
} from './keys';
import { tr } from './i18n';
import { kv } from './kv';
import { applyPerson, cleanPerson, getPerson, mergePerson, onPersonChange, personIsEmpty, type Person } from './person';

/* An account, which is optional: a username and a password, and with them
   the journal and the saved list kept the same on every device signed in.

   The account holds one copy, encrypted here first (lib/keys.ts), with a
   version number. To sync, a device fetches the copy if it has changed since
   it last looked, merges it with its own (syncMerge, mergeSaved), and if that
   adds anything, writes it back as made from that version. Another device
   writing first turns the write away, and it goes round again. Syncing
   happens on its own: a moment after a change, when the page comes back
   into view, and every two minutes while it's open. */

export interface User {
    id: string;
    username: string;
    /** When the account was made, ms. */
    created: number;
    /** The site's admin. */
    admin?: boolean;
}

interface Stored {
    token: string;
    user: User;
    /** The version of the account's copy this device last merged. */
    base: number;
    /** Changes made here that the account hasn't got yet. */
    dirty: boolean;
    /** When it last synced, ms. */
    synced: number | null;
}

export type SyncStatus =
    /** Not signed in. */
    | 'off'
    /** Signed in, but this device has lost the journal key: the password brings it back. */
    | 'locked'
    | 'waiting'
    | 'syncing'
    | 'synced'
    | 'offline'
    | 'error';

export interface AccountState {
    account: Stored | null;
    status: SyncStatus;
    /** Why, when it's 'error' or 'offline'; or, signed out by the server, a note saying so. */
    error: string | null;
}

const KEY = 'journal.account.v1';
/** Why this device was signed out, until it's read: kept, so it's still
 *  there when the page is next opened. */
const NOTE = 'journal.account.note.v1';

function readNote(): string | null {
    return kv.get(NOTE);
}

function writeNote(note: string | null) {
    // Where storage is off, it's shown for this visit only.
    kv.set(NOTE, note || null);
}

function readStored(): Stored | null {
    try {
        const s = JSON.parse(kv.get(KEY) ?? 'null') as Stored | null;
        return s && typeof s.token === 'string' && s.user && typeof s.user.id === 'string' ? s : null;
    } catch {
        return null;
    }
}

function writeStored(s: Stored | null) {
    // Where storage is off, it's kept in memory for this visit.
    kv.set(KEY, s ? JSON.stringify(s) : null);
}

const first = readStored();
let state: AccountState = { account: first, status: first ? 'waiting' : 'off', error: first ? null : readNote() };
const subs = new Set<() => void>();

function set(patch: Partial<AccountState>) {
    state = { ...state, ...patch };
    subs.forEach(f => f());
}

/** Moves the stored account on, from what's stored now: another tab may
 *  have moved it on first. */
function update(patch: Partial<Stored>) {
    const cur = readStored() ?? state.account;
    if (!cur) return;
    const next = { ...cur, ...patch };
    writeStored(next);
    set({ account: next });
}

const subscribe = (f: () => void) => {
    subs.add(f);
    return () => {
        subs.delete(f);
    };
};

export function useAccount(): AccountState {
    return useSyncExternalStore(subscribe, () => state);
}

export const accountState = () => state;

/* ── the server ─────────────────────────────────────────────────────── */

export class ApiError extends Error {
    constructor(
        public code: string,
        message: string,
        public status = 0,
        public body: Record<string, unknown> = {},
    ) {
        super(message);
    }
}

async function api<T>(path: string, init: { method?: string; body?: unknown; signedIn?: boolean } = {}): Promise<T> {
    const signedIn = init.signedIn !== false;
    const token = state.account?.token;
    const headers: Record<string, string> = {};
    if (init.body !== undefined) headers['content-type'] = 'application/json';
    if (signedIn && token) headers.authorization = `Bearer ${token}`;
    let res: Response;
    try {
        res = await fetch(path, {
            method: init.method ?? 'GET',
            headers,
            body: init.body === undefined ? undefined : JSON.stringify(init.body),
            cache: 'no-store',
        });
    } catch {
        throw new ApiError('OFFLINE', navigator.onLine === false ? tr('No internet connection.') : tr('Couldn’t connect to the server.'));
    }
    if (res.status === 204) return undefined as T;
    if (!(res.headers.get('content-type') ?? '').includes('application/json'))
        throw new ApiError('UNAVAILABLE', tr('Accounts aren’t available here.'), res.status);
    let body: Record<string, unknown> = {};
    try {
        body = await res.json();
    } catch {
        /* an empty answer */
    }
    if (!res.ok) {
        const err = new ApiError(String(body.error ?? `HTTP_${res.status}`), serverSays(String(body.message ?? tr('An error occurred. Please try again.'))), res.status, body);
        if (err.code === 'SIGNED_OUT' && signedIn && token && token === state.account?.token) void lostSession();
        throw err;
    }
    return body as T;
}

/** What the server said, in the reader's language. Its messages are written
 *  in English (worker/api.ts); one of them carries a number. */
function serverSays(message: string): string {
    const locked = message.match(/^Too many wrong tries for this account\. Try again in (\d+) min\.$/);
    return locked ? tr('Too many incorrect attempts. Please try again in {0} min.', { 0: locked[1] }) : tr(message);
}

/** The server no longer knows this device (signed out elsewhere, or by a
 *  new password). The journal stays; it just stops syncing. */
async function lostSession() {
    const note = tr('This device was signed out of your account. Your journal is still here: sign in again to keep it in sync.');
    await forgetKeys();
    writeStored(null);
    writeNote(note);
    set({ account: null, status: 'off', error: note });
}

function need(): Stored {
    const a = state.account;
    if (!a) throw new ApiError('SIGNED_OUT', tr('Please sign in first.'));
    return a;
}

const wrongPassword = (current = false) => new ApiError('WRONG_PASSWORD', current ? tr('Incorrect current password.') : tr('Incorrect password.'), 403);

/* ── signing up, in and out ─────────────────────────────────────────── */

/* The keys a password makes take a second to make. Signing in with two-step
   sign-in asks twice (the password, then the code), so the last ones made
   are kept for the second ask, in memory only, and dropped once signed in. */
let made: { who: string; keys: Keys } | null = null;

async function keysFor(username: string, password: string): Promise<Keys> {
    const who = `${nameKey(username)}\n${password}`;
    if (made?.who === who) return made.keys;
    const keys = await passwordKeys(username, password);
    made = { who, keys };
    return keys;
}

async function begin(token: string, user: User, key: CryptoKey) {
    await forgetKeys();
    await keepKey(user.id, key);
    const s: Stored = { token, user, base: 0, dirty: true, synced: null };
    writeStored(s);
    writeNote(null);
    set({ account: s, status: 'waiting', error: null });
    void syncNow();
}

/** Makes an account and signs in to it. Returns its recovery key, which
 *  is shown once and kept nowhere. */
export async function signUp(username: string, password: string): Promise<string> {
    const pk = await passwordKeys(username, password);
    const journalKey = await newJournalKey();
    const code = newRecoveryCode();
    const rk = (await recoveryKeys(code))!;
    const [key, recoveryKey] = await Promise.all([wrap(journalKey, pk.kek), wrap(journalKey, rk.kek)]);
    const res = await api<{ token: string; user: User }>('/api/signup', {
        method: 'POST',
        signedIn: false,
        body: { username: username.trim(), auth: pk.auth, key, recovery: { auth: rk.auth, key: recoveryKey } },
    });
    await begin(res.token, res.user, await unwrap(key, pk.kek));
    return code;
}

/** Signs in. With two-step sign-in on, the first try (no code) is turned
 *  away with CODE_REQUIRED, and the form asks for the code. */
export async function signIn(username: string, password: string, code?: string): Promise<void> {
    const pk = await keysFor(username, password);
    const res = await api<{ token: string; user: User; key: Wrapped }>('/api/login', {
        method: 'POST',
        signedIn: false,
        body: { username: username.trim(), auth: pk.auth, ...(code ? { code: code.trim() } : {}) },
    });
    made = null;
    let key: CryptoKey;
    try {
        key = await unwrap(res.key, pk.kek);
    } catch {
        throw new ApiError('KEY', tr('Signed in, but couldn’t unlock your journal. Please try again.'));
    }
    await begin(res.token, res.user, key);
}

/** Brings back a journal key this device lost (its storage was cleared). */
export async function unlock(password: string): Promise<void> {
    const a = need();
    const [pk, info] = await Promise.all([passwordKeys(a.user.username, password), api<{ key: Wrapped }>('/api/account')]);
    let key: CryptoKey;
    try {
        key = await unwrap(info.key, pk.kek);
    } catch {
        throw wrongPassword();
    }
    await keepKey(a.user.id, key);
    set({ status: 'waiting', error: null });
    void syncNow();
}

/** Signs this device out. The account keeps its copy either way; `keepHere`
 *  says whether this browser keeps its own. */
export async function signOut(keepHere: boolean): Promise<void> {
    try {
        await api('/api/logout', { method: 'POST' });
    } catch {
        /* signed out here whatever the server says */
    }
    await forgetKeys();
    made = null;
    writeStored(null);
    set({ account: null, status: 'off', error: null });
    if (!keepHere) {
        applyMerged(emptyJournal());
        applySavedLog({});
        applyWeight(null);
    }
}

/** The journal key, readable for a moment, from the password: for wrapping it again. */
async function journalKeyFrom(password: string, current = false) {
    const a = need();
    const [pk, info] = await Promise.all([passwordKeys(a.user.username, password), api<{ key: Wrapped }>('/api/account')]);
    try {
        return { pk, key: await unwrap(info.key, pk.kek, true) };
    } catch {
        throw wrongPassword(current);
    }
}

/** A new password. Every other device is signed out; this one stays in. */
export async function changePassword(current: string, next: string): Promise<void> {
    const a = need();
    const [{ pk, key }, nk] = await Promise.all([journalKeyFrom(current, true), passwordKeys(a.user.username, next)]);
    await api('/api/password', { method: 'POST', body: { auth: pk.auth, newAuth: nk.auth, key: await wrap(key, nk.kek) } });
}

/** A new recovery key in place of the old one, which stops working. */
export async function newRecoveryKey(password: string): Promise<string> {
    const { pk, key } = await journalKeyFrom(password);
    const code = newRecoveryCode();
    const rk = (await recoveryKeys(code))!;
    await api('/api/recovery', { method: 'POST', body: { auth: pk.auth, recovery: { auth: rk.auth, key: await wrap(key, rk.kek) } } });
    return code;
}

/** A forgotten password: the recovery key sets a new one and signs in.
 *  Returns a new recovery key; the one used stops working. */
export async function recover(username: string, code: string, password: string, otp?: string): Promise<string> {
    const rk = await recoveryKeys(code);
    if (!rk) throw new ApiError('BAD_CODE', tr('A recovery key is 32 letters and digits.'));
    const start = await api<{ key: Wrapped; ticket: string }>('/api/recover/start', {
        method: 'POST',
        signedIn: false,
        body: { username: username.trim(), recoveryAuth: rk.auth, ...(otp ? { code: otp.trim() } : {}) },
    });
    let journalKey: CryptoKey;
    try {
        journalKey = await unwrap(start.key, rk.kek, true);
    } catch {
        throw new ApiError('INVALID_RECOVERY', tr('That username and recovery key don’t match.'));
    }
    const pk = await passwordKeys(username, password);
    const next = newRecoveryCode();
    const nk = (await recoveryKeys(next))!;
    const [key, recoveryKey] = await Promise.all([wrap(journalKey, pk.kek), wrap(journalKey, nk.kek)]);
    const res = await api<{ token: string; user: User }>('/api/recover/finish', {
        method: 'POST',
        signedIn: false,
        body: { username: username.trim(), recoveryAuth: rk.auth, ticket: start.ticket, auth: pk.auth, key, recovery: { auth: nk.auth, key: recoveryKey } },
    });
    await begin(res.token, res.user, await unwrap(key, pk.kek));
    return next;
}

/** Deletes the account and its copy. The journal on this device stays. */
export async function deleteAccount(password: string): Promise<void> {
    const a = need();
    const pk = await passwordKeys(a.user.username, password);
    await api('/api/account', { method: 'DELETE', body: { auth: pk.auth } });
    await forgetKeys();
    writeStored(null);
    set({ account: null, status: 'off', error: null });
}

export interface DeviceSession {
    id: string;
    device: string;
    created: number;
    used: number;
    current: boolean;
}

export interface Passkey {
    id: string;
    /** What it's kept in ("iCloud Keychain"), or the browser it was made in. */
    name: string;
    created: number;
    used: number | null;
}

export interface AccountInfo {
    user: User;
    sessions: DeviceSession[];
    vault: { version: number; size: number; updated: number } | null;
    twoFactor: { on: boolean; backupCodes: number };
    passkeys: Passkey[];
}

export const fetchAccount = () => api<AccountInfo>('/api/account');
export const signOutDevice = (id: string) => api<void>(`/api/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const signOutOtherDevices = () => api<void>('/api/sessions', { method: 'DELETE' });

/* ── passkeys ───────────────────────────────────────────────────────── */

/* A passkey signs in without the password, and opens the journal too. The
   server only checks its signature (worker/webauthn.ts); the journal key is
   wrapped here by a secret the passkey works out on the device for this
   site (WebAuthn's PRF extension), which is never sent anywhere. A passkey
   that can't work one out (some older devices and password managers) can't
   open an encrypted journal, so it isn't added. */

type PrfOutputs = { enabled?: boolean; results?: { first?: ArrayBuffer } };
const prfOf = (c: PublicKeyCredential) => (c.getClientExtensionResults() as { prf?: PrfOutputs }).prf;
const prfAsk = { prf: { eval: { first: PASSKEY_SALT } } } as AuthenticationExtensionsClientInputs;
const bytes = (b: ArrayBuffer) => b64url(new Uint8Array(b));

/** Whether this browser can use passkeys at all, and isn't known to be
 *  unable to work out their secret. */
export async function passkeysHere(): Promise<boolean> {
    if (typeof PublicKeyCredential === 'undefined' || !navigator.credentials) return false;
    const pkc = PublicKeyCredential as unknown as { getClientCapabilities?: () => Promise<Record<string, boolean>> };
    try {
        const caps = await pkc.getClientCapabilities?.();
        if (caps && caps['extension:prf'] === false) return false;
    } catch {
        /* can't tell: try */
    }
    return true;
}

/** Whether the browser can offer passkeys in the username field's own list. */
export async function passkeyAutofill(): Promise<boolean> {
    try {
        return (await passkeysHere()) && !!(await PublicKeyCredential.isConditionalMediationAvailable?.());
    } catch {
        return false;
    }
}

/** Tells the browser's passkey list that one is no use here, where it
 *  listens, so it stops being offered. */
function forgetPasskeyHere(rpId: string, id: string) {
    const pkc = PublicKeyCredential as unknown as { signalUnknownCredential?: (o: { rpId: string; credentialId: string }) => Promise<void> };
    void pkc.signalUnknownCredential?.({ rpId, credentialId: id }).catch(() => {});
}

/** What a passkey said when the person cancelled, or the browser refused. */
function passkeyProblem(e: unknown): ApiError {
    if (e instanceof ApiError) return e;
    const name = (e as { name?: string })?.name;
    if (name === 'AbortError' || name === 'NotAllowedError') return new ApiError('CANCELLED', '');
    if (name === 'InvalidStateError') return new ApiError('PASSKEY_TAKEN', tr('A passkey for this account is already on this device.'));
    if (name === 'SecurityError') return new ApiError('NO_PASSKEYS', tr('Passkeys aren’t available at this address.'));
    return new ApiError('PASSKEY_FAILED', tr('That passkey didn’t work. Please try again, or sign in with your password.'));
}

const noSecret = () =>
    new ApiError('NO_PRF', tr('This passkey can’t unlock an encrypted journal, so it can’t be used here. Try another password manager or device, or use your password.'));

/** Adds a passkey to the account, made on this device (or a phone nearby).
 *  The password is asked again: it's what vouches for the passkey. */
export async function addPasskey(password: string): Promise<Passkey> {
    const a = need();
    // The password is checked here first, so no passkey is made for nothing.
    const { pk, key } = await journalKeyFrom(password);
    const opts = await api<{ challenge: string; rpId: string; userId: string; exclude: string[]; algorithms: number[] }>('/api/passkeys/challenge', {
        method: 'POST',
        body: {},
    });
    let cred: PublicKeyCredential;
    try {
        cred = (await navigator.credentials.create({
            publicKey: {
                challenge: unb64url(opts.challenge) as BufferSource,
                rp: { id: opts.rpId, name: 'Oyama Journal' },
                user: { id: unb64url(opts.userId) as BufferSource, name: a.user.username, displayName: a.user.username },
                pubKeyCredParams: opts.algorithms.map(alg => ({ type: 'public-key' as const, alg })),
                authenticatorSelection: { residentKey: 'required', requireResidentKey: true, userVerification: 'required' },
                excludeCredentials: opts.exclude.map(id => ({ type: 'public-key' as const, id: unb64url(id) as BufferSource })),
                attestation: 'none',
                timeout: 180_000,
                extensions: prfAsk,
            },
        })) as PublicKeyCredential;
    } catch (e) {
        throw passkeyProblem(e);
    }
    const id = bytes(cred.rawId);
    const forget = () => forgetPasskeyHere(opts.rpId, id);
    // Some give the secret as the passkey is made; others only say they can,
    // and are asked for it once more.
    let secret = prfOf(cred)?.results?.first;
    if (!secret && prfOf(cred)?.enabled !== false) {
        try {
            const again = (await navigator.credentials.get({
                publicKey: {
                    challenge: globalThis.crypto.getRandomValues(new Uint8Array(32)),
                    rpId: opts.rpId,
                    allowCredentials: [{ type: 'public-key', id: cred.rawId }],
                    userVerification: 'required',
                    timeout: 180_000,
                    extensions: prfAsk,
                },
            })) as PublicKeyCredential;
            secret = prfOf(again)?.results?.first;
        } catch (e) {
            forget();
            throw passkeyProblem(e);
        }
    }
    if (!secret) {
        forget();
        throw noSecret();
    }
    const res = cred.response as AuthenticatorAttestationResponse;
    try {
        const r = await api<{ passkey: Passkey }>('/api/passkeys', {
            method: 'POST',
            body: {
                auth: pk.auth,
                clientDataJSON: bytes(res.clientDataJSON),
                attestationObject: bytes(res.attestationObject),
                key: await wrap(key, await passkeyKek(secret)),
            },
        });
        return r.passkey;
    } catch (e) {
        forget();
        throw e;
    }
}

export const removePasskey = (id: string) => api<void>(`/api/passkeys/${encodeURIComponent(id)}`, { method: 'DELETE' });

/** Signs in with a passkey. `signal` ends a wait in the username field's
 *  list (`autofill`) when the person goes on another way. */
export async function signInWithPasskey(opts: { autofill?: boolean; signal?: AbortSignal } = {}): Promise<void> {
    const { challenge, rpId } = await api<{ challenge: string; rpId: string }>('/api/passkey/challenge', { method: 'POST', signedIn: false, body: {} });
    let cred: PublicKeyCredential;
    try {
        cred = (await navigator.credentials.get({
            ...(opts.autofill ? { mediation: 'conditional' as CredentialMediationRequirement } : {}),
            signal: opts.signal,
            publicKey: {
                challenge: unb64url(challenge) as BufferSource,
                rpId,
                allowCredentials: [],
                userVerification: 'required',
                timeout: 180_000,
                extensions: prfAsk,
            },
        })) as PublicKeyCredential;
    } catch (e) {
        throw passkeyProblem(e);
    }
    const secret = prfOf(cred)?.results?.first;
    if (!secret) throw noSecret();
    const res = cred.response as AuthenticatorAssertionResponse;
    const id = bytes(cred.rawId);
    let signed: { token: string; user: User; key: Wrapped };
    try {
        signed = await api('/api/passkey/sign-in', {
            method: 'POST',
            signedIn: false,
            body: {
                id,
                clientDataJSON: bytes(res.clientDataJSON),
                authenticatorData: bytes(res.authenticatorData),
                signature: bytes(res.signature),
                userHandle: res.userHandle ? bytes(res.userHandle) : null,
            },
        });
    } catch (e) {
        if (e instanceof ApiError && e.code === 'PASSKEY_UNKNOWN') forgetPasskeyHere(rpId, id);
        throw e;
    }
    let key: CryptoKey;
    try {
        key = await unwrap(signed.key, await passkeyKek(secret));
    } catch {
        throw new ApiError('KEY', tr('Signed in, but couldn’t unlock your journal. Please try again.'));
    }
    made = null;
    await begin(signed.token, signed.user, key);
}

/** Brings back a journal key this device lost, with a passkey instead of
 *  the password. */
export async function unlockWithPasskey(): Promise<void> {
    const a = need();
    const info = await api<{ passkeys: (Passkey & { key: Wrapped })[]; passkeyRp: string | null }>('/api/account');
    if (!info.passkeys.length) throw new ApiError('NO_PASSKEYS', tr('This account has no passkeys yet.'));
    const rpId = info.passkeyRp;
    if (!rpId) throw new ApiError('NO_PASSKEYS', tr('Passkeys aren’t available at this address.'));
    let cred: PublicKeyCredential;
    try {
        // Nothing is sent to the server: the passkey only works out its secret.
        cred = (await navigator.credentials.get({
            publicKey: {
                challenge: globalThis.crypto.getRandomValues(new Uint8Array(32)),
                rpId,
                allowCredentials: info.passkeys.map(p => ({ type: 'public-key' as const, id: unb64url(p.id) as BufferSource })),
                userVerification: 'required',
                timeout: 180_000,
                extensions: prfAsk,
            },
        })) as PublicKeyCredential;
    } catch (e) {
        throw passkeyProblem(e);
    }
    const secret = prfOf(cred)?.results?.first;
    const mine = info.passkeys.find(p => p.id === bytes(cred.rawId));
    if (!secret || !mine) throw noSecret();
    let key: CryptoKey;
    try {
        key = await unwrap(mine.key, await passkeyKek(secret));
    } catch {
        throw noSecret();
    }
    await keepKey(a.user.id, key);
    set({ status: 'waiting', error: null });
    void syncNow();
}

/* ── two-step sign-in ───────────────────────────────────────────────── */

/** A new secret for an authenticator app, as text and as an otpauth:// link
 *  (what the QR code holds). Nothing changes until it's turned on. */
export const setupTwoFactor = () => api<{ secret: string; uri: string }>('/api/2fa/setup', { method: 'POST', body: {} });

async function withPassword<T>(path: string, password: string, code: string): Promise<T> {
    const a = need();
    const pk = await passwordKeys(a.user.username, password);
    return api<T>(path, { method: 'POST', body: { auth: pk.auth, code: code.trim() } });
}

/** Turns it on with the first code from the app; returns ten backup codes. */
export const enableTwoFactor = (password: string, code: string) =>
    withPassword<{ backupCodes: string[] }>('/api/2fa/enable', password, code).then(r => r.backupCodes);
export const disableTwoFactor = (password: string, code: string) => withPassword<void>('/api/2fa/disable', password, code);
/** Ten new backup codes; the old ones stop working. */
export const renewBackupCodes = (password: string, code: string) =>
    withPassword<{ backupCodes: string[] }>('/api/2fa/backup-codes', password, code).then(r => r.backupCodes);

/** The account as the server has it now (an admin's flag, say), kept. */
export function refreshUser(user: User) {
    const a = state.account;
    if (!a || a.user.id !== user.id) return;
    if (a.user.username !== user.username || !!a.user.admin !== !!user.admin) update({ user });
}

/* ── the admin's ────────────────────────────────────────────────────── */

export interface AdminStats {
    accounts: number;
    newWeek: number;
    activeWeek: number;
    devices: number;
    copies: number;
    bytes: number;
    locked: number;
    twoFactor: number;
    deletedSelf: number;
    deletedAdmin: number;
    /** Sign-ups a day ("2026-11-25", UTC), for the last 30 days. */
    signups: { day: string; n: number }[];
    now: number;
}

export interface AdminUser {
    id: string;
    username: string;
    created: number;
    seen: number | null;
    devices: number;
    copy: { version: number; size: number; updated: number } | null;
    /** Seconds left on a lock from wrong passwords. */
    locked: number;
    misses: number;
    twoFactor: boolean;
    admin: boolean;
}

export const adminStats = () => api<AdminStats>('/api/admin/stats');
export const adminUsers = (q = '') => api<{ users: AdminUser[] }>(`/api/admin/users${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`).then(r => r.users);
export const adminSignOut = (id: string) => api<void>(`/api/admin/users/${id}/sign-out`, { method: 'POST' });
export const adminUnlock = (id: string) => api<void>(`/api/admin/users/${id}/unlock`, { method: 'POST' });

/** Turns another account's two-step sign-in off, with the admin's password again. */
export async function adminTwoFactorOff(id: string, password: string): Promise<void> {
    const a = need();
    const pk = await passwordKeys(a.user.username, password);
    await api<void>(`/api/admin/users/${id}/2fa`, { method: 'DELETE', body: { auth: pk.auth } });
}

/** Deletes another account, with the admin's own password again. */
export async function adminDelete(id: string, password: string): Promise<void> {
    const a = need();
    const pk = await passwordKeys(a.user.username, password);
    await api<void>(`/api/admin/users/${id}`, { method: 'DELETE', body: { auth: pk.auth } });
}

/** Clears a note left by being signed out. */
export function dismissNote() {
    writeNote(null);
    if (!state.account) set({ error: null });
}

/* ── syncing ────────────────────────────────────────────────────────── */

interface Vault {
    v: 1;
    journal: JournalData;
    saved: SavedLog;
    /** What goes with the person: the body weight, and the medicines,
     *  limits and products (lib/person.ts). */
    prefs?: { weight?: BodyWeight; person?: Person };
}

function readVault(text: string): Vault {
    const raw = JSON.parse(text) as Partial<Vault>;
    const saved = raw.saved && typeof raw.saved === 'object' && !Array.isArray(raw.saved) ? raw.saved : {};
    const w = raw.prefs?.weight;
    const weight = w && typeof w === 'object' && typeof w.at === 'number' ? w : undefined;
    const person = raw.prefs?.person ? cleanPerson(raw.prefs.person) : null;
    return { v: 1, journal: cleanJournal(raw.journal), saved, ...prefsWith(weight ?? null, person) };
}

/** A vault's prefs with the weight and the person in, or none at all, so a
 *  copy without either stays exactly as it was. */
function prefsWith(weight: BodyWeight | null, person: Person | null) {
    const p = person && !personIsEmpty(person) ? person : null;
    return weight || p ? { prefs: { ...(weight ? { weight } : {}), ...(p ? { person: p } : {}) } } : {};
}

/** JSON with every object's keys in order, to tell whether two copies are alike. */
function canonical(v: unknown): string {
    if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
    if (v && typeof v === 'object') {
        const o = v as Record<string, unknown>;
        return `{${Object.keys(o)
            .filter(k => o[k] !== undefined)
            .sort()
            .map(k => `${JSON.stringify(k)}:${canonical(o[k])}`)
            .join(',')}}`;
    }
    return JSON.stringify(v) ?? 'null';
}

/** The largest copy the account takes (as stored, encrypted). */
const MAX_SEALED = 1_500_000;

let running: Promise<void> | null = null;
let again = false;
/** Changes made on this device since the page opened. */
let changes = 0;
let timer = 0;
let failures = 0;

/** Syncs now, or once more after the sync already running. */
export function syncNow(): Promise<void> {
    if (running) {
        again = true;
        return running;
    }
    running = (async () => {
        try {
            do {
                again = false;
                await oneAtATime(syncOnce);
            } while (again);
        } finally {
            running = null;
        }
    })();
    return running;
}

/** One sync at a time across this browser's tabs, where it can tell. */
async function oneAtATime(f: () => Promise<void>) {
    const locks = navigator.locks;
    if (locks?.request) await locks.request('oyama-journal-sync', f);
    else await f();
}

function schedule(ms: number) {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => void syncNow(), ms);
}

/** Puts the merged copy in here, merged again with anything changed while
 *  it was on its way. */
function apply(m: Vault, j0: JournalData, s0: SavedLog) {
    const j = getJournal();
    const s = getSavedLog();
    const journal = j === j0 ? m.journal : syncMerge(j, m.journal);
    const saved = s === s0 ? m.saved : mergeSaved(s, m.saved);
    if (canonical(journal) !== canonical(j)) applyMerged(journal);
    if (canonical(saved) !== canonical(s)) applySavedLog(saved);
    const w = getWeight();
    const weight = mergeWeight(w, m.prefs?.weight);
    if (canonical(weight) !== canonical(w)) applyWeight(weight);
    const p = getPerson();
    const person = mergePerson(p, m.prefs?.person);
    if (canonical(person) !== canonical(p)) applyPerson(person);
}

async function syncOnce() {
    const a = readStored();
    if (!a) {
        if (state.account) set({ account: null, status: 'off' });
        return;
    }
    if (a.token !== state.account?.token) set({ account: a });
    const key = await keptKey(a.user.id);
    if (!key) {
        set({ status: 'locked', error: null });
        return;
    }
    set({ status: 'syncing', error: null });
    const gen = changes;
    const finish = (version: number) => {
        const clean = changes === gen;
        update({ base: version, synced: Date.now(), ...(clean ? { dirty: false } : {}) });
        failures = 0;
        set({ status: 'synced', error: null });
        if (!clean) schedule(800);
    };

    try {
        for (let tries = 0; tries < 4; tries++) {
            const cur = readStored();
            if (!cur || cur.token !== a.token) return;
            const got = await api<{ version: number; data?: string; same?: boolean }>(`/api/vault?have=${cur.base}`);
            const j0 = getJournal();
            const s0 = getSavedLog();
            let merged: Vault;
            let theirs: string | null = null;
            if (got.data) {
                let remote: Vault;
                try {
                    remote = readVault(await unseal(got.data, key, a.user.id));
                } catch {
                    throw new ApiError('UNREADABLE', tr('Couldn’t open your synced journal on this device.'));
                }
                merged = {
                    v: 1,
                    journal: syncMerge(j0, remote.journal),
                    saved: mergeSaved(s0, remote.saved),
                    ...prefsWith(mergeWeight(getWeight(), remote.prefs?.weight), mergePerson(getPerson(), remote.prefs?.person)),
                };
                theirs = canonical(remote);
            } else {
                // Nothing there yet, or nothing new since this device last
                // merged it: this device's copy is the whole of it.
                if (got.same && !cur.dirty && changes === gen) return finish(got.version);
                merged = { v: 1, journal: syncMerge(j0, emptyJournal()), saved: s0, ...prefsWith(getWeight(), getPerson()) };
            }
            apply(merged, j0, s0);
            if (theirs !== null && canonical(merged) === theirs) return finish(got.version);

            const sealed = await seal(JSON.stringify(merged), key, a.user.id);
            if (sealed.length > MAX_SEALED) throw new ApiError('TOO_LARGE', tr('The journal is too large to keep in an account.'));
            try {
                const put = await api<{ version: number }>('/api/vault', { method: 'PUT', body: { base: got.version, data: sealed } });
                return finish(put.version);
            } catch (e) {
                // Another device wrote first: fetch theirs and merge again.
                if (e instanceof ApiError && e.code === 'CONFLICT') continue;
                throw e;
            }
        }
        throw new ApiError('BUSY', tr('Another device was syncing at the same time. Retrying soon.'));
    } catch (e) {
        const err = e instanceof ApiError ? e : new ApiError('ERROR', tr('Sync failed.'));
        if (err.code === 'SIGNED_OUT') return;
        failures++;
        set({ status: err.code === 'OFFLINE' ? 'offline' : 'error', error: err.message });
        schedule(Math.min(300_000, 15_000 * 2 ** (failures - 1)));
    }
}

let started = false;
let lastWake = 0;

/** Starts syncing on its own, for as long as the page is open. */
export function startSync() {
    if (started) return;
    started = true;
    const changed = () => {
        changes++;
        if (!readStored()) return;
        update({ dirty: true });
        schedule(1500);
    };
    onLocalChange(changed);
    onSavedChange(changed);
    onWeightChange(changed);
    onPersonChange(changed);
    const wake = () => {
        if (document.visibilityState !== 'visible' || !state.account || Date.now() - lastWake < 10_000) return;
        lastWake = Date.now();
        void syncNow();
    };
    document.addEventListener('visibilitychange', wake);
    window.addEventListener('focus', wake);
    window.addEventListener('online', () => state.account && void syncNow());
    window.setInterval(() => {
        if (document.visibilityState === 'visible' && state.account) void syncNow();
    }, 2 * 60_000);
    // Another tab signed in or out, or synced.
    kv.on(KEY, () => {
        const s = readStored();
        if (!s) set({ account: null, status: 'off' });
        else if (s.token !== state.account?.token) {
            set({ account: s, status: 'waiting', error: null });
            void syncNow();
        } else set({ account: s, ...(state.status === 'waiting' && s.synced ? { status: 'synced' } : {}) });
    });
    if (state.account) {
        lastWake = Date.now();
        void syncNow();
    }
}
