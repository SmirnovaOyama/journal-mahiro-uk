import { Roll } from '../components/RollText';
import { useEffect, useState, type ReactNode } from 'react';
import PageHeader, { PAGE_COLUMN } from '../components/PageHeader';
import { rowBleed, settingsSection } from '../components/SettingsListItem';
import { Cite } from '../components/Cite';
import { Link } from '../components/Link';
import { ChevronRight, External } from '../components/icons';
import { fmtAmount } from '../lib/data';
import { isZh, tr } from '../lib/i18n';
import type { Route, SaferTopic } from '../lib/routes';
import { SAFER_TOPICS } from '../lib/routes';

/* Using more safely, as PsychonautWiki Journal's Safer tab sets it out, in
   this site's own words: look it up, test it, dose it, take it, and don't
   be alone with it. A list of topics, each on a page of its own, with the
   tools that go with it (the spray calculator here; the mix checker, the
   emergency page and session watch elsewhere on the site).

   Each line says what one of the sources under it says. The drug-checking
   services are left out of the Chinese pages (lib/cnControlled.ts's reason:
   the site is a lookup and a journal there, nothing more). */

const muted = 'text-[var(--text-muted)]';
const bullets = 'list-disc ps-5 space-y-2';

const WIKI = (page: string) => ({ name: 'Wikipedia', page: page.replace(/_/g, ' '), url: `https://en.wikipedia.org/wiki/${page}` });
const PW = (page: string) => ({ name: 'PsychonautWiki', page: page.replace(/_/g, ' '), url: `https://psychonautwiki.org/wiki/${page}` });

interface Topic {
    title: string;
    /** One line in the list of topics. */
    hint: string;
    lines: string[];
    /** Ways on to the site's own tools. */
    links?: { to: Route; label: string }[];
    sources: { name: string; page?: string; url: string }[];
    extra?: ReactNode;
}

