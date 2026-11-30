// Black tea and green tea, written by hand: drinks taken for their caffeine,
// which nothing the sync reads covers as drinks (PsychonautWiki and TripSit
// have caffeine itself). scripts/sync-substances.mjs adds them to the
// catalogue, beside water.
//
// A dose is what's drunk in one sitting, in mL, and each tea has two rows:
// tea as it's usually brewed, and strong tea (浓茶), brewed long with plenty
// of leaves. The two hold different amounts of caffeine for the same mL, and
// the rows are drawn from that: about 20 mg per 100 mL for ordinary black
// tea and 45 for strong, about 12 for ordinary green and 28 for strong
// (USDA's figures for brewed tea, and what strong brewing is measured to
// draw out), so that each row's heavy level starts at about 200 mg of
// caffeine, the most EFSA calls safe at once for an adult. Timings are
// caffeine's, drunk.
//
// Their words in Chinese are in src/lib/zh-Hant-data.ts and zh-Hans-data.ts,
// under `passages`. What each one does with other things is AI's (the pairs
// below, and src/lib/traits.ts `caffeine` and `tea`), and says so.

import { CAFFEINE_TOLERANCE, TOLERANCE_WARNINGS } from './caffeine-tolerance.mjs';

const EFSA = 'https://www.efsa.europa.eu/en/topics/topic/caffeine';
const NHS_IRON = 'https://www.nhs.uk/conditions/iron-deficiency-anaemia/';
const NHS_PREGNANCY = 'https://www.nhs.uk/pregnancy/keeping-well/foods-to-avoid/';
const IARC = 'https://www.iarc.who.int/media-centre-iarc-news-drinking-very-hot-beverages';
const CAFFEINE_WIKI = 'https://en.wikipedia.org/wiki/Caffeine';

/* ── the dose rail, as scripts/lib/heart-medicines.mjs draws one ────────── */
const fmt = (n) => String(Number(n.toFixed(3)));
const span = ([a, b], unit) => (a === b ? `${fmt(a)} ${unit}` : `${fmt(a)}–${fmt(b)} ${unit}`);
export function rail({ roa, unit = 'mL', light, common, strong, heavy, source = 'USDA, EFSA' }) {
  const lo = light[0] * 0.8;
  const hi = Math.max(heavy * 1.35, common[1] * 2.2);
  return {
    roa,
    source,
    unit,
    light: span(light, unit),
    common: span(common, unit),
    strong: span(strong, unit),
    heavy: `${fmt(heavy)} ${unit}+`,
    commonEstimate: Number(fmt((common[0] + common[1]) / 2)),
    band: { low: common[0], high: common[1] },
    domain: [Number(fmt(lo)), Number(fmt(hi))],
    segments: {
      light: [light[0], light[1]],
      common: [common[0], common[1]],
      strong: [strong[0], strong[1]],
      heavy: [heavy, Number(fmt(hi * 0.96))],
    },
  };
}
const STRONG = 'Oral (strong brew)';
// Caffeine drunk in tea: felt within half an hour, at its highest in the
// blood after about an hour, and halved in about five.
export const TIMES = (roa) => ({ roa, onset: '10–30 min', comeup: '20–45 min', peak: '1–2 h', offset: '2–4 h', afterEffects: '—', total: '4–6 h' });

/* ── what both teas say ─────────────────────────────────────────────────── */

const W = {
  iron: {
    text: 'Tea makes it harder to absorb the iron in plant foods, eggs and iron tablets. If you’re low on iron, vegetarian or vegan, or pregnant, drink tea between meals rather than with them, and leave an hour or two between tea and an iron tablet.',
    source: 'From the NHS.',
    url: NHS_IRON,
  },
  pregnancy: {
    text: 'In pregnancy caffeine is kept under 200 mg a day, about three or four mugs of ordinary tea or two of strong: more raises the chance of a low birth weight and of miscarriage. Caffeine also lingers longer in pregnancy and on the contraceptive pill.',
    source: 'From the NHS.',
    url: NHS_PREGNANCY,
  },
  sleep: {
    text: 'Caffeine takes about five hours to halve in the blood, so strong tea in the afternoon or evening can keep you awake or spoil your sleep without your noticing. Stop a few hours before bed, earlier if you sleep badly.',
    source: 'From EFSA.',
    url: EFSA,
  },
  hot: {
    text: 'Drinks hotter than about 65 °C, as tea is straight from the pot, probably raise the risk of cancer of the oesophagus when drunk that hot often. Let it cool for a few minutes first.',
    source: 'From the IARC (WHO).',
    url: IARC,
  },
  medicines: {
    text: 'The liver clears caffeine with an enzyme, CYP1A2, that some medicines slow, fluvoxamine, ciprofloxacin and the contraceptive pill among them, so the same tea hits harder and lasts longer on them. The other way round, caffeine raises the level of clozapine, and drinking much more or much less tea or coffee than usual can move lithium levels: on either, keep your caffeine steady and tell your doctor if you change it.',
    source: 'From Wikipedia.',
    url: CAFFEINE_WIKI,
  },
};

