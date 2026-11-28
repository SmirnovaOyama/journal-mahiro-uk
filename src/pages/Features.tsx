import React, { useEffect } from 'react';
import { Link } from '../components/Link';
import PageHeader, { PAGE_COLUMN } from '../components/PageHeader';
import { settingsSection } from '../components/SettingsListItem';
import Switch from '../components/Switch';
import Segmented from '../components/Segmented';
import { setPictureStyle, usePictureStyle } from '../components/PictureExport';
import { PALETTE } from '../lib/journal';
import type { NightPicture, PictureStyle } from '../lib/picture';
import { FEATURES, useFeatures, type Feature } from '../lib/features';
import { currentLang, dateLocale, tr } from '../lib/i18n';
import { stopShare } from '../lib/watch';

/* Settings, Features: a switch for each thing the journal does beyond
   keeping doses (lib/features.ts). Off, a feature is hidden and does
   nothing; what it kept stays where it was. */

const muted = 'text-[var(--text-muted)]';

function Row({ id, label, says, checked, onChange }: { id: Feature; label: string; says: string; checked: boolean; onChange: (v: boolean) => void }) {
    const key = React.useId();
    return (
        <div className="w-full min-h-14 flex items-center justify-between gap-4 py-3.5">
            <label htmlFor={key} className="cursor-pointer">
                <span className="block text-sm text-[var(--text)]">{label}</span>
                <span id={`${key}-says`} className={`block text-xs ${muted} mt-0.5`}>
                    {says}
                </span>
            </label>
            <Switch id={key} checked={checked} onChange={onChange} label={label} describedBy={`${key}-says`} key={id} />
        </div>
    );
}

/** How a night's picture is drawn: along a line (the default), or round a
 *  dial. Each with an example under it, drawn here as the real one is, of a
 *  made-up evening of tea and coffee; tapping an example picks it too. */
function PictureStyleRow() {
    const style = usePictureStyle();
    const examples = useExamples();
    return (
        <div className="w-full py-3.5">
            <div className="flex min-h-8 items-center justify-between gap-4">
                <span className="text-sm text-[var(--text)]">{tr('Image style')}</span>
                <Segmented
                    options={[
                        { id: 'lines', label: tr('Timeline') },
                        { id: 'dial', label: tr('Clock') },
                    ]}
                    value={style}
                    onChange={setPictureStyle}
                    aria-label={tr('Image style')}
                />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
                {(['lines', 'dial'] as const).map(k => (
                    <button
                        type="button"
                        key={k}
                        onClick={() => setPictureStyle(k)}
                        aria-pressed={style === k}
                        aria-label={k === 'lines' ? tr('Timeline') : tr('Clock')}
                        className={`block aspect-[3/4] overflow-hidden rounded-[var(--radius-md)] bg-[var(--surface-muted)] outline-offset-2 transition-[outline-color] ${style === k ? 'outline-2 outline-[var(--accent)]' : 'outline-1 outline-[var(--border)]'}`}
                        style={{ outlineStyle: 'solid' }}
                    >
                        {examples[k] && <img src={examples[k]} alt="" className="h-full w-full object-cover" />}
                    </button>
                ))}
            </div>
            <p className={`mt-2 text-xs ${muted}`}>{tr('Examples, from a made-up evening.')}</p>
        </div>
    );
}

/** Both pictures of the example evening, as object URLs, once drawn. */
function useExamples(): Partial<Record<PictureStyle, string>> {
    const [urls, setUrls] = React.useState<Partial<Record<PictureStyle, string>>>({});
    useEffect(() => {
        let gone = false;
        const made: string[] = [];
        void import('../lib/picture').then(async ({ draw }) => {
            for (const k of ['lines', 'dial'] as const) {
                try {
                    const url = URL.createObjectURL(await draw(example(k)));
                    made.push(url);
                    if (!gone) setUrls(u => ({ ...u, [k]: url }));
                } catch {
                    /* no canvas: no example */
                }
            }
        });
        return () => {
            gone = true;
            made.forEach(u => URL.revokeObjectURL(u));
        };
    }, []);
    return urls;
}

