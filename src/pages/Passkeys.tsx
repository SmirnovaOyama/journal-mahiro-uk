import React, { useCallback, useEffect, useState } from 'react';
import { ApiError, addPasskey, fetchAccount, passkeysHere, removePasskey, useAccount, type Passkey } from '../lib/account';
import { NeedsAccount } from './Account';
import { ErrorLine, Field, Submit, ago, message, muted } from '../components/AccountParts';
import { SettingsListItem, settingsSection } from '../components/SettingsListItem';
import { CheckCircle, Devices } from '../components/icons';
import { Waiting } from '../components/Waiting';
import { tr } from '../lib/i18n';

/* Passkeys: signing in with a face, a fingerprint or the device's own PIN
   instead of the password, and unlocking the journal with it as well. Each
   one is kept by a device or a password manager, which offers it when
   signing in here; this page lists them, adds one, and removes one. Adding
   one asks for the password again, since it's what vouches for it. */

export function PasskeysPage() {
    const s = useAccount();
    const [list, setList] = useState<Passkey[] | null>(null);
    const [here, setHere] = useState<boolean | null>(null);
    const [adding, setAdding] = useState(false);
    const [password, setPassword] = useState('');
    const [busy, setBusy] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [added, setAdded] = useState<string | null>(null);

    const load = useCallback(() => {
        if (!s.account) return Promise.resolve();
        return fetchAccount()
            .then(i => setList(i.passkeys))
            .catch(e => setError(message(e)));
    }, [s.account?.token]);
    useEffect(() => {
        void load();
        void passkeysHere().then(setHere);
    }, [load]);

    const add = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setAdded(null);
        setBusy('add');
        try {
            const p = await addPasskey(password);
            setAdded(p.name);
            setAdding(false);
            setPassword('');
            await load();
        } catch (err) {
            if (!(err instanceof ApiError && err.code === 'CANCELLED')) setError(message(err));
        } finally {
            setBusy(null);
        }
    };

    const remove = async (id: string) => {
        setBusy(id);
        setError(null);
        setAdded(null);
        try {
            await removePasskey(id);
            await load();
        } catch (err) {
            setError(message(err));
        } finally {
            setBusy(null);
        }
    };

    return (
        <NeedsAccount title={tr('Passkeys')}>
            <div className="space-y-6">
                <p className="text-sm leading-relaxed">
                    {tr('A passkey signs you in with your face, your fingerprint or your device’s PIN instead of your password, and unlocks your synced journal as well.')}
                </p>
                <ErrorLine error={error} />
                {added && (
                    <p className="m-appear flex items-center gap-2 text-sm" role="status">
                        <CheckCircle size={18} className="text-[var(--accent-ink)]" />
                        {tr('Passkey added: {0}', { 0: added })}
                    </p>
                )}
                {!list && !error && <Waiting />}
                {list && list.length > 0 && (
                    <div className={settingsSection}>
                        {list.map(p => (
                            <SettingsListItem
                                key={p.id}
                                icon={Devices}
                                title={p.name}
                                description={p.used ? tr('Added {0}, last used {1}', { 0: ago(p.created), 1: ago(p.used) }) : tr('Added {0}, not used yet', { 0: ago(p.created) })}
                                showChevron={false}
                                trailing={
                                    <button type="button" className="link-button shrink-0 text-xs font-medium" disabled={!!busy} onClick={() => void remove(p.id)}>
                                        {busy === p.id ? tr('Removing…') : tr('Remove')}
                                    </button>
                                }
                            />
                        ))}
                    </div>
                )}
                {list && list.length === 0 && <p className={`text-sm ${muted}`}>{tr('No passkeys yet.')}</p>}
                {here === false ? (
                    <p className="callout">{tr('This browser can’t use passkeys that unlock an encrypted journal. Try a recent Safari, Chrome or Edge.')}</p>
                ) : adding ? (
                    <form onSubmit={add} className="m-appear space-y-4" noValidate>
                        <Field label={tr('Password')} type="password" value={password} onChange={setPassword} autoComplete="current-password" autoFocus />
                        <Submit busy={busy === 'add'} busyLabel={tr('Adding…')}>
                            {tr('Add a passkey')}
                        </Submit>
                    </form>
                ) : (
                    list && (
                        <button type="button" className="btn-primary w-full" disabled={!!busy} onClick={() => setAdding(true)}>
                            {tr('Add a passkey')}
                        </button>
                    )
                )}
                <p className={`text-xs leading-relaxed ${muted}`}>
                    {tr('A passkey is kept by your device or password manager, and the server never holds anything that opens your journal. Removing one here stops it signing in; it stays on the device until you delete it there.')}
                </p>
            </div>
        </NeedsAccount>
    );
}
