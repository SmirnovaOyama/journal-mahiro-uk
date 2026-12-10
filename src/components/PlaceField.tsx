import { useState } from 'react';
import { tr } from '../lib/i18n';
import { headerAction } from './PageHeader';
import { Close, Pin } from './icons';
import { WaitMark } from './Waiting';

/* Where a session was: a few words, and, if asked for, where the device was
   then, kept to three decimals (about a hundred metres), which is enough to
   find it on the journal's map and no more. The device is asked only when
   the pin is pressed. */

/** Three decimals of a degree: about 110 m. */
const round = (x: number) => Math.round(x * 1000) / 1000;

export function PlaceField({
    place,
    lat,
    lon,
    onChange,
}: {
    place?: string;
    lat?: number;
    lon?: number;
    onChange: (p: { place?: string; lat?: number; lon?: number }) => void;
}) {
    const [asking, setAsking] = useState(false);
    const [failed, setFailed] = useState(false);
    const pinned = lat != null && lon != null;
    const ask = () => {
        if (!navigator.geolocation) return setFailed(true);
        setAsking(true);
        setFailed(false);
        navigator.geolocation.getCurrentPosition(
            p => {
                setAsking(false);
                onChange({ lat: round(p.coords.latitude), lon: round(p.coords.longitude) });
            },
            () => {
                setAsking(false);
                setFailed(true);
            },
            { enableHighAccuracy: false, timeout: 15_000, maximumAge: 10 * 60_000 },
        );
    };
    return (
        <div className="-mt-2 mb-4">
            <div className="flex items-center gap-2">
                <input
                    className={`input-base flex-1 min-w-0 text-sm ${place ? 'is-inked' : ''}`}
                    placeholder={tr('Place')}
                    aria-label={tr('Place')}
                    value={place ?? ''}
                    onChange={e => onChange({ place: e.target.value })}
                />
                {pinned ? (
                    <button type="button" className={`${headerAction} -me-2.5 tabular-nums`} onClick={() => onChange({ lat: undefined, lon: undefined })} aria-label={tr('Forget where it was')}>
                        <Pin size={16} />
                        {tr('Pinned')}
                        <Close size={14} />
                    </button>
                ) : (
                    <button type="button" className={`${headerAction} -me-2.5`} onClick={ask} disabled={asking}>
                        {asking ? <WaitMark /> : <Pin size={16} />}
                        {tr('Pin here')}
                    </button>
                )}
            </div>
            {failed && <p className="mt-1.5 text-xs text-[var(--text-muted)]">{tr('This device didn’t say where it is. You can allow location for this site in the browser’s settings.')}</p>}
        </div>
    );
}
