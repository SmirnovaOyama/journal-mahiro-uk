// Monster Energy (魔爪), written by hand: a drink taken for its caffeine, as
// black and green tea are (scripts/lib/teas.mjs), which nothing the sync
// reads covers as a drink. scripts/sync-substances.mjs adds it to the
// catalogue, beside the teas.
//
// A dose is what's drunk in one sitting, in mL, of one of the cans below
// (CANS): the green original, the white Ultra, the Juice ones, Rehab and the
// coffee ones, each a route with its can's colour. Each row is drawn from
// that can's caffeine per 100 mL (UK labels, and US figures for Rehab and
// Java), so that heavy starts at about 200 mg of caffeine, the most EFSA
// calls safe at once for an adult. The caffeine in a can differs from
// country to country, and the doseBasis says to count by the can's own
// label. Timings are caffeine's, drunk.
//
// Its words in Chinese are in src/lib/zh-Hant-data.ts and zh-Hans-data.ts,
// under `passages`. What it does with other things is AI's (the pairs
// below, and src/lib/traits.ts `caffeine` and `energy`), and says so.

import { CAFFEINE_TOLERANCE, TOLERANCE_WARNINGS } from './caffeine-tolerance.mjs';

const EFSA = 'https://www.efsa.europa.eu/en/topics/topic/caffeine';
const CDC_ALCOHOL = 'https://www.cdc.gov/alcohol/about-alcohol-use/alcohol-caffeine.html';
const NHS_SUGAR = 'https://www.nhs.uk/live-well/eat-well/food-types/how-does-sugar-in-our-diet-affect-our-health/';
const NHS_PREGNANCY = 'https://www.nhs.uk/pregnancy/keeping-well/foods-to-avoid/';
const ENERGY_WIKI = 'https://en.wikipedia.org/wiki/Energy_drink';
const CAFFEINE_WIKI = 'https://en.wikipedia.org/wiki/Caffeine';
const MONSTER = 'https://www.monsterenergy.com/en-ie/energy-drinks/monster-energy/original-green/';