const ADVISORY = (mugs) =>
  `Caffeine adds up from everything you have: tea, coffee, energy drinks, cola, caffeine pills, and some painkillers and pre-workouts. EFSA puts the safe amount for a healthy adult at up to 400 mg a day and 200 mg at once, about ${mugs} in a day. Caffeine pills and powders are where people get poisoned: a racing or uneven heartbeat, vomiting, shaking, chest pain or a seizure after a lot of caffeine needs an ambulance.`;

const SIDE =
  'Too much caffeine, more likely from strong tea or many cups, makes you jittery, anxious and restless, with a fast heartbeat, a headache, an upset stomach and trouble sleeping. Strong tea on an empty stomach can make you feel sick. Drunk every day, the body gets used to it, and stopping suddenly can bring a headache, tiredness and low mood for a few days. Its tannins can stain the teeth.';

export const BODY = [
  { what: 'absorbed', says: 'Nearly all of its caffeine' },
  { what: 'halfLife', says: 'About 5 h (3–7 h), longer in pregnancy and on the pill, shorter in smokers' },
  { what: 'brokenDown', says: 'In the liver, by CYP1A2, into paraxanthine, theobromine and theophylline' },
  { what: 'leaves', says: 'Through the kidneys, in urine' },
];

export const EFFECTS = [
  { name: 'Stimulation' },
  { name: 'Wakefulness' },
  { name: 'Focus enhancement' },
  { name: 'Increased heart rate' },
  { name: 'Frequent urination' },
  { name: 'Anxiety' },
  { name: 'Insomnia' },
  { name: 'Stomach discomfort' },
];

/* ── what tea mixes badly with, as lib/mix.ts works it out ───────────────
   AI's, the same words the mix checker gives, so the page can name them. */
const MIX = {
  caffeine: 'Both have caffeine, and it adds up. Count every cup and can: past about 200 mg at once or 400 mg in a day, jitters, a racing heart, sickness and lost sleep are likely. Caffeine pills or powder on top of strong tea are where people get poisoned.',
  stimulant: 'The caffeine adds to the stimulant’s push on heart rate, blood pressure and body temperature, and to the jitters and lost sleep. Keep the tea weak and the stimulant dose low, and drink water too.',
  theophylline: 'Theophylline, a medicine for asthma and COPD, is caffeine’s close cousin, with little room between a dose that works and one that poisons. Caffeine adds to its effects on the heart and stomach: keep to the tea you usually drink, and tell your doctor if you change it.',
  lithium: 'Caffeine makes the kidneys pass more lithium, so changing how much tea or coffee you drink can move lithium levels, and cutting down sharply can push them up. Keep your caffeine steady and tell your doctor if you change it.',
  clozapine: 'Caffeine slows how the liver clears clozapine, so a lot of strong tea can raise its level and its side effects. Keep your caffeine steady, and tell your doctor if you change it a lot.',
  fluvoxamine: 'Fluvoxamine stops the liver clearing caffeine, so caffeine lasts several times longer and builds up through the day. A cup or two is usually fine: cut down on strong tea.',
  nadolol: 'Green tea cuts how much nadolol the gut takes up, by about three quarters in one study, so it may not keep blood pressure or the heart rate down. Don’t drink a lot of green tea while taking it, and ask a doctor or pharmacist.',
};
const ai = (substance, status, note) => ({ substance, status, ai: true, note });
const COMBOS = [
  ai('Caffeine', 'Caution', MIX.caffeine),
  ai('Yerba mate', 'Caution', MIX.caffeine),
  ai('Coffee', 'Caution', MIX.caffeine),
  ai('Amphetamines', 'Caution', MIX.stimulant),
  ai('MDMA', 'Caution', MIX.stimulant),
  ai('Cocaine', 'Caution', MIX.stimulant),
  ai('Methylphenidate', 'Caution', MIX.stimulant),
  ai('Ephedrine', 'Caution', MIX.stimulant),
  ai('Theophylline', 'Caution', MIX.theophylline),
  ai('Lithium', 'Caution', MIX.lithium),
  ai('Clozapine', 'Caution', MIX.clozapine),
  ai('Fluvoxamine', 'Caution', MIX.fluvoxamine),
];

