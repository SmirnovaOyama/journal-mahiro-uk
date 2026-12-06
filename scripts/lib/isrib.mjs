// ISRIB, written by hand: the small molecule from Peter Walter's lab at UCSF
// that switches the integrated stress response back off by holding eIF2B
// together. Nothing the sync reads covers it (PsychonautWiki and TripSit have
// no page), so it's written here and scripts/sync-substances.mjs adds it to
// the catalogue, the way avizafone and the cough medicines are.
//
// What it is, how it works, the animal studies, the amounts people report
// taking and what they report from it are from the nootropics article
// 寻寻 sent on 2026-12-06 (jile.bid/post-2694.html, read that day), which
// gathers the published work and the r/Isrib threads; the papers it names are
// linked here as citations. Its formula and weight are that article's and
// agree with the structure drawn here (C22H24Cl2N2O4, 451.35 g/mol, RDKit);
// its CAS number is the article's and passes its check digit.
//
// It has never been through a clinical trial and is not approved for people
// anywhere, so there is no label, no clinical dose and no safety data to
// quote. Its rail is the amounts the community reports, said plainly to be
// that and nothing more (`doseBasis`), and the page's warnings say what is
// unknown. `status: 'Limited data'`. Its words in 正體中文 and 简体中文 are in
// src/lib/zh-Hant-data.ts and zh-Hans-data.ts, under `passages`.

const SRC = 'https://jile.bid/post-2694.html';
const SUB = 'https://www.reddit.com/r/Isrib/';
const WIKI = 'https://en.wikipedia.org/wiki/ISRIB';
const SIDRAUSKI = 'https://doi.org/10.7554/eLife.00498';
const CHOU = 'https://doi.org/10.1073/pnas.1707661114';
const KRUKOWSKI = 'https://doi.org/10.7554/eLife.62048';

const report = (substance, status, note) => ({ substance, status, from: 'Community reports', note });