function example(style: PictureStyle): NightPicture {
    const zh = currentLang() !== 'en';
    const d = new Date();
    d.setHours(19, 30, 0, 0);
    const at = (m: number) => d.getTime() + m * 60_000;
    const hm = (m: number) => new Date(at(m)).toTimeString().slice(0, 5);
    const coffee = { name: zh ? '咖啡因' : 'Caffeine', color: PALETTE[0] };
    const tea = { name: zh ? (currentLang() === 'zh-Hant' ? '茶胺酸' : '茶氨酸') : 'L-Theanine', color: PALETTE[1] };
    const cafCourse = { firstEffects: 8, peakStart: 40, peakEnd: 130, over: 300, afterEnd: null, total: null, spans: {} };
    const teaCourse = { firstEffects: 60, peakStart: 110, peakEnd: 230, over: 360, afterEnd: null, total: null, spans: {} };
    const dose = (id: string, m: number, who: typeof coffee, course: typeof cafCourse, amount: string) => ({
        id,
        time: at(m),
        course,
        strength: 1,
        group: who.name,
        color: who.color,
        name: who.name,
        detail: `${hm(m)}  ${amount}`,
    });
    return {
        style,
        title: zh ? '示例' : 'Example',
        month: d.toLocaleDateString(dateLocale(), { year: 'numeric', month: 'long' }),
        day: String(d.getDate()),
        weekday: d.toLocaleDateString(dateLocale(), { weekday: 'long' }),
        span: `${hm(0)}–${hm(150)}`,
        substances: [
            { id: 'caffeine', name: coffee.name, color: coffee.color, total: '150 mg' },
            { id: 'l-theanine', name: tea.name, color: tea.color, total: '200 mg' },
        ],
        doses: [dose('a', 0, coffee, cafCourse, '100 mg'), dose('b', 20, tea, teaCourse, '200 mg'), dose('c', 150, coffee, cafCourse, '50 mg')],
        file: 'example',
    };
}

export function FeaturesPage() {
    const features = useFeatures();
    useEffect(() => {
        document.title = tr('Features');
    }, []);
    const change = (id: Feature, on: boolean) => {
        features.set(id, on);
        // A night being shared ends with the feature: nothing goes on being sent unseen.
        if (id === 'watch' && !on) void stopShare();
    };
    return (
        <div className="relative md:pb-32">
            <PageHeader backTo title={tr('Features')} />
            <div className={`${PAGE_COLUMN} mt-3 pb-10 space-y-8`}>
                <p className={`text-sm ${muted}`}>
                    {tr('All of these are on by default. Turning one off hides it, but anything it saved (limits, medicines, products) is kept and comes back when you turn it on again.')}
                </p>
                {FEATURES.map(g => (
                    <section key={g.group}>
                        <h2 className="group-heading mb-1">{tr(g.group)}</h2>
                        <div className={settingsSection}>
                            {g.items.map(f => (
                                <React.Fragment key={f.id}>
                                    <Row id={f.id} label={tr(f.label)} says={tr(f.says)} checked={features.on(f.id)} onChange={v => change(f.id, v)} />
                                    {f.id === 'picture' && features.on('picture') && <PictureStyleRow />}
                                </React.Fragment>
                            ))}
                        </div>
                    </section>
                ))}
                <p className={`text-xs ${muted}`}>
                    {tr('The lock, the second code and the discreet name have their own switches under ')}
                    <Link to={{ page: 'settings', sub: 'privacy' }} className="underline underline-offset-[3px]">
                        {tr('Lock and privacy')}
                    </Link>
                    {tr('. Warnings about redosing too soon and risky combinations are always on.')}
                </p>
            </div>
        </div>
    );
}
