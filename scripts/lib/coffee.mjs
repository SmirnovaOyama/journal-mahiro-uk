// Coffee, written by hand like the teas (scripts/lib/teas.mjs), whose dose
// rail, timings and body it borrows: a drink taken for its caffeine.
//
// A dose is what's drunk in one sitting, in mL, with a row for each kind
// whose caffeine in 100 mL differs enough to matter, as Monster's cans do:
//   filter or Americano  ~45 mg   EFSA (90 mg in 200 mL)
//   instant              ~40 mg   Health Canada (76-106 mg in 237 mL), EFSA
//   milky coffee         ~35 mg   Hong Kong CFS (latte 300, cappuccino 390 mg/L)
//   cold brew            ~60 mg   ready to drink; 48-180 mg in reviews
//   espresso             ~130 mg  EFSA (80 mg in 60 mL)
//   decaf                ~2 mg    EFSA (4 mg in 200 mL), McCusker 2006
// Each row's heavy level starts at about 200 mg, the most EFSA calls safe at
// once for an adult, except decaf's, which can't get there. Kinds that differ
// less from each other than one shop's cup from another's (drip, pour-over,
// cafetière, Americano) share a row rather than pretend to a precision
// coffee doesn't have. Timings are caffeine's, drunk, and
// its tolerance is caffeine's (scripts/lib/caffeine-tolerance.mjs).
//
// Its words in Chinese are in src/lib/zh-Hant-data.ts and zh-Hans-data.ts.
// What it does with other things is AI's (the pairs below, and
// src/lib/traits.ts `caffeine` and `coffee`), and says so.

import { CAFFEINE_TOLERANCE, TOLERANCE_WARNINGS } from './caffeine-tolerance.mjs';
import { rail, TIMES, BODY, EFFECTS } from './teas.mjs';

const EFSA = 'https://www.efsa.europa.eu/en/topics/topic/caffeine';
const NHS_PREGNANCY = 'https://www.nhs.uk/pregnancy/keeping-well/foods-to-avoid/';
const IARC = 'https://www.iarc.who.int/media-centre-iarc-news-drinking-very-hot-beverages';
const CAFFEINE_WIKI = 'https://en.wikipedia.org/wiki/Caffeine';
const CAFESTOL_WIKI = 'https://en.wikipedia.org/wiki/Cafestol';
const FILTER = 'Oral (filter)';
const INSTANT = 'Oral (instant)';
const MILKY = 'Oral (milky coffee)';
const COLD = 'Oral (cold brew)';
const ESPRESSO = 'Oral (espresso)';
const DECAF = 'Oral (decaf)';
const HEALTH_CANADA = 'https://www.canada.ca/en/health-canada/services/food-nutrition/food-safety/food-additives/caffeine-foods.html';
const CFS_HK = 'https://www.cfs.gov.hk/english/programme/programme_rafs/programme_rafs_fci_01_04.html';
const BREW_REVIEW = 'https://www.mdpi.com/2076-3417/14/23/11395';
const DECAF_STUDY = 'https://pubmed.ncbi.nlm.nih.gov/17132260/';

const MIX = {
  caffeine: 'Both have caffeine, and it adds up. Count every cup and can: past about 200 mg at once or 400 mg in a day, jitters, a racing heart, sickness and lost sleep are likely. Caffeine pills or powder on top of strong tea are where people get poisoned.',
  stimulant: 'Coffee’s caffeine adds to the stimulant’s push on heart rate, blood pressure and body temperature, and to the jitters and lost sleep. Keep to one ordinary cup, skip the espresso, and drink water too.',
  theophylline: 'Theophylline, a medicine for asthma and COPD, is caffeine’s close cousin, with little room between a dose that works and one that poisons. Coffee’s caffeine adds to its effects on the heart and stomach: keep to the coffee you usually drink, and tell your doctor if you change it.',
  lithium: 'Caffeine makes the kidneys pass more lithium, so changing how much coffee you drink can move lithium levels, and cutting down sharply can push them up. Keep your caffeine steady and tell your doctor if you change it.',
  clozapine: 'Caffeine slows how the liver clears clozapine, so a lot of coffee can raise its level and its side effects. Keep your caffeine steady, and tell your doctor if you change it a lot.',
  fluvoxamine: 'Fluvoxamine stops the liver clearing caffeine, so caffeine lasts several times longer and builds up through the day. A cup is usually fine: cut down on the rest, espresso above all.',
};
const ai = (substance, status, note) => ({ substance, status, ai: true, note });

