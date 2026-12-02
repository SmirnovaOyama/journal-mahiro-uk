/* Passkeys (WebAuthn), checked here with nothing but Web Crypto: what a
   browser hands back when a passkey is made, and when one signs in.

   Made: the authenticator's data says which site it's for (a hash of the
   relying party's id), that a person was there and unlocked it (user
   present, user verified), and carries the new credential's id and public
   key (COSE). No attestation is asked for, so none is checked: the account
   is what vouches for a passkey, by its password, when it's added.

   Signing in: the same data again, and a signature over it and over a hash
   of what the browser says it signed (its origin, the challenge), checked
   with the public key kept when it was made. */

/* ── CBOR, as much as WebAuthn needs ────────────────────────────────── */

type Cbor = number | bigint | string | Uint8Array | boolean | null | undefined | Cbor[] | Map<Cbor, Cbor>;

/** Reads one CBOR item from `bytes` at `at`; returns it and where it ends. */
function cbor(bytes: Uint8Array, at = 0, depth = 0): [Cbor, number] {
    if (depth > 16 || at >= bytes.length) throw new Error('cbor');
    const head = bytes[at++];
    const major = head >> 5;
    const minor = head & 31;
    let n: number;
    if (minor < 24) n = minor;
    else if (minor === 24) n = bytes[at++];
    else if (minor === 25) {
        n = (bytes[at] << 8) | bytes[at + 1];
        at += 2;
    } else if (minor === 26) {
        n = ((bytes[at] << 24) >>> 0) + (bytes[at + 1] << 16) + (bytes[at + 2] << 8) + bytes[at + 3];
        at += 4;
    } else throw new Error('cbor');
    if (at > bytes.length) throw new Error('cbor');
    switch (major) {
        case 0:
            return [n, at];
        case 1:
            return [-1 - n, at];
        case 2:
            if (at + n > bytes.length) throw new Error('cbor');
            return [bytes.slice(at, at + n), at + n];
        case 3:
            if (at + n > bytes.length) throw new Error('cbor');
            return [new TextDecoder().decode(bytes.subarray(at, at + n)), at + n];
        case 4: {
            const out: Cbor[] = [];
            for (let i = 0; i < n; i++) {
                const [v, next] = cbor(bytes, at, depth + 1);
                out.push(v);
                at = next;
            }
            return [out, at];
        }
        case 5: {
            const out = new Map<Cbor, Cbor>();
            for (let i = 0; i < n; i++) {
                const [k, a] = cbor(bytes, at, depth + 1);
                const [v, b] = cbor(bytes, a, depth + 1);
                out.set(k, v);
                at = b;
            }
            return [out, at];
        }
        case 7:
            if (minor === 20) return [false, at];
            if (minor === 21) return [true, at];
            if (minor === 22) return [null, at];
            throw new Error('cbor');
        default:
            throw new Error('cbor');
    }
}

/* ── keys and signatures ────────────────────────────────────────────── */

const b64u = (bytes: Uint8Array) => {
    let bin = '';
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

/** The algorithms a passkey may use: Ed25519, ES256, RS256 (COSE numbers). */
export const ALGORITHMS = [-8, -7, -257];

/** A COSE public key as a JWK Web Crypto can import, with its algorithm. */
function coseToJwk(key: Map<Cbor, Cbor>): { alg: number; jwk: JsonWebKey } {
    const kty = key.get(1);
    const alg = key.get(3);
    const bytes = (label: number) => {
        const v = key.get(label);
        if (!(v instanceof Uint8Array)) throw new Error('key');
        return b64u(v);
    };
    if (kty === 2 && alg === -7 && key.get(-1) === 1) return { alg, jwk: { kty: 'EC', crv: 'P-256', x: bytes(-2), y: bytes(-3) } };
    if (kty === 1 && alg === -8 && key.get(-1) === 6) return { alg, jwk: { kty: 'OKP', crv: 'Ed25519', x: bytes(-2) } };
    if (kty === 3 && alg === -257) return { alg, jwk: { kty: 'RSA', n: bytes(-1), e: bytes(-2) } };
    throw new Error('Unsupported key');
}

const importParams = (alg: number) =>
    alg === -7 ? { name: 'ECDSA', namedCurve: 'P-256' } : alg === -8 ? { name: 'Ed25519' } : { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };

const verifyParams = (alg: number) => (alg === -7 ? { name: 'ECDSA', hash: 'SHA-256' } : alg === -8 ? { name: 'Ed25519' } : { name: 'RSASSA-PKCS1-v1_5' });

/** An ECDSA signature as WebAuthn gives it (DER) as Web Crypto takes it (r ‖ s). */
function derToRaw(der: Uint8Array): Uint8Array {
    let at = 0;
    const take = (tag: number) => {
        if (der[at++] !== tag) throw new Error('der');
        let len = der[at++];
        if (len & 0x80) {
            const k = len & 0x7f;
            len = 0;
            for (let i = 0; i < k; i++) len = (len << 8) | der[at++];
        }
        const out = der.subarray(at, at + len);
        at += len;
        return out;
    };
    const seq = take(0x30);
    der = seq;
    at = 0;
    const part = (v: Uint8Array) => {
        let i = 0;
        while (i < v.length - 1 && v[i] === 0) i++;
        v = v.subarray(i);
        if (v.length > 32) throw new Error('der');
        const out = new Uint8Array(32);
        out.set(v, 32 - v.length);
        return out;
    };
    const r = part(take(0x02));
    const s = part(take(0x02));
    const raw = new Uint8Array(64);
    raw.set(r);
    raw.set(s, 32);
    return raw;
}

/* ── what the browser sends ─────────────────────────────────────────── */

const sha256 = async (bytes: Uint8Array) => new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));