function topics(): Record<SaferTopic, Topic> {
    return {
        research: {
            title: tr('Research first'),
            hint: tr('Doses, timing and what it doesn’t mix with'),
            lines: [
                tr('Before the first time, read its page: its doses, how long it lasts and what it doesn’t mix with'),
                tr('Check everything you mean to take that day together in Mix, with the medicines you take every day as well'),
                tr('What you were sold isn’t always what it was sold as, so plan as if it could be something stronger'),
            ],
            links: [
                { to: { page: 'home' }, label: tr('Search') },
                { to: { page: 'mix', ids: [] }, label: tr('Mix') },
            ],
            sources: [PW('Responsible_drug_use')],
        },
        testing: {
            title: tr('Testing'),
            hint: tr('What reagents and test strips can and can’t tell you'),
            lines: [
                tr('A reagent test shows a colour for a family of substances: it can tell you something unexpected is there, but not how much there is or how pure it is'),
                tr('Use more than one reagent and the colour chart from the kit’s maker, because one colour that looks right doesn’t make it safe'),
                tr('A strong colour can hide a weak one, so a mix of two substances can read as one'),
                tr('Ehrlich’s reagent turns colour with LSD and other indoles but not with NBOMes, which are sometimes sold as LSD'),
                tr('Fentanyl test strips find fentanyl and many of its analogues in a dissolved sample, though not all of them, and one part of a pill can have it while another doesn’t'),
                tr('A drug-checking service with lab equipment can tell you what is in a sample, and often how much'),
            ],
            sources: [WIKI('Reagent_testing'), WIKI('Drug_checking'), PW('Reagent_testing_kits')],
            extra: isZh() ? null : <Services />,
        },
        dosage: {
            title: tr('Dosage'),
            hint: tr('Start low, weigh it, and wait for the peak'),
            lines: [
                tr('Start with a low dose the first time you take something, and with every new batch, even of something you know'),
                tr('Weigh powders on a milligram scale; under about 10 mg a scale isn’t accurate enough, so dissolve a weighed amount and measure the liquid instead'),
                tr('Wait for the peak before you think about taking more, because many bad nights begin with a second dose taken before the first had come up'),
                tr('Food in the stomach can hold back a swallowed dose for hours, and that is no reason to take more'),
                tr('Tolerance falls during a break, so a dose that was usual before it can be too much after it'),
                tr('The dose levels on a substance’s page are ranges people have reported, not limits that are safe for you'),
            ],
            links: [
                { to: { page: 'safer', topic: 'spray' }, label: tr('Nasal spray calculator') },
                { to: { page: 'journal', view: 'tolerance' }, label: tr('Tolerance') },
            ],
            sources: [PW('Volumetric_liquid_dosing'), PW('Dosage_classification'), PW('Responsible_drug_use')],
        },
        spray: {
            title: tr('Nasal spray calculator'),
            hint: tr('How much is in each spray of a solution you made'),
            lines: [
                tr('A spray bottle gives about the same amount of liquid each time, so a substance dissolved in it can be measured out by the spray'),
                tr('Count sprays into a small measuring cup to find how much one spray gives, since bottles differ'),
                tr('Label the bottle with what is in it and how strong it is, and keep it away from anyone else'),
            ],
            sources: [PW('Volumetric_liquid_dosing')],
            extra: <SprayCalculator />,
        },
        routes: {
            title: tr('Routes'),
            hint: tr('Swallowing, snorting, smoking and injecting'),
            lines: [
                tr('How it’s taken changes how fast it starts, how strong it is and how long it lasts, so a dose for one route isn’t a dose for another'),
                tr('Snorting: crush it finely, use your own straw or rolled paper, switch nostrils, and rinse your nose with saline afterwards'),
                tr('Sharing straws, pipes or needles can pass on hepatitis C and HIV'),
                tr('Smoking or vaping reaches the brain within seconds, so take a little and wait before taking more'),
                tr('Injecting carries the highest risk of overdose and infection; if you inject, use a new sterile needle and syringe every time and never share them'),
            ],
            sources: [PW('Route_of_administration'), PW('Responsible_drug_use')],
        },
        allergy: {
            title: tr('Allergy test'),
            hint: tr('A tiny amount first, with anything new'),
            lines: [
                tr('With a substance you haven’t had before, take a tiny amount first and wait a day to see how your body takes it'),
                tr('Stop and get help at once if your face or throat swells, you find it hard to breathe, or a rash spreads'),
            ],
            sources: [PW('Responsible_drug_use')],
        },
        setting: {
            title: tr('Set and setting'),
            hint: tr('How you feel going in, and where you are'),
            lines: [
                tr('How you feel going in shapes how it goes, so put it off when you’re unwell, very anxious or going through something hard'),
                tr('Choose a place you know, where you can rest, get water and leave if you need to'),
                tr('Keep the next day free, and don’t drive until it has worn off completely'),
            ],
            sources: [WIKI('Set_and_setting'), PW('Set_and_setting')],
        },
        others: {
            title: tr('Not using alone'),
            hint: tr('Someone sober nearby who knows what you took'),
            lines: [
                tr('Don’t use alone: have someone sober nearby who knows what you took and how much'),
                tr('Tell them what to do if things go wrong, and show them where this site’s emergency page is'),
                tr('With session watch, someone you trust can follow your session from a link and get your check-ins'),
                tr('Keep what you have labelled and out of reach of others, children and pets most of all'),
            ],
            links: [
                { to: { page: 'emergency' }, label: tr('In an emergency') },
                { to: { page: 'journal', view: 'log' }, label: tr('Journal') },
            ],
            sources: [PW('Responsible_drug_use')],
        },
        after: {
            title: tr('Aftercare'),
            hint: tr('Rest, write it down, and leave time between'),
            lines: [
                tr('Rest, eat and drink water in the days after; a low mood after stimulants or MDMA is common, and it passes'),
                tr('Write down how it went while you still remember, in the session’s notes'),
                tr('Leave time between sessions, and if you find you’re using more often or more each time, that is worth noticing and talking to someone about'),
            ],
            links: [{ to: { page: 'journal' }, label: tr('Journal') }],
            sources: [PW('Responsible_drug_use')],
        },
    };
}

/** The services that test a sample in a lab: mail-in ones first. From
 *  TripSit's list, read 2026-12-10. */