const common = {
  category: 'Stimulant',
  form: 'dropper',
  status: 'Documented',
  psychoactiveClass: 'Stimulant',
  halfLife: 'About 5 h (3–7 h), longer in pregnancy and on the pill, shorter in smokers',
  summarySources: 'USDA, EFSA',
  durationSources: 'EFSA',
  durationRows: [TIMES('Oral'), TIMES(STRONG)],
  subjectiveEffects: EFFECTS,
  sideEffects: { text: SIDE, source: 'EFSA, NHS' },
  tolerance: CAFFEINE_TOLERANCE,
};

export const TEAS = [
  {
    id: 'black-tea',
    name: 'Black tea',
    aliases: 'strong tea, stewed tea, builder’s tea, English breakfast, Earl Grey, Assam, Darjeeling, Ceylon tea, Keemun, Lapsang souchong, milk tea, iced tea, Camellia sinensis',
    ...common,
    summary:
      'Black tea is made from the leaves of the tea plant, Camellia sinensis, rolled and left to oxidise until they turn dark, which gives it its colour and its strong, malty taste. Its caffeine wakes you up: an ordinary mug, about 250 mL, holds about 40 to 60 mg, a little over half what a mug of coffee does, and strong tea brewed long with plenty of leaves can hold twice that. It also holds a little L-theanine and theobromine, and tannins that give it its bitter, drying edge.',
    pharmacology: {
      text: 'Its caffeine blocks the brain’s adenosine receptors. Adenosine builds up through the waking day and makes you sleepy, so with it blocked you feel more awake and alert, and the heart beats a little faster. L-theanine, an amino acid found almost only in tea, may take some of the edge off caffeine’s jitters, though a cup holds too little to calm you by itself. Its polyphenols, in black tea mostly theaflavins and thearubigins formed as the leaves oxidise, bind iron in the gut, so less of it is absorbed.',
      source: 'EFSA, Wikipedia',
      kind: 'Caffeinated drink',
      body: BODY,
    },
    uses: {
      text: 'Drunk all over the world, hot or iced, plain or with milk and sugar, to wake up and for the taste. Brewing it longer, with more leaves or with hotter water draws more caffeine and tannin into the cup: a teabag dunked for a minute gives far less than one stewed for five, and tea left stewing in the pot keeps getting stronger. Milk doesn’t change the caffeine.',
      source: 'USDA',
    },
    advisory: ADVISORY('four mugs of strong black tea'),
    warnings: [W.iron, W.pregnancy, W.sleep, ...TOLERANCE_WARNINGS, W.hot, W.medicines],
    doseBasis:
      'Amounts are for one sitting, in mL of tea. An ordinary mug of black tea, 250 mL, holds about 50 mg of caffeine; strong tea, brewed long with plenty of leaves, about twice that. Heavy starts at about 200 mg of caffeine at once, the most EFSA calls safe for an adult, and 400 mg a day in all, coffee and other drinks included.',
    doseMaxTick: 1500,
    doseUnit: 'mL',
    doseRows: [
      rail({ roa: 'Oral', light: [100, 250], common: [250, 500], strong: [500, 1000], heavy: 1000 }),
      rail({ roa: STRONG, light: [50, 150], common: [150, 300], strong: [300, 450], heavy: 450 }),
    ],
    combinations: [ai('Green tea', 'Caution', MIX.caffeine), ...COMBOS],
    helpfulLinks: [
      { title: 'Wikipedia', description: 'Encyclopedia article', url: 'https://en.wikipedia.org/wiki/Black_tea' },
      { title: 'EFSA: Caffeine', description: 'Food safety authority', url: EFSA },
      { title: 'Wikipedia: Caffeine', description: 'Encyclopedia article', url: CAFFEINE_WIKI },
      { title: '維基百科', description: 'zh:Encyclopedia article', url: 'https://zh.wikipedia.org/zh-tw/%E7%B4%85%E8%8C%B6' },
      { title: '维基百科', description: 'zh:Encyclopedia article', url: 'https://zh.wikipedia.org/zh-cn/%E7%BA%A2%E8%8C%B6' },
    ],
  },
  {
    id: 'green-tea',
    name: 'Green tea',
    aliases: 'strong green tea, matcha, sencha, gyokuro, Longjing, Dragon Well, Biluochun, gunpowder tea, jasmine tea, Camellia sinensis',
    ...common,
    summary:
      'Green tea is made from the leaves of the tea plant, Camellia sinensis, heated soon after picking, steamed in Japan or pan-fired in China, so they don’t oxidise and stay green. It has less caffeine than black tea, about 20 to 40 mg in a 250 mL cup, though strong green tea, or matcha, the whole leaf ground and whisked in, holds two or three times that. It’s richer in L-theanine, and in catechins, EGCG above all, which give it its grassy, bitter taste.',
    pharmacology: {
      text: 'Its caffeine blocks the brain’s adenosine receptors. Adenosine builds up through the waking day and makes you sleepy, so with it blocked you feel more awake and alert, and the heart beats a little faster. L-theanine, an amino acid found almost only in tea, may take some of the edge off caffeine’s jitters, though a cup holds too little to calm you by itself. Its catechins, EGCG above all, bind iron in the gut, and they are what green tea extract pills are made of: in the large amounts those hold, they can harm the liver.',
      source: 'EFSA, Wikipedia',
      kind: 'Caffeinated drink',
      body: BODY,
    },
    uses: {
      text: 'Drunk plain, hot or cold, across East Asia and far beyond; matcha is whisked into water or milk. Brewing it cooler, at 70 to 80 °C, and shorter keeps it less bitter; more leaves, hotter water and longer steeping draw out more caffeine and catechins. Green tea extract, sold in capsules for weight loss, isn’t the same as the drink: it holds far more catechins than anyone gets from cups.',
      source: 'USDA, EFSA',
    },
    advisory: ADVISORY('six mugs of strong green tea'),
    warnings: [
      {
        text: 'Green tea extract pills and powders, sold for weight loss and as antioxidants, have harmed the liver, a few times badly enough to need a transplant. EFSA found that 800 mg or more of EGCG a day from supplements raises liver enzymes, more so taken on an empty stomach; tea brewed and drunk isn’t a concern. Yellow skin or eyes, dark urine, or pain under the right ribs after taking it needs a doctor.',
        source: 'From EFSA.',
        url: 'https://www.efsa.europa.eu/en/press/news/180418',
      },
      {
        text: 'Green tea cuts how much nadolol, a beta blocker, the gut takes up: in one study, about 700 mL a day for two weeks lowered its level in the blood by about three quarters. If you take nadolol, don’t drink a lot of green tea, and ask a doctor or pharmacist.',
        source: 'From Clinical Pharmacology & Therapeutics.',
        url: 'https://doi.org/10.1038/clpt.2013.241',
      },
      W.iron,
      W.pregnancy,
      W.sleep,
      ...TOLERANCE_WARNINGS,
      W.hot,
      W.medicines,
    ],
    doseBasis:
      'Amounts are for one sitting, in mL of tea. An ordinary cup of green tea, 250 mL, holds about 30 mg of caffeine; strong green tea, brewed long with plenty of leaves, or matcha, two or three times that (a bowl made with 2 g of matcha, about 60 to 70 mg). Heavy starts at about 150 to 200 mg of caffeine at once, close to the most EFSA calls safe for an adult, and 400 mg a day in all, coffee and other drinks included.',
    doseMaxTick: 2000,
    doseUnit: 'mL',
    doseRows: [
      rail({ roa: 'Oral', light: [150, 300], common: [300, 600], strong: [600, 1200], heavy: 1200 }),
      rail({ roa: STRONG, light: [100, 200], common: [200, 400], strong: [400, 700], heavy: 700 }),
    ],
    combinations: [ai('Black tea', 'Caution', MIX.caffeine), ...COMBOS, ai('Nadolol', 'Caution', MIX.nadolol)],
    helpfulLinks: [
      { title: 'Wikipedia', description: 'Encyclopedia article', url: 'https://en.wikipedia.org/wiki/Green_tea' },
      { title: 'EFSA: Green tea catechins', description: 'Food safety authority', url: 'https://www.efsa.europa.eu/en/press/news/180418' },
      { title: 'EFSA: Caffeine', description: 'Food safety authority', url: EFSA },
      { title: '維基百科', description: 'zh:Encyclopedia article', url: 'https://zh.wikipedia.org/zh-tw/%E7%B6%A0%E8%8C%B6' },
      { title: '维基百科', description: 'zh:Encyclopedia article', url: 'https://zh.wikipedia.org/zh-cn/%E7%BB%BF%E8%8C%B6' },
    ],
  },
];