function equal(a: Uint8Array, b: Uint8Array): boolean {
    if (a.length !== b.length) return false;
    let d = 0;
    for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
    return d === 0;
}

export interface ClientData {
    type: string;
    /** base64url, as the server gave it. */
    challenge: string;
    origin: string;
    crossOrigin?: boolean;
}

/** What the browser says it signed, or null when it isn't that. */
export function clientData(bytes: Uint8Array): ClientData | null {
    try {
        const c = JSON.parse(new TextDecoder().decode(bytes)) as ClientData;
        return typeof c.type === 'string' && typeof c.challenge === 'string' && typeof c.origin === 'string' ? c : null;
    } catch {
        return null;
    }
}

interface AuthData {
    counter: number;
    /** Made: the credential's id and its public key. */
    credential?: { id: Uint8Array; aaguid: string; key: Map<Cbor, Cbor> };
}

const UP = 0x01;
const UV = 0x04;
const AT = 0x40;

/** The authenticator's data, checked: for this relying party, with a person
 *  there who unlocked the passkey. */
async function authData(bytes: Uint8Array, rpId: string): Promise<AuthData> {
    if (bytes.length < 37) throw new Error('Short authenticator data');
    if (!equal(bytes.subarray(0, 32), await sha256(new TextEncoder().encode(rpId)))) throw new Error('Wrong relying party');
    const flags = bytes[32];
    if (!(flags & UP) || !(flags & UV)) throw new Error('Not verified');
    const counter = new DataView(bytes.buffer, bytes.byteOffset + 33, 4).getUint32(0);
    if (!(flags & AT)) return { counter };
    let at = 37;
    const aaguid = bytes.subarray(at, at + 16);
    at += 16;
    const len = (bytes[at] << 8) | bytes[at + 1];
    at += 2;
    if (len < 16 || len > 1023 || at + len > bytes.length) throw new Error('Bad credential id');
    const id = bytes.slice(at, at + len);
    at += len;
    const [key] = cbor(bytes, at);
    if (!(key instanceof Map)) throw new Error('Bad public key');
    const hex = [...aaguid].map(b => b.toString(16).padStart(2, '0')).join('');
    return { counter, credential: { id, aaguid: `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`, key } };
}

export interface Made {
    /** base64url */
    id: string;
    alg: number;
    /** The public key, as a JWK, to store. */
    jwk: JsonWebKey;
    counter: number;
    aaguid: string;
}

/** A passkey just made, from its attestation object; throws if it isn't one
 *  for `rpId` made by a person who unlocked it. */
export async function readMade(attestationObject: Uint8Array, rpId: string): Promise<Made> {
    const [att] = cbor(attestationObject);
    if (!(att instanceof Map)) throw new Error('Bad attestation');
    const data = att.get('authData');
    if (!(data instanceof Uint8Array)) throw new Error('Bad attestation');
    const a = await authData(data, rpId);
    if (!a.credential) throw new Error('No credential');
    const { alg, jwk } = coseToJwk(a.credential.key);
    // That it imports is the check that it's a key at all.
    await crypto.subtle.importKey('jwk', jwk, importParams(alg), false, ['verify']);
    return { id: b64u(a.credential.id), alg, jwk, counter: a.counter, aaguid: a.credential.aaguid };
}

/** Whether a sign-in's signature is the passkey's, over this authenticator
 *  data and this client data; returns its counter, or null. */
export async function checkSignIn(
    stored: { alg: number; jwk: JsonWebKey },
    authenticatorData: Uint8Array,
    clientDataJSON: Uint8Array,
    signature: Uint8Array,
    rpId: string,
): Promise<number | null> {
    let a: AuthData;
    try {
        a = await authData(authenticatorData, rpId);
    } catch {
        return null;
    }
    const signed = new Uint8Array(authenticatorData.length + 32);
    signed.set(authenticatorData);
    signed.set(await sha256(clientDataJSON), authenticatorData.length);
    try {
        const key = await crypto.subtle.importKey('jwk', stored.jwk, importParams(stored.alg), false, ['verify']);
        const sig = stored.alg === -7 ? derToRaw(signature) : signature;
        return (await crypto.subtle.verify(verifyParams(stored.alg), key, sig, signed)) ? a.counter : null;
    } catch {
        return null;
    }
}

/** What a passkey is kept in, by the id its maker gives every one of its
 *  passkeys (the AAGUID), for the list of passkeys. Ones it can't tell are
 *  named after the browser they were made in. */
export const PROVIDERS: Record<string, string> = {
    'fbfc3007-154e-4ecc-8c0b-6e020557d7bd': 'iCloud Keychain',
    'dd4ec289-e01d-41c9-bb89-70fa845d4bf2': 'iCloud Keychain',
    'ea9b8d66-4d01-1d21-3ce4-b6b48cb575d4': 'Google Password Manager',
    'adce0002-35bc-c60a-648b-0b25f1f05503': 'Chrome on Mac',
    '08987058-cadc-4b81-b6e1-30de50dcbe96': 'Windows Hello',
    '9ddd1817-af5a-4672-a2b9-3e3dd95000a9': 'Windows Hello',
    '6028b017-b1d4-4c02-b4b3-afcdafc96bb2': 'Windows Hello',
    'bada5566-a7aa-401f-bd96-45619a55120d': '1Password',
    'd548826e-79b4-db40-a3d8-11116f7e8349': 'Bitwarden',
    '531126d6-e717-415c-9320-3d9aa6981239': 'Dashlane',
    '53414d53-554e-4700-0000-000000000000': 'Samsung Pass',
    '50726f74-6f6e-5061-7373-50726f746f6e': 'Proton Pass',
};