const SERVICES: { name: string; where: string; post: boolean; url: string }[] = [
    { name: 'DrugsData', where: 'United States, worldwide by post', post: true, url: 'https://drugsdata.org' },
    { name: 'Energy Control', where: 'Spain, worldwide by post', post: true, url: 'https://energycontrol-international.org' },
    { name: 'Kykeon Analytics', where: 'Spain, worldwide by post', post: true, url: 'https://www.kykeonanalytics.com' },
    { name: 'WEDINOS', where: 'Wales, UK by post', post: true, url: 'https://www.wedinos.org' },
    { name: 'Get Your Drugs Tested', where: 'Canada, by post', post: true, url: 'https://getyourdrugstested.com' },
    { name: 'The Loop', where: 'United Kingdom', post: false, url: 'https://wearetheloop.org' },
    { name: 'DIMS', where: 'Netherlands', post: false, url: 'https://www.drugs-test.nl/en/testlocations/' },
    { name: 'checkit!', where: 'Vienna, Austria', post: false, url: 'https://checkit.wien' },
    { name: 'Saferparty', where: 'Zürich, Switzerland', post: false, url: 'https://en.saferparty.ch/angebote/drug-checking' },
    { name: 'drugchecking berlin', where: 'Berlin, Germany', post: false, url: 'https://drugchecking.berlin' },
    { name: 'CanTEST', where: 'Canberra, Australia', post: false, url: 'https://pilltestingaustralia.com.au/cantest/' },
    { name: 'Know Your Stuff NZ', where: 'New Zealand', post: false, url: 'https://knowyourstuff.nz' },
];

function Services() {
    return (
        <section className="mt-8">
            <h2 className="group-heading mb-1">{tr('Drug-checking services')}</h2>
            <div className={settingsSection}>
                {SERVICES.map(s => (
                    <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer" className={`w-full min-h-12 flex items-center gap-3 py-2.5 no-underline ${rowBleed}`}>
                        <span className="flex-1 min-w-0">
                            <span className="block text-sm text-[var(--text)]">{s.name}</span>
                            <span className={`block text-xs ${muted} mt-0.5`}>{s.where}</span>
                        </span>
                        <External size={16} className={`${muted} shrink-0`} />
                    </a>
                ))}
            </div>
            <p className="footnote">{tr('Rules on sending samples by post differ between countries, so read the service’s own instructions before sending anything.')}</p>
            <Cite items={[{ name: 'TripSit', page: 'Sources for Laboratory Analysis', url: 'https://wiki.tripsit.me/wiki/Sources_for_Laboratory_Analysis' }]} />
        </section>
    );
}

/* ── the spray calculator ───────────────────────────────────────────── */

const num = (s: string) => {
    const v = Number(s.replace(',', '.'));
    return s.trim() && Number.isFinite(v) && v > 0 ? v : null;
};

function Field({ id, label, unit, value, onChange }: { id: string; label: string; unit: string; value: string; onChange: (v: string) => void }) {
    return (
        <label htmlFor={id} className="flex items-center justify-between gap-3 text-sm text-[var(--text)]">
            <span>{label}</span>
            <span className="flex items-center gap-1.5">
                <input
                    id={id}
                    className={`input-base w-24 text-end tabular-nums ${value ? 'is-inked' : ''}`}
                    inputMode="decimal"
                    autoComplete="off"
                    value={value}
                    onChange={e => onChange(e.target.value)}
                />
                <span className={`w-8 ${muted}`}>{unit}</span>
            </span>
        </label>
    );
}

/** How much is in one spray: from the sprays counted into a cup and the
 *  liquid they made, and what was dissolved in how much liquid. And,
 *  given a dose, how many sprays it is, or how much to dissolve for one
 *  spray to be that dose. */