/* ── the dose rail, as scripts/lib/teas.mjs draws one ───────────────────── */
const fmt = (n) => String(Number(n.toFixed(3)));
const span = ([a, b], unit) => (a === b ? `${fmt(a)} ${unit}` : `${fmt(a)}–${fmt(b)} ${unit}`);
function rail({ roa, unit = 'mL', light, common, strong, heavy, source = 'Monster Energy, EFSA' }) {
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

/* ── the cans, by colour ─────────────────────────────────────────────────
   Each line is a route of its own (scripts/lib/teas.mjs does the same with
   strong tea), so a dose is logged against the can it was, and each has its
   own rail, drawn from that can's caffeine per 100 mL so that heavy starts
   at about 200 mg. `swatch` is the can's colour, shown beside its name. */
const TIMES = (roa) => ({ roa, onset: '10–30 min', comeup: '20–45 min', peak: '1–2 h', offset: '2–4 h', afterEffects: '—', total: '4–6 h' });
const r5 = (n) => Math.round(n / 5) * 5;
/** A rail from a can's caffeine in 100 mL: light from 32 mg, common from 80,
 *  strong from 160 (a whole UK can), heavy from 200. */
const byCaffeine = (roa, perDl, source) =>
  rail({
    roa,
    ...(source ? { source } : {}),
    light: [r5(3200 / perDl), r5(8000 / perDl)],
    common: [r5(8000 / perDl), r5(16000 / perDl)],
    strong: [r5(16000 / perDl), r5(20000 / perDl)],
    heavy: r5(20000 / perDl),
  });
const CANS = [
  {
    roa: 'Oral (Original)',
    swatch: '#78be20',
    caffeine: 32,
    note: 'The original, a black can with the green claw: 32 mg of caffeine and about 11 g of sugar in 100 mL, so 160 mg and 54 g in a 500 mL can.',
  },
  {
    roa: 'Oral (Ultra)',
    swatch: '#f4f4f2',
    caffeine: 30,
    source: 'Sainsbury’s, EFSA',
    note: 'Ultra, the white can and its other colours, all without sugar: about 30 mg of caffeine in 100 mL, 150 mg in a 500 mL can in the UK, and 140 to 150 mg in a 473 mL can in the US.',
  },
  {
    roa: 'Oral (Juice)',
    swatch: '#ef5ba1',
    caffeine: 32,
    source: 'Sainsbury’s, EFSA',
    note: 'The Juice ones, part fruit juice, such as the pink Pipeline Punch and Mango Loco: 32 mg of caffeine and 7 to 11 g of sugar in 100 mL, so 160 mg and 35 to 55 g in a 500 mL can.',
  },
  {
    roa: 'Oral (Rehab)',
    swatch: '#f2c84b',
    caffeine: 35,
    source: 'Caffeine Informer, EFSA',
    note: 'Rehab, tea and lemonade, not fizzy, mostly sold in the US: about 35 mg of caffeine and under 1 g of sugar in 100 mL, so 160 mg in a 458 mL can.',
  },
  {
    roa: 'Oral (Java)',
    swatch: '#7a4a2a',
    caffeine: 45,
    source: 'Caffeine Informer, EFSA',
    note: 'The coffee ones, Java Monster, sold in the US: about 45 mg of caffeine and 8 g of sugar in 100 mL, so 200 mg in a 443 mL can, heavy in one can. Java Monster 300 holds 300 mg.',
  },
];

/* ── what it mixes badly with, as lib/mix.ts works it out ────────────────
   AI's, the same words the mix checker gives, so the page can name them. */
const MIX = {
  caffeine: 'Both have caffeine, and it adds up. A 500 mL can of Monster already holds about 160 mg: past about 200 mg at once or 400 mg in a day, jitters, a racing heart, sickness and lost sleep are likely. Caffeine pills or powder on top of energy drinks are where people get poisoned.',
  stimulant: 'An energy drink’s caffeine adds to the stimulant’s push on heart rate, blood pressure and body temperature, and to the jitters and lost sleep. Energy drinks on top of a stimulant, more than one can, or with dancing in the heat, are how the heart gets pushed too far: skip the can, or keep to one, and drink water.',
  alcohol: 'Caffeine doesn’t sober you up: alcohol affects your body just as much, but you can feel less drunk than you are, so people mixing the two tend to drink more, binge and take risks, such as driving. Don’t mix them; if you do, count every drink, and drink water between them.',
  theophylline: 'Theophylline, a medicine for asthma and COPD, is caffeine’s close cousin, with little room between a dose that works and one that poisons. A can of Monster holds a lot of caffeine, which adds to its effects on the heart and stomach: avoid energy drinks on it, or ask your doctor.',
  lithium: 'Caffeine makes the kidneys pass more lithium, so starting or stopping energy drinks can move lithium levels, and cutting down sharply can push them up. Keep your caffeine steady and tell your doctor if you change it.',
  clozapine: 'Caffeine slows how the liver clears clozapine, so energy drinks can raise its level and its side effects. Keep your caffeine steady, and tell your doctor if you change it a lot.',
  fluvoxamine: 'Fluvoxamine stops the liver clearing caffeine, so caffeine lasts several times longer and builds up through the day. A whole can of an energy drink is a lot on it: have a small amount, or something without caffeine.',
};
const ai = (substance, status, note) => ({ substance, status, ai: true, note });

export const ENERGY_DRINKS = [
  {
    id: 'monster-energy',
    name: 'Monster Energy',
    aliases: 'Monster, energy drink, Monster Ultra, Monster Zero Sugar, Ultra White, Juice Monster, Pipeline Punch, Mango Loco, Java Monster, Monster Rehab, Monster Reserve, Monster Mega, taurine drink',
    category: 'Stimulant',
    form: 'dropper',
    status: 'Documented',
    psychoactiveClass: 'Stimulant',
    halfLife: 'About 5 h (3–7 h), longer in pregnancy and on the pill, shorter in smokers',
    tolerance: CAFFEINE_TOLERANCE,
    summarySources: 'Monster Energy, EFSA',
    durationSources: 'EFSA',
    durationRows: CANS.map((c) => TIMES(c.roa)),
    subjectiveEffects: [
      { name: 'Stimulation' },
      { name: 'Wakefulness' },
      { name: 'Focus enhancement' },
      { name: 'Increased heart rate' },
      { name: 'Frequent urination' },
      { name: 'Anxiety' },
      { name: 'Insomnia' },
      { name: 'Stomach discomfort' },
    ],
    sideEffects: {
      text: 'Too much caffeine, more likely from a second can or a can on top of coffee, makes you jittery, anxious and restless, with a fast or pounding heartbeat, a headache, an upset stomach and trouble sleeping. Drunk fast, on an empty stomach, it can make you feel sick. When the caffeine and sugar wear off you can feel more tired than before. Drunk every day, the body gets used to it, and stopping suddenly can bring a headache, tiredness and low mood for a few days. The sugary ones are acidic and sweet together, which is hard on the teeth.',
      source: 'EFSA, NHS',
    },
    summary:
      'Monster Energy (魔爪) is a fizzy energy drink, first sold in the US in 2002 and now one of the biggest in the world. A 500 mL can of the original green one holds 160 mg of caffeine, about as much as two cups of coffee, and 54 g of sugar. Ultra and Zero Sugar have about the same caffeine, sweetened without sugar, and the Juice ones are part fruit juice. It also holds taurine, B vitamins, ginseng, L-carnitine and glucuronolactone. Can sizes and caffeine differ by country: 500 mL in the UK and Europe, 473 mL in the US, 355 mL in Taiwan and 330 mL in mainland China, so read the can.',
    pharmacology: {
      text: 'What it does is its caffeine’s. Caffeine blocks the brain’s adenosine receptors. Adenosine builds up through the waking day and makes you sleepy, so with it blocked you feel more awake and alert, and the heart beats a little faster. The sugar in the original gives a quick lift in blood sugar. Taurine, an amino acid the body makes and gets from meat and fish, is the drink’s other big ingredient, about 2 g in a 500 mL can, but it isn’t a stimulant, and EFSA found that taurine and glucuronolactone, at the levels energy drinks hold, don’t add to the risk of caffeine.',
      source: 'EFSA, Wikipedia',
      kind: 'Caffeinated drink',
      body: [
        { what: 'absorbed', says: 'Nearly all of its caffeine' },
        { what: 'halfLife', says: 'About 5 h (3–7 h), longer in pregnancy and on the pill, shorter in smokers' },
        { what: 'brokenDown', says: 'In the liver, by CYP1A2, into paraxanthine, theobromine and theophylline' },
        { what: 'leaves', says: 'Through the kidneys, in urine' },
      ],
    },
    uses: {
      text: 'Drunk cold, from the can, to stay awake: to study, work late or long shifts, drive, game, or before sport and the gym. The lines differ mostly in taste and sugar: the original and the Juice ones are sugary, Ultra and Zero Sugar use sweeteners, and the coffee ones sold in some countries, Java Monster among them, can hold far more caffeine than the green can. Many people drink it in place of coffee, and some mix it with alcohol, which is a bad idea.',
      source: 'Monster Energy',
    },
    advisory:
      'Caffeine adds up from everything you have: energy drinks, coffee, tea, cola, caffeine pills, and some painkillers and pre-workouts. EFSA puts the safe amount for a healthy adult at up to 400 mg a day and 200 mg at once, about two and a half 500 mL cans of Monster in a day, with nothing else. Caffeine pills and powders on top of energy drinks are where people get poisoned: a racing or uneven heartbeat, chest pain, fainting, vomiting, shaking or a seizure after a lot of caffeine needs an ambulance.',
    warnings: [
      {
        text: 'Don’t mix it with alcohol. Caffeine doesn’t reduce what alcohol does to your body, but it can make you feel less drunk than you are, so people who mix the two tend to drink more, binge and take risks, such as driving or going home with someone they wouldn’t. If you do, count every drink, and don’t drive.',
        source: 'From the CDC.',
        url: CDC_ALCOHOL,
      },
      {
        text: 'Cans sold in the UK and Europe say “High caffeine content. Not recommended for children, pregnant or breastfeeding women, or people sensitive to caffeine.” EFSA puts the safe amount for children and teenagers at 3 mg per kg of body weight a day: one 500 mL can is already more than that for anyone under about 55 kg.',
        source: 'From EFSA.',
        url: EFSA,
      },
      {
        text: 'Energy drinks drunk in large amounts, fast, or with alcohol or other stimulants have been linked to a racing or irregular heartbeat, a jump in blood pressure and, rarely, a heart attack or cardiac arrest, more so in people with a heart condition. If you have a heart rhythm problem, a heart condition or high blood pressure, ask a doctor before drinking them. Chest pain, a fluttering or pounding heartbeat that won’t settle, or fainting needs an ambulance.',
        source: 'From Wikipedia.',
        url: ENERGY_WIKI,
      },
      {
        text: 'A 500 mL can of the original green Monster holds 54 g of sugar, about 13 sugar cubes. The NHS says adults should have no more than 30 g of free sugars a day, so one can is nearly two days’ worth. Ultra and Zero Sugar have none, sweetened with sucralose and acesulfame K instead.',
        source: 'From the NHS.',
        url: NHS_SUGAR,
      },
      {
        text: 'In pregnancy caffeine is kept under 200 mg a day: one 500 mL can of Monster holds 160 mg, most of that, before any tea, coffee or chocolate. More raises the chance of a low birth weight and of miscarriage. Caffeine also lingers longer in pregnancy and on the contraceptive pill.',
        source: 'From the NHS.',
        url: NHS_PREGNANCY,
      },
      {
        text: 'Caffeine takes about five hours to halve in the blood, so a can in the afternoon or evening can keep you awake or spoil your sleep without your noticing. Finish it at least six hours before bed, earlier if you sleep badly.',
        source: 'From EFSA.',
        url: EFSA,
      },
      ...TOLERANCE_WARNINGS,
      {
        text: 'The liver clears caffeine with an enzyme, CYP1A2, that some medicines slow, fluvoxamine, ciprofloxacin and the contraceptive pill among them, so the same can hits harder and lasts longer on them. The other way round, caffeine raises the level of clozapine, and starting or stopping energy drinks can move lithium levels: on either, keep your caffeine steady and tell your doctor if you change it.',
        source: 'From Wikipedia.',
        url: CAFFEINE_WIKI,
      },
    ],
    doseBasis:
      'Amounts are for one sitting, in mL of the can picked above. Each can’s amounts are drawn from its own caffeine in 100 mL, so that heavy starts at about 200 mg of caffeine at once, the most EFSA calls safe for an adult, and 400 mg a day in all, coffee and tea included. The figures are from the UK and US cans. The ones sold in mainland China (330 mL) and in Taiwan and Japan (355 mL) may hold a different amount, and not every colour is sold everywhere: count by the caffeine printed on your can.',
    doseMaxTick: 1000,
    doseUnit: 'mL',
    doseRows: CANS.map((c) => ({ ...byCaffeine(c.roa, c.caffeine, c.source), swatch: c.swatch, note: c.note })),
    combinations: [
      ai('Caffeine', 'Caution', MIX.caffeine),
      ai('Black tea', 'Caution', MIX.caffeine),
      ai('Green tea', 'Caution', MIX.caffeine),
      ai('Yerba mate', 'Caution', MIX.caffeine),
      ai('Coffee', 'Caution', MIX.caffeine),
      ai('Alcohol', 'Caution', MIX.alcohol),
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
      { title: 'Monster Energy', description: 'Maker', url: MONSTER },
      { title: 'Wikipedia', description: 'Encyclopedia article', url: 'https://en.wikipedia.org/wiki/Monster_Energy' },
      { title: 'CDC: Alcohol and caffeine', description: 'Public health agency', url: CDC_ALCOHOL },
      { title: 'EFSA: Caffeine', description: 'Food safety authority', url: EFSA },
      { title: '維基百科', description: 'zh:Encyclopedia article', url: 'https://zh.wikipedia.org/zh-tw/Monster_Energy' },
      { title: '维基百科', description: 'zh:Encyclopedia article', url: 'https://zh.wikipedia.org/zh-cn/Monster_Energy' },
    ],
  },
];
