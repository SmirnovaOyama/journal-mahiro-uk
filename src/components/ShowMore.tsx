import { useState, type ReactNode } from 'react';
import { ChevronDown } from './icons';
import { rowBleed } from './SettingsListItem';

/** A row that says in a line what's below it, and opens to the rest on a
 *  tap: for what's worth having on the page but too long to read every time. */
export function ShowMore({ summary, children, defaultOpen = false }: { summary: ReactNode; children: ReactNode; defaultOpen?: boolean }) {
    const [open, setOpen] = useState(defaultOpen);
    return (
        <div>
            <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpen(o => !o)}
                className={`${rowBleed} min-h-12 py-2.5 flex items-center gap-3 text-start ${open ? 'bg-[var(--surface-hover)]' : ''}`}
            >
                <span className="flex-1 min-w-0 flex items-center gap-3">{summary}</span>
                <ChevronDown size={16} className={`chev text-[var(--text-muted)] shrink-0 ${open ? 'rotate-180' : ''}`} />
            </button>
            <div className="disclosure" data-open={open} {...(open ? {} : { inert: '' })}>
                <div className="disclosure-inner">{children}</div>
            </div>
        </div>
    );
}