export function SprayCalculator() {
    const [sprays, setSprays] = useState('10');
    const [caught, setCaught] = useState('');
    const [amount, setAmount] = useState('');
    const [liquid, setLiquid] = useState('');
    const [want, setWant] = useState('');
    const perSpray = num(sprays) && num(caught) ? num(caught)! / num(sprays)! : null;
    const strength = num(amount) && num(liquid) ? num(amount)! / num(liquid)! : null;
    const each = perSpray && strength ? perSpray * strength : null;
    const target = num(want);
    const round = (v: number) => fmtAmount(v >= 10 ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100);
    return (
        <section className="mt-8">
            <h2 className="group-heading mb-3">{tr('Calculator')}</h2>
            <div className="flex flex-col gap-3">
                <Field id="spray-n" label={tr('Number of sprays')} unit="" value={sprays} onChange={setSprays} />
                <Field id="spray-ml" label={tr('Volume collected')} unit="mL" value={caught} onChange={setCaught} />
                {perSpray != null && <p className={`text-xs tabular-nums ${muted}`}>
                        <Roll text={tr('One spray is {0} mL.', { 0: round(perSpray) })} />
                    </p>}
                <Field id="spray-mg" label={tr('Amount dissolved')} unit="mg" value={amount} onChange={setAmount} />
                <Field id="spray-v" label={tr('Solvent volume')} unit="mL" value={liquid} onChange={setLiquid} />
                <Field id="spray-want" label={tr('Target dose')} unit="mg" value={want} onChange={setWant} />
            </div>
            <div className="mt-4 flex flex-col gap-1.5 text-sm tabular-nums text-[var(--text)]" role="status">
                {each != null && <p>
                        <Roll text={tr('Each spray has {0} mg.', { 0: round(each) })} />
                    </p>}
                {each != null && target != null && <p>
                        <Roll text={tr('{0} mg is {1} sprays.', { 0: round(target), 1: round(target / each) })} />
                    </p>}
                {perSpray != null && target != null && num(liquid) != null && (
                    <p>
                        <Roll text={tr('For one spray to be {0} mg, dissolve {1} mg in {2} mL.', { 0: round(target), 1: round((target / perSpray) * num(liquid)!), 2: round(num(liquid)!) })} />
                    </p>
                )}
                {perSpray == null && <p className={muted}>{tr('Count some sprays into a measuring cup and fill in what they made.')}</p>}
            </div>
        </section>
    );
}

/* ── the pages ──────────────────────────────────────────────────────── */

export function Safer({ topic }: { topic?: SaferTopic }) {
    const all = topics();
    const t = topic ? all[topic] : null;
    useEffect(() => {
        document.title = t ? t.title : tr('Safer use');
    }, [t]);
    if (t)
        return (
            <div className="md:pb-32">
                <PageHeader backTo title={t.title} />
                <article className={`${PAGE_COLUMN} mt-3 pb-12 text-base leading-7 text-[var(--text)]`}>
                    <ul className={bullets}>
                        {t.lines.map(l => (
                            <li key={l}>{l}</li>
                        ))}
                    </ul>
                    {t.links && (
                        <div className={`${settingsSection} mt-6`}>
                            {t.links.map(l => (
                                <Link key={l.label} to={l.to} className={`w-full min-h-12 flex items-center gap-3 py-2.5 no-underline ${rowBleed}`}>
                                    <span className="flex-1 min-w-0 text-sm text-[var(--text)]">{l.label}</span>
                                    <ChevronRight size={16} className={`${muted} shrink-0 opacity-70`} />
                                </Link>
                            ))}
                        </div>
                    )}
                    {t.extra}
                    <Cite className="mt-6" items={t.sources} />
                </article>
            </div>
        );
    return (
        <div className="md:pb-32">
            <PageHeader backTo title={tr('Safer use')} />
            <div className={`${PAGE_COLUMN} mt-3 pb-12`}>
                <div className={settingsSection}>
                    {SAFER_TOPICS.map(id => (
                        <Link key={id} to={{ page: 'safer', topic: id }} className={`w-full min-h-14 flex items-center gap-3 py-2.5 no-underline ${rowBleed}`}>
                            <span className="flex-1 min-w-0">
                                <span className="block text-sm font-medium text-[var(--text)]">{all[id].title}</span>
                                <span className={`mt-0.5 block text-xs ${muted}`}>{all[id].hint}</span>
                            </span>
                            <ChevronRight size={18} className={`${muted} shrink-0 opacity-70`} />
                        </Link>
                    ))}
                </div>
                <div className={`${settingsSection} mt-6`}>
                    <Link to={{ page: 'emergency' }} className={`w-full min-h-14 flex items-center gap-3 py-2.5 no-underline ${rowBleed}`}>
                        <span className="flex-1 min-w-0">
                            <span className="block text-sm font-medium text-[var(--text)]">{tr('In an emergency')}</span>
                            <span className={`mt-0.5 block text-xs ${muted}`}>{tr('Emergency numbers and first aid')}</span>
                        </span>
                        <ChevronRight size={18} className={`${muted} shrink-0 opacity-70`} />
                    </Link>
                </div>
            </div>
        </div>
    );
}
