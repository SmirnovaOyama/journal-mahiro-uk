import { useMemo, useState } from 'react';
import { useJournal } from '../lib/journal';
import { doseText, fmtDose, unitText, nameOf as shownName, type IndexEntry } from '../lib/data';
import { roaName, tr } from '../lib/i18n';
import { toast } from '../lib/eggs';
import { useFeature } from '../lib/features';
import { summaryComma, summaryText } from '../lib/summary';
import { amountOf, drugName, routeName, unitName } from './HrtLog';
import Segmented from './Segmented';

/* The last days as plain text, to copy out and think over somewhere else
   (lib/summary.ts). Nothing typed by hand is in it unless asked for, and
   what will be copied can be read here first. */

export function SummaryCopy({ byId, now }: { byId: Map<string, IndexEntry>; now: number }) {
    const { data } = useJournal();
    const hrtOn = useFeature('hrt');
    const [days, setDays] = useState<'7' | '30'>('7');
    const [words, setWords] = useState<'no' | 'yes'>('no');
    const [shown, setShown] = useState(false);

    const text = useMemo(() => {
        const c = summaryComma();
        const name = (i: { substance: string; name: string }) => (byId.get(i.substance) && shownName(byId.get(i.substance)!)) || i.name || i.substance;
        return summaryText(data, {
            days: Number(days),
            now,
            words: words === 'yes',
            name,
            dose: i => `${name(i)} ${doseText(i)}${i.route ? `${c}${roaName(i.route)}` : ''}`,
            sum: (total, unit) => `${fmtDose(total)} ${unitText(unit)}`,
            ...(hrtOn
                ? {
                      hrtDose: d => `${drugName(d.ester)} ${amountOf(d)}${c}${routeName(d.route)}`,
                      hrtLab: l => `${l.unit === 'pg/ml' || l.unit === 'pmol/l' ? 'E2' : 'T'} ${String(Number(l.concValue.toFixed(3)))} ${unitName(l.unit)}`,
                  }
                : {}),
        });
    }, [data, byId, days, words, now, hrtOn]);

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(text);
            toast(tr('Copied'));
        } catch {
            // No clipboard here: show the text, to be selected by hand.
            setShown(true);
        }
    };

    return (
        <section className="mt-9">
            <h2 className="group-heading mb-3">{tr('Summary to copy')}</h2>
            <div className="flex flex-col items-start gap-3">
                <Segmented
                    aria-label={tr('Over', undefined, 'range')}
                    options={[
                        { id: '7', label: tr('7 days') },
                        { id: '30', label: tr('30 days') },
                    ]}
                    value={days}
                    onChange={setDays}
                />
                <Segmented
                    aria-label={tr('What I wrote')}
                    options={[
                        { id: 'no', label: tr('Without my notes') },
                        { id: 'yes', label: tr('With my notes') },
                    ]}
                    value={words}
                    onChange={setWords}
                />
            </div>
            {shown && (
                <pre className="mt-4 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-[var(--radius-sm)] border border-[var(--border)] px-3.5 py-3 text-xs leading-relaxed text-[var(--text)] select-text font-[inherit] tabular-nums">
                    {text}
                </pre>
            )}
            <div className="mt-4 flex gap-2">
                <button type="button" className="btn-primary" onClick={copy}>
                    {tr('Copy')}
                </button>
                <button type="button" className="btn-secondary" aria-expanded={shown} onClick={() => setShown(v => !v)}>
                    {shown ? tr('Hide') : tr('Read it first')}
                </button>
            </div>
        </section>
    );
}