export const COFFEE = [
  {
    id: 'coffee',
    name: 'Coffee',
    aliases: 'espresso, filter coffee, drip coffee, instant coffee, Americano, latte, cappuccino, flat white, mocha, macchiato, cold brew, iced coffee, French press, cafetière, moka pot, Turkish coffee, arabica, robusta, Coffea',
    category: 'Stimulant',
    form: 'dropper',
    status: 'Documented',
    psychoactiveClass: 'Stimulant',
    halfLife: 'About 5 h (3–7 h), longer in pregnancy and on the pill, shorter in smokers',
    tolerance: CAFFEINE_TOLERANCE,
    summarySources: 'EFSA, NHS',
    durationSources: 'EFSA',
    durationRows: [FILTER, INSTANT, MILKY, COLD, ESPRESSO, DECAF].map(TIMES),
    subjectiveEffects: EFFECTS,
    sideEffects: {
      text: 'Too much caffeine, more likely from big or strong cups or many of them, makes you jittery, anxious and restless, with a fast heartbeat, a headache, an upset stomach and trouble sleeping. Coffee can bring on heartburn and send you to the toilet. Drunk every day, the body gets used to it, and stopping suddenly can bring a headache, tiredness and low mood for a few days. It can stain the teeth.',
      source: 'EFSA, NHS',
    },
    summary:
      'Coffee is brewed from the roasted, ground seeds of the coffee plant, arabica or the stronger robusta, and it’s where most adults get their caffeine. EFSA puts a 200 mL cup of filter coffee at about 90 mg and a 60 mL espresso at about 80 mg, and the NHS a cup of instant at about 100 mg; coffee-shop cups can hold more. Robusta beans hold about twice the caffeine of arabica, and decaf only a few mg a cup.',
    pharmacology: {
      text: 'Its caffeine blocks the brain’s adenosine receptors. Adenosine builds up through the waking day and makes you sleepy, so with it blocked you feel more awake and alert, and the heart beats a little faster. Coffee also holds chlorogenic acids, which give it some of its bitterness, and, when it isn’t filtered through paper, the oils cafestol and kahweol, which raise cholesterol.',
      source: 'EFSA, Wikipedia',
      kind: 'Caffeinated drink',
      body: BODY,
    },
    uses: {
      text: 'Drunk hot or iced, black or with milk and sugar, to wake up and for the taste: filter or drip, instant, cafetière, moka pot, Turkish coffee, cold brew, and espresso and what’s made from it, Americano, latte, cappuccino and flat white. A milky coffee’s caffeine is its espresso shots’: the milk adds none. Coffee-shop cups are often large, with two shots or more, and cold brew can be strong.',
      source: 'EFSA, NHS',
    },
    advisory:
      'Caffeine adds up from everything you have: coffee, tea, energy drinks, cola, caffeine pills, and some painkillers and pre-workouts. EFSA puts the safe amount for a healthy adult at up to 400 mg a day and 200 mg at once, about four 200 mL cups of filter coffee or five espressos in a day. Caffeine pills and powders are where people get poisoned: a racing or uneven heartbeat, vomiting, shaking, chest pain or a seizure after a lot of caffeine needs an ambulance.',
    warnings: [
      {
        text: 'In pregnancy caffeine is kept under 200 mg a day, about two cups of instant coffee, and filter or coffee-shop coffee can hold more: more raises the chance of a low birth weight and of miscarriage. Caffeine also lingers longer in pregnancy and on the contraceptive pill.',
        source: 'From the NHS.',
        url: NHS_PREGNANCY,
      },
      {
        text: 'Caffeine takes about five hours to halve in the blood, so coffee in the afternoon or evening can keep you awake or spoil your sleep without your noticing. Stop a few hours before bed, earlier if you sleep badly.',
        source: 'From EFSA.',
        url: EFSA,
      },
      ...TOLERANCE_WARNINGS,
      {
        text: 'Coffee that isn’t filtered through paper, from a cafetière, Turkish or boiled coffee and, less so, espresso, keeps the coffee oils cafestol and kahweol, which raise LDL cholesterol when drunk often. If your cholesterol is high, paper-filtered or instant coffee is the better choice.',
        source: 'From Wikipedia.',
        url: CAFESTOL_WIKI,
      },
      {
        text: 'Drinks hotter than about 65 °C, as coffee is fresh from the machine, probably raise the risk of cancer of the oesophagus when drunk that hot often. Let it cool for a few minutes first.',
        source: 'From the IARC (WHO).',
        url: IARC,
      },
      {
        text: 'The liver clears caffeine with an enzyme, CYP1A2, that some medicines slow, fluvoxamine, ciprofloxacin and the contraceptive pill among them, so the same coffee hits harder and lasts longer on them. The other way round, caffeine raises the level of clozapine, and drinking much more or much less tea or coffee than usual can move lithium levels: on either, keep your caffeine steady and tell your doctor if you change it.',
        source: 'From Wikipedia.',
        url: CAFFEINE_WIKI,
      },
    ],
    doseBasis:
      'Amounts are for one sitting, in mL of the coffee picked above. Each kind’s amounts are drawn from its own caffeine in 100 mL, so that heavy starts at about 200 mg of caffeine at once, the most EFSA calls safe for an adult, and 400 mg a day in all, tea and other drinks included. Coffee’s caffeine varies a lot with the beans, the brewing and the shop, so the same kind can hold half or twice as much: these are rough. Decaf can’t reach 200 mg, and its levels are only how much is drunk.',
    doseMaxTick: 1000,
    doseUnit: 'mL',
    doseRows: [
      {
        ...rail({ roa: FILTER, light: [100, 200], common: [200, 300], strong: [300, 450], heavy: 450, source: 'EFSA' }),
        note: 'Filter, drip, pour-over, cafetière and Americano: about 45 mg of caffeine in 100 mL, 90 mg in a 200 mL cup, so 200 mg in about 450 mL. A big coffee-shop cup can hold twice that.',
      },
      {
        ...rail({ roa: INSTANT, light: [100, 250], common: [250, 350], strong: [350, 500], heavy: 500, source: 'Health Canada, EFSA' }),
        note: 'Instant, a spoonful stirred into hot water: about 30 to 45 mg of caffeine in 100 mL, so 200 mg in about 500 mL. A heaped spoon or two holds more.',
      },
      {
        ...rail({ roa: MILKY, light: [150, 300], common: [300, 450], strong: [450, 550], heavy: 550, source: 'Hong Kong Centre for Food Safety' }),
        note: 'Latte, cappuccino, flat white and mocha, by the whole cup, milk and all: about 30 to 40 mg of caffeine in 100 mL in coffee-shop cups, from one or two shots of espresso, so 200 mg in about 550 mL. An extra shot adds more.',
      },
      {
        ...rail({ roa: COLD, light: [100, 175], common: [175, 250], strong: [250, 330], heavy: 330, source: 'Applied Sciences' }),
        note: 'Cold brew, steeped cold for many hours: from about 50 to 180 mg of caffeine in 100 mL, as strong as it’s made. These amounts are for about 60, a usual ready-to-drink one, so 200 mg in about 330 mL. Concentrate, meant to be topped up with water or milk, holds far more: read the label.',
      },
      {
        ...rail({ roa: ESPRESSO, light: [20, 40], common: [40, 80], strong: [80, 150], heavy: 150, source: 'EFSA' }),
        note: 'Espresso, straight or as a shot in something: about 130 mg of caffeine in 100 mL, 80 mg in a 60 mL double, so 200 mg in about 150 mL. For a milky one, pick milky coffee instead.',
      },
      {
        ...rail({ roa: DECAF, light: [100, 250], common: [250, 500], strong: [500, 1000], heavy: 1000, source: 'EFSA, J Anal Toxicol' }),
        says: {
          below: 'A few sips of decaf: hardly any caffeine at all.',
          light: 'A cup of decaf: about 2 to 5 mg of caffeine, too little for most people to feel.',
          common: 'A mug or two of decaf: about 5 to 10 mg of caffeine, far less than one espresso.',
          strong: 'Several cups of decaf: about 10 to 20 mg of caffeine, still well under one ordinary cup of coffee.',
          heavy: 'A litre or more of decaf: about 20 to 30 mg of caffeine, still less than one ordinary cup. Only the very sensitive, or those told to avoid caffeine altogether, need to count it.',
        },
        note: 'Decaf isn’t caffeine-free: about 2 mg of caffeine in 100 mL, and up to about 15 mg in a big coffee-shop cup. Even a litre holds well under 200 mg, so these levels are only how much is drunk.',
      },
    ],
    combinations: [
      ai('Caffeine', 'Caution', MIX.caffeine),
      ai('Black tea', 'Caution', MIX.caffeine),
      ai('Green tea', 'Caution', MIX.caffeine),
      ai('Monster Energy', 'Caution', MIX.caffeine),
      ai('Yerba mate', 'Caution', MIX.caffeine),
      ai('Amphetamines', 'Caution', MIX.stimulant),
      ai('MDMA', 'Caution', MIX.stimulant),
      ai('Cocaine', 'Caution', MIX.stimulant),
      ai('Methylphenidate', 'Caution', MIX.stimulant),
      ai('Ephedrine', 'Caution', MIX.stimulant),
      ai('Theophylline', 'Caution', MIX.theophylline),
      ai('Lithium', 'Caution', MIX.lithium),
      ai('Clozapine', 'Caution', MIX.clozapine),
      ai('Fluvoxamine', 'Caution', MIX.fluvoxamine),
    ],
    helpfulLinks: [
      { title: 'Wikipedia', description: 'Encyclopedia article', url: 'https://en.wikipedia.org/wiki/Coffee' },
      { title: 'EFSA: Caffeine', description: 'Food safety authority', url: EFSA },
      { title: 'Wikipedia: Caffeine', description: 'Encyclopedia article', url: CAFFEINE_WIKI },
      { title: 'Health Canada: Caffeine in foods', description: 'Food safety authority', url: HEALTH_CANADA },
      { title: 'Hong Kong Centre for Food Safety: Caffeine in coffee', description: 'Food safety authority', url: CFS_HK },
      { title: 'Applied Sciences: Caffeine by brewing method', description: 'Research article', url: BREW_REVIEW },
      { title: 'J Anal Toxicol: Caffeine in decaf', description: 'Research article', url: DECAF_STUDY },
      { title: '維基百科', description: 'zh:Encyclopedia article', url: 'https://zh.wikipedia.org/zh-tw/%E5%92%96%E5%95%A1' },
      { title: '维基百科', description: 'zh:Encyclopedia article', url: 'https://zh.wikipedia.org/zh-cn/%E5%92%96%E5%95%A1' },
    ],
  },
];
