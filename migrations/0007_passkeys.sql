-- Passkeys: signing in with a fingerprint, a face or a device's own PIN, and
-- with it, unlocking the journal, so no password is typed.
--
-- A passkey only signs; it never says anything this server could open a
-- journal with. The journal key is wrapped (encrypted) on the device by a
-- secret the passkey itself works out there (WebAuthn's PRF extension) and
-- that never leaves it, and stored here wrapped. So it stays as before:
-- nothing kept here can be read by it.
--
-- The Worker also makes these tables itself the first time it's needed
-- (worker/api.ts, passkeyTables), so a deploy works before this is applied.

CREATE TABLE IF NOT EXISTS passkeys (
    -- The credential's id, base64url, as the browser gives it.
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    -- Its algorithm (COSE: -7 ES256, -8 Ed25519, -257 RS256) and public key (JWK).
    alg INTEGER NOT NULL,
    public_key TEXT NOT NULL,
    -- The authenticator's signature counter: one that goes back means a copy.
    counter INTEGER NOT NULL DEFAULT 0,
    -- "iCloud Keychain", "Chrome on Android": for the list of passkeys.
    name TEXT NOT NULL,
    -- The journal key, wrapped by what the passkey works out: JSON {iv, data}.
    wrapped_key TEXT NOT NULL,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    last_used_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_passkeys_user ON passkeys(user_id);

-- Each challenge the server gives out, as SHA-256 of it, until it's used or
-- runs out (five minutes). Used once: it's deleted as it's checked.
CREATE TABLE IF NOT EXISTS passkey_challenges (
    hash TEXT PRIMARY KEY,
    -- 'add' or 'sign-in'.
    purpose TEXT NOT NULL,
    -- For adding one: the account it's for.
    user_id TEXT,
    expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_passkey_challenges_expires ON passkey_challenges(expires_at);
