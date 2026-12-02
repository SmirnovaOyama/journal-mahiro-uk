import type { ReactNode } from 'react';
import { tr } from '../lib/i18n';

/** The question before something that can't be taken back, in the place of
 *  what asked it: an outlined box, the question and what it costs centred,
 *  then Keep it and the action side by side at equal width. */
export function DangerAsk({
    title,
    message,
    action,
    onKeep,
    onConfirm,
    className = '',
}: {
    title?: ReactNode;
    message: ReactNode;
    /** The red button's word: Delete, Clear, Erase. */
    action: string;
    onKeep: () => void;
    onConfirm: () => void;
    className?: string;
}) {
    return (
        <div className={`danger-ask m-appear ${className}`} role="group" aria-label={typeof title === 'string' ? title : undefined}>
            {title && <div className="danger-ask-title">{title}</div>}
            <div className="danger-ask-message">{message}</div>
            <div className="danger-ask-actions">
                <button type="button" className="btn-secondary" onClick={onKeep} autoFocus>
                    {tr('Keep it')}
                </button>
                <button type="button" className="btn-danger" onClick={onConfirm}>
                    {action}
                </button>
            </div>
        </div>
    );
}