export const ISRIB = [
  {
    id: 'isrib',
    name: 'ISRIB',
    aliases:
      'trans-ISRIB, ISRIB trans isomer, integrated stress response inhibitor, integrative stress response inhibitor, eIF2B activator, ISRIB-A15, A15',
    category: 'Nootropic',
    form: 'capsule',
    status: 'Limited data',
    chemicalClass: 'Bis(4-chlorophenoxyacetamide)',
    psychoactiveClass: 'eIF2B activator',
    toxicity: [
      'no human safety data of any kind',
      'effects on the liver, kidneys and immune system unknown',
      'one 2024 paper found it impairs how cells clear worn-out proteins',
    ],
    halfLife: 'about 8 h in mice; unknown in people',
    summarySources: 'Nootropics article (jile.bid), r/Isrib, published animal studies',
    summary:
      'ISRIB is a research compound found in 2013 in Peter Walter’s laboratory at UCSF. Cells under stress dial their protein-making down and leave it down; ISRIB holds the machine that starts protein-making, eIF2B, together, so the cell picks up again even while the stress signal is still there. In mice that showed up as better memory, and as recovery weeks after a head injury or in old age. In people nothing has been measured: as of 2026 it has never been through a clinical trial, is approved nowhere, and everything written about taking it comes from a few thousand people in communities such as r/Isrib. It is bought as a research chemical, not a medicine.',
    pharmacology: {
      text: 'Four kinases phosphorylate eIF2α when a cell is stressed (PERK for endoplasmic reticulum stress, PKR for viral infection, HRI for lack of heme, GCN2 for lack of amino acids or oxidative stress). Phosphorylated eIF2α stops eIF2B exchanging GDP for GTP, so fewer ribosomes start work, overall protein-making falls and ATF4 rises. That state is the integrated stress response, and left on it tracks with worse memory and mood. ISRIB does not block any of those kinases and is not a PERK inhibitor, though some entries online say so: it binds eIF2B, helps its ten subunits assemble, and restores the exchange, so translation restarts while eIF2α stays phosphorylated. Its effect is bell-shaped, undoing a mildly switched-on response and barely touching a strongly switched-on one, which is also why it did so little harm in animals. The trans isomer is the active one, about a hundred times stronger in cells than the cis (IC50 around 5 nM against 600 nM). After one injection into the abdomen of a mouse, half of it is gone in about eight hours. There are no human pharmacokinetics.',
      source: 'Nootropics article (jile.bid), Sidrauski et al. 2013',
    },
    uses: {
      text: 'None that is approved. In animals it has been reported to sharpen spatial learning and fear memory in healthy mice (2013), to bring back working memory and dendritic spine turnover when given weeks after a traumatic brain injury, with the gain outlasting the drug by over a month (2017), and to undo age-related memory loss in old mice after a short course (2020). Cell and animal work has also looked at neuroprotection, ageing, depressive-like and anxious behaviour, lung fibrosis and more; all of it is preclinical and none of it is an indication in people. The people who take it, as they describe themselves, are mostly living with a head injury, a concussion, trouble thinking or feeling after a stroke, or long stretches of stress, fatigue and brain fog. A close analogue called A15 (ISRIB-A15, with a second chlorine on each ring) is reported to be more fat-soluble, to get into the brain better, and to hit harder at the same amount, with more insomnia, head throbbing and hypnic jerks; A16, A17 and ZZL-7 come up too.',
      source: 'Nootropics article (jile.bid), r/Isrib',
      routes: 'Oral, Sublingual, Insufflated',
    },
    sideEffects: {
      text: 'Shorter sleep, waking early and more hunger come up often enough to look like part of how it works, hunger because GCN2 stays switched on after a dose. Community reports also describe insomnia or, the other way round, sleepiness; headache, and a throbbing or hot feeling in the head; jerks while falling asleep; anxiety going up and down; and a pounding heart. Some healthy people who sleep enough report feeling nothing at all. DMSO, which it is usually dissolved in, carries its own: a body odour that lasts days, and patches of dead skin reported after injecting DMSO under the skin.',
      source: 'r/Isrib, as the nootropics article gathers them',
    },
    advisory:
      'Nothing here comes from a trial: no one has measured what it does in a person, what a safe amount is, or what months of it do to a liver, a kidney or an immune system. Its effect is bell-shaped, so more is not more, and taking more to feel something is the one move the pharmacology argues against. Because it quiets a response the body uses against viruses, reports advise leaving it alone while ill or inflamed, and when short of sleep. It is sold as a research chemical, so what arrives may not be what the label says and purity is often only the seller’s word.',
    warnings: [
      {
        text: 'There is no human data. As of 2026 ISRIB has not been approved for use in people anywhere and no clinical trial has reported on it, so there is no clinical dose, no known safe amount, and nothing known about what it does to the liver, kidneys or immune system. Everything written here about taking it comes from people describing their own use.',
        source: 'From the nootropics article.',
        url: SRC,
      },
      {
        text: 'A 2024 paper in Communications Biology reported that ISRIB gets in the way of the ubiquitin-proteasome system, how cells break down proteins they are finished with, in both cells and mice. What that means over months of use is not known.',
        source: 'From the nootropics article.',
        url: SRC,
      },
      {
        text: 'Its effect on the stress response is bell-shaped: it reverses a mildly switched-on response and does little to a strongly switched-on one. A larger amount is therefore not a stronger effect, and raising it is not the answer to feeling nothing.',
        source: 'From the nootropics article.',
        url: SRC,
      },
      {
        text: 'The integrated stress response is part of how a cell answers a viral infection, and ISRIB quiets it. Most reports advise against taking it while infected or inflamed, while short of sleep, or alongside strong stimulants or psychedelics.',
        source: 'From the nootropics article.',
        url: SRC,
      },
      {
        text: 'Shorter sleep, waking early and sharper hunger are the common reactions, and insomnia, headache, a throbbing head, jerks while falling asleep, anxiety swings and palpitations all come up in reports. People taking A15 describe the same things more strongly.',
        source: 'From r/Isrib.',
        url: SUB,
      },
      {
        text: 'It does not dissolve in water, so it is taken in DMSO, PEG-400 or MCT oil. DMSO carries a body odour that lasts for days, and patches of dead skin have been reported after injecting it under the skin: nobody should be injecting this.',
        source: 'From the nootropics article.',
        url: SRC,
      },
      {
        text: 'It is sold as a research chemical. Reagent suppliers sell milligrams for hundreds of yuan, and the cheap direct sellers named in the community are argued over for purity and for whether the powder is even the right compound, with buyers asking for a third-party certificate of analysis.',
        source: 'From the nootropics article.',
        url: SRC,
      },
    ],
    doseBasis:
      'These are the amounts people in the community report taking, gathered by the nootropics article. They are not a clinical dose, nobody has measured them in a person, and the article says as much. Swallowed, reports start at 5 to 10 mg and the usual range is 20 to 35 mg. Held under the tongue or taken into the nose, dissolved first in DMSO, PEG-400 or MCT oil, a third to a half as much is reported to do the same, commonly 10 to 20 mg, with some reports as low as 1 mg a day. The community’s habit is a course of three to five days, no more than one course a month, rather than taking it every day; one long account is 1.5 g over 87 days, about 17 mg a day. Since its effect is bell-shaped, past some point more does nothing: the ranges above are where people stopped, not where it stops working.',
    doseMaxTick: 80,
    doseUnit: 'mg',
    doseRows: [
      {
        roa: 'Oral',
        source: 'Community reports (r/Isrib)',
        unit: 'mg',
        threshold: '5 mg',
        light: '10–20 mg',
        common: '20–35 mg',
        strong: '35–50 mg',
        heavy: '50 mg+',
        commonEstimate: 27.5,
        band: { low: 20, high: 35 },
        domain: [4, 75],
        segments: { light: [10, 20], common: [20, 35], strong: [35, 50], heavy: [50, 72] },
      },
      {
        // A third to a half of the swallowed amount, which is how the
        // reports put it, with the common band the one they name (10–20 mg).
        roa: 'Sublingual',
        source: 'Community reports (r/Isrib)',
        unit: 'mg',
        threshold: '1 mg',
        light: '5–10 mg',
        common: '10–20 mg',
        strong: '20–25 mg',
        heavy: '25 mg+',
        commonEstimate: 15,
        band: { low: 10, high: 20 },
        domain: [0.8, 37.5],
        segments: { light: [5, 10], common: [10, 20], strong: [20, 25], heavy: [25, 36] },
      },
    ],
    durationSources: 'Community reports (r/Isrib)',
    durationRows: [
      {
        roa: 'Oral',
        onset: '30–60 min',
        peak: '2–4 h',
        total: '8–12 h',
        source: { name: 'Community reports, as the nootropics article gathers them', url: SRC },
      },
      {
        roa: 'Sublingual',
        onset: '5–15 min',
        total: '4–8 h',
        source: { name: 'Community reports, as the nootropics article gathers them', url: SRC },
      },
    ],
    subjectiveEffects: [
      { name: 'Insomnia' },
      { name: 'Appetite enhancement' },
      { name: 'Headache' },
      { name: 'Anxiety' },
      { name: 'Increased heart rate' },
      { name: 'Motivation enhancement' },
      { name: 'Thought organization' },
      { name: 'Focus enhancement' },
    ],
    combinations: [
      report(
        'Stimulants',
        'Caution',
        'Most reports advise against taking it with strong stimulants: insomnia, anxiety and palpitations are what people already report from it alone.'
      ),
      report(
        'Psychedelics',
        'Caution',
        'Most reports advise against taking it with psychedelics. Nothing is documented either way, and neither is understood in this combination.'
      ),
      report(
        'Caffeine',
        'Caution',
        'It shortens sleep and brings people awake early on its own, which caffeine adds to.'
      ),
    ],
    formula: 'C22H24Cl2N2O4',
    molarMass: 451.35,
    helpfulLinks: [
      { title: '益智药物 - ISRIB', description: 'The nootropics article this entry is written from', url: SRC },
      { title: 'r/Isrib', description: 'The community the reports come from', url: SUB },
      { title: 'Wikipedia', description: 'Encyclopedia article', url: WIKI },
    ],
    citations: [
      {
        title: 'Sidrauski et al. 2013: Pharmacological brake-release of mRNA translation enhances cognitive memory',
        url: SIDRAUSKI,
      },
      {
        title: 'Chou et al. 2017: Inhibition of the integrated stress response reverses cognitive deficits after traumatic brain injury',
        url: CHOU,
      },
      {
        title: 'Krukowski et al. 2020: Small molecule cognitive enhancer reverses age-related memory decline in mice',
        url: KRUKOWSKI,
      },
    ],
  },
];
