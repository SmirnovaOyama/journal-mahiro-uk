import { useState } from 'react';
import { ChevronDown } from './icons';
import { Cite } from './Cite';
import MechanismFigure from './MechanismFigure';
import { tr } from '../lib/i18n';
import type { Mechanism } from '../lib/mechanisms';

/* Why a pair is dangerous, at length (lib/mechanisms.ts): folded away under
   the pair, and when opened, the warm sheet a substance's warnings use
   (styles/app.css, .advisories), one part to a paragraph with its own small
   heading. Folded, because a reader checking three pairs wants the verdict
   first; opened, because the reader who wants the mechanism wants all of
   it. */

export default function WhyPair({ why, open: openByDefault = false }: { why: Mechanism; open?: boolean }) {
    const [open, setOpen] = useState(openByDefault);
    const parts: [string, string][] = [
        [tr('Mechanism'), why.why()],
        [tr('Clinical presentation'), why.signs()],
        [tr('Risk factors'), why.worse()],
        [tr('Warning signs and response'), why.watch()],
    ];
    return (
        <div className="why-pair">
            <button type="button" className="why-toggle" aria-expanded={open} onClick={() => setOpen(o => !o)}>
                <span className="why-title">{why.title()}</span>
                <ChevronDown size={15} className={`chev shrink-0 ${open ? 'rotate-180' : ''}`} />
            </button>
            <div className="disclosure" data-open={open} {...(open ? {} : { inert: '' })}>
                <div className="disclosure-inner">
                    <div className="advisories why-sheet">
                        <MechanismFigure id={why.id} />
                        {parts.map(([label, text]) => (
                            <div className="advisory" key={label}>
                                <p className="advisory-label">{label}</p>
                                <p className="advisory-text">{text}</p>
                            </div>
                        ))}
                        <div className="advisory-meta why-meta">
                            <Cite
                                className="!mt-0"
                                label={tr('References')}
                                // A source is named as it names itself; the two that
                                // are a kind of source rather than a name are said in
                                // the reader's language.
                                items={why.sources.map(name => ({ name: tr(name) }))}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
