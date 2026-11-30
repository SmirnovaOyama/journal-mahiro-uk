// Caffeine's tolerance, shared by everything that's drunk or taken for its
// caffeine: caffeine itself and yerba mate (scripts/sync-substances.mjs),
// black and green tea (scripts/lib/teas.mjs) and Monster Energy
// (scripts/lib/energy-drinks.mjs), so each says the same and the journal's
// tolerance chart draws a bar for every one of them.
//
// How fast it builds is from Robertson et al. 1981 (J Clin Invest), where
// tolerance to caffeine's effects on blood pressure, heart rate and stress
// hormones was near complete within 1 to 4 days of taking it daily. Half
// tolerance and back to normal are PsychonautWiki's for caffeine (3 to 7
// days, 1 to 2 weeks). What stopping does is from Juliano and Griffiths'
// 2004 review of caffeine withdrawal (Psychopharmacology).
//
// The words in Chinese are in src/lib/zh-Hant-data.ts and zh-Hans-data.ts.

export const ROBERTSON = 'https://doi.org/10.1172/JCI110124';
export const JULIANO = 'https://pubmed.ncbi.nlm.nih.gov/15448977/';

const BUILDS = 'Within 1 - 4 days of daily use';

export const CAFFEINE_TOLERANCE = {
  buildUp: BUILDS,
  reset: '1 - 2 weeks',
  milestones: [
    { label: 'Full tolerance', value: BUILDS, tone: 'danger' },
    { label: 'Half tolerance', value: '3 - 7 days', tone: 'warning' },
    { label: 'Baseline', value: '1 - 2 weeks', tone: 'positive' },
  ],
  crossTolerances: [{ group: 'Cross-tolerance', items: ['Coffee, tea, energy drinks, cola and anything else with caffeine'] }],
};

export const TOLERANCE_WARNINGS = [
  {
    text: 'Taken every day, caffeine soon does less: in a study of people given it daily, its push on blood pressure, heart rate and stress hormones had almost gone within 1 to 4 days. It all counts together, coffee, tea, energy drinks and cola alike, so a regular coffee drinker gets less from a can or a strong tea too. Having more to get the old kick back only adds up toward the 400 mg a day EFSA calls safe.',
    source: 'From The Journal of Clinical Investigation.',
    url: ROBERTSON,
  },
  {
    text: 'Stopping after having it every day, even about 100 mg a day, one mug of coffee or two of ordinary tea, can bring a headache, tiredness, low mood and trouble concentrating. It starts 12 to 24 hours after the last, is worst on the first or second day and lasts 2 to 9 days; about half get a headache. Cutting down a little at a time over a week or two avoids most of it.',
    source: 'From Psychopharmacology.',
    url: JULIANO,
  },
];
