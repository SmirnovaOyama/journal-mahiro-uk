// The vitamins, written by hand: A, B1, B3, B6, B12, C, D3, E, K2 and folate.
//
// Nothing the sync reads covers them (TripSit and PsychonautWiki have none,
// and Wikidata gave B12 a bare reference entry), so each is written here, the
// way the medicines for the heart are in scripts/lib/heart-medicines.mjs, and
// scripts/sync-substances.mjs adds them to the catalogue.
//
// Amounts are from the US National Institutes of Health's Office of Dietary
// Supplements fact sheets and the NHS's "Vitamins and minerals" pages, read
// on 2026-11-30 and checked against them line by line: the daily amount an
// adult needs, what the NHS says is unlikely to cause harm, and the upper
// level above which harm has been seen. Where the two differ, both are given. A dose row
// is one day's amount, not one dose of something felt: light is around what
// food gives, common what a supplement gives, strong a high supplement dose,
// and heavy past the upper level, where harm starts.
//
// Nothing here is felt, so their curve is the level in the blood after a dose
// (lib/wording.ts, 'level'), and the page says so.
//
// Their 正體中文 is in src/lib/zh-Hant-data.ts, under `passages`, and the
// 简体中文 beside it. What each one does with other things is AI's, and the
// pairs below say so.

const ODS = (slug) => `https://ods.od.nih.gov/factsheets/${slug}-Consumer/`;
const ODS_PRO = (slug) => `https://ods.od.nih.gov/factsheets/${slug}-HealthProfessional/`;
const NHS_VITAMINS = 'https://www.nhs.uk/conditions/vitamins-and-minerals/';
const NHS = (slug) => `${NHS_VITAMINS}${slug}/`;
const NHS_PREGNANCY = 'https://www.nhs.uk/pregnancy/keeping-well/vitamins-supplements-and-nutrition/';
const NHS_ANAEMIA = 'https://www.nhs.uk/conditions/vitamin-b12-or-folate-deficiency-anaemia/';
const MHRA_METFORMIN = 'https://www.gov.uk/drug-safety-update/metformin-and-reduced-vitamin-b12-levels-new-advice-for-monitoring-patients-at-risk';
const WIKI = (title) => `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`;
const ZH = (title) => `https://zh.wikipedia.org/zh-tw/${encodeURIComponent(title)}`;
const ZH_HANS = (title) => `https://zh.wikipedia.org/zh-cn/${encodeURIComponent(title)}`;

/* ── the dose rail ───────────────────────────────────────────────────────
   Drawn as scripts/lib/heart-medicines.mjs draws one: from a little below
   the lightest amount to well past the heaviest, each level starting where
   its words say. */
const fmt = (n) => String(Number(n.toFixed(3)));
const span = ([a, b], unit) => (a === b ? `${fmt(a)} ${unit}` : `${fmt(a)}–${fmt(b)} ${unit}`);
function rail({ roa = 'Oral', unit = 'mg', light, common, strong, heavy, source = 'NIH ODS' }) {
  const lo = light[0] * 0.8;
  const hi = Math.max(heavy * 1.35, common[1] * 2.2);
  const top = (r, next) => (r[0] === r[1] ? next : r[1]);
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
      light: [light[0], top(light, common[0])],
      common: [common[0], top(common, strong[0])],
      strong: [strong[0], top(strong, heavy)],
      heavy: [heavy, Number(fmt(hi * 0.96))],
    },
  };
}
const time = (roa, onset, comeup, peak, offset, total) => ({ roa, onset, comeup, peak, offset, afterEffects: '—', total });
const ai = (substance, status, note) => ({ substance, status, ai: true, note });


/* ── what the vitamins share ─────────────────────────────────────────── */

const W = {
  foodFirst: {
    text: 'Most people get all the vitamins they need from a varied and balanced diet, the NHS says, though some need a supplement: when the diet is short of it, the gut absorbs it poorly, or a doctor advises one.',
    source: 'From the NHS.',
    url: NHS_VITAMINS,
  },
  pregnancy: {
    text: 'In pregnancy, take 400 μg of folic acid a day until the end of week 12, and don’t take cod liver oil or any supplement that holds vitamin A (retinol). Ask a midwife or doctor before taking any other supplement.',
    source: 'From the NHS.',
    url: NHS_PREGNANCY,
  },
};

/* What each level means for a vitamin, which isn't felt: how a day's amount
   sits against what the body needs and the upper level (DoseRuler's `says`). */
const SAYS = {
  below: 'Less than a day’s need: fine on top of food, too little on its own if the diet is short of it.',
  light: 'Around what food gives in a day.',
  common: 'What an ordinary supplement gives: enough to cover a day’s need.',
  strong: 'A high supplement dose: more than the body needs, with nothing gained by most people.',
  heavy: 'Past the upper level: taken day after day, this is where harm begins.',
};
// Where no upper level has been set, because no harm has been found.
const NO_UPPER = 'Far more than the body can use. No harm is known from it, and nothing is gained either.';
// Said after each one's own words on its amounts.
const CURVE = 'The curve is the level in the blood after one dose, and rough: the body’s store lasts far longer.';

/** A vitamin's shape, filled in by each one below. */
function vitamin(v) {
  return {
    id: v.id,
    name: v.name,
    aliases: v.aliases,
    category: 'Other',
    form: v.form ?? 'tablet',
    status: 'Well-documented',
    psychoactiveClass: 'Vitamin',
    summarySources: 'NIH ODS, NHS',
    summary: v.summary,
    pharmacology: v.pharmacology,
    uses: v.uses,
    sideEffects: v.sideEffects,
    advisory: v.advisory,
    warnings: v.warnings,
    doseBasis: `${v.doseBasis} ${CURVE}`,
    doseMaxTick: v.doseMaxTick,
    doseUnit: v.doseUnit ?? 'mg',
    doseRows: v.doseRows.map((r) => ({ ...r, says: { ...SAYS, ...(v.says ?? {}) } })),
    durationRows: v.durationRows,
    subjectiveEffects: [],
    combinations: v.combinations ?? [],
    formula: v.formula,
    molarMass: v.molarMass,
    // Tablets, capsules or drops of a set strength, not a powder to weigh:
    // what the page says of scales isn't for them (src/pages/Substance.tsx).
    preMeasured: true,
    helpfulLinks: v.helpfulLinks,
  };
}

export const VITAMINS = [
  /* ── Vitamin A ─────────────────────────────────────────────────────── */
  vitamin({
    id: 'vitamin-a',
    name: 'Vitamin A',
    aliases: 'retinol, retinyl palmitate, retinyl acetate, retinoic acid, beta-carotene, provitamin A, preformed vitamin A',
    summary:
      'Vitamin A is what the eye makes its light-sensing pigment from, and the body needs it for the skin, the lining of the gut and lungs, and the immune system. It comes in two forms: preformed vitamin A (retinol and its esters) from liver, oily fish, egg yolk, cheese and butter, and beta-carotene from carrots, sweet potato, spinach and other dark or orange vegetables, which the body turns into retinol as it needs it. An adult needs about 600 to 900 μg a day. It’s stored in the liver, and too much of the preformed kind, taken for a long time, does harm.',
    pharmacology: {
      text: 'Retinol esters from food are split in the gut and taken up with fat, so a meal with some fat in it is absorbed better than a tablet on an empty stomach. The liver stores it, and releases retinol bound to retinol-binding protein as the body calls for it. In the eye, retinal joins opsin to make rhodopsin, the pigment that answers dim light, which is why night blindness is the first sign of running short. Elsewhere retinoic acid acts on receptors in the cell nucleus that switch genes on and off, which is how it shapes skin and the linings of the body, why retinoid medicines for acne work, and why high doses harm an unborn baby. Beta-carotene is cut into retinal in the gut wall only as much as the body needs, so it can’t poison you the way retinol can.',
      source: 'Wikipedia, NIH ODS',
      kind: 'Fat-soluble vitamin',
      body: [
        { what: 'absorbed', says: 'With fat, in the small intestine' },
        { what: 'brokenDown', says: 'Stored in the liver; turned into retinal and retinoic acid as needed' },
        { what: 'leaves', says: 'In bile and urine, slowly' },
      ],
    },
    uses: {
      text: 'To treat or prevent a shortage, which is rare where food is plentiful but still a leading cause of childhood blindness elsewhere, and which also turns up in people whose gut absorbs fat poorly, as in cystic fibrosis or Crohn’s disease. It’s in most multivitamins and in fish liver oils. Retinoid medicines made from it treat acne and some skin conditions, and are a different thing from a supplement.',
      source: 'NIH ODS, NHS',
      routes: 'Oral',
    },
    sideEffects: {
      text: 'At the amounts in food or an ordinary multivitamin, none. A very large amount of preformed vitamin A at once brings severe headache, blurred vision, feeling sick, dizziness and aching muscles. Taken too high for a long time it can raise the pressure around the brain, damage the liver and weaken bone. Beta-carotene in large amounts turns the skin a harmless orange, which fades when you stop.',
      source: 'NIH ODS',
    },
    advisory:
      'Having more than 1.5 mg (1,500 μg) a day on average over many years may weaken bones, the NHS says, which matters most to women after the menopause and to older men: they should stay under that from food and supplements together. Liver is so rich in it that eating it more than once a week can be too much. In pregnancy, avoid liver and liver products, cod liver oil, and any supplement with retinol in it. Beta-carotene supplements raise the risk of lung cancer in smokers, who shouldn’t take them.',
    warnings: [
      {
        text: 'In pregnancy, too much vitamin A can harm the unborn baby. The NHS says to avoid liver and liver products such as pâté, and not to take cod liver oil or any supplement that holds vitamin A (retinol).',
        source: 'From the NHS.',
        url: NHS_PREGNANCY,
      },
      {
        text: 'Having more than 1.5 mg (1,500 μg) of vitamin A a day on average, over many years, may affect the bones and make them more likely to break in later life. Women after the menopause and older men, who are already at more risk of weak bones, should stay under that from food and supplements together. Eating liver or liver products more than once a week may already be too much.',
        source: 'From the NHS.',
        url: NHS('vitamin-a'),
      },
      {
        text: 'Two large trials, CARET and ATBC, found that beta-carotene supplements raised the risk of lung cancer in smokers and in men who had worked with asbestos. Anyone who smokes or used to should leave them alone, and get their vitamin A from food.',
        source: 'From the NIH Office of Dietary Supplements.',
        url: ODS_PRO('VitaminA'),
      },
      W.foodFirst,
    ],
    doseBasis:
      'A day’s amount of preformed vitamin A (retinol and its esters), in micrograms. An adult needs 600 μg (women) to 700 μg (men) by the NHS’s figures, and 700 to 900 μg by the US ones. The NHS warns that more than 1,500 μg a day over many years may weaken bones, and the US upper level is 3,000 μg. 1 μg of retinol is 3.33 IU, so a 5,000 IU capsule holds about 1,500 μg. Beta-carotene isn’t counted here: the body makes only as much retinol from it as it needs.',
    doseMaxTick: 4000,
    doseUnit: 'μg',
    doseRows: [rail({ unit: 'μg', light: [200, 600], common: [600, 900], strong: [900, 3000], heavy: 3000, source: 'NIH ODS, NHS' })],
    durationRows: [time('Oral', '1–2 h', '2–3 h', '1–2 h', '6–12 h', '12–24 h')],
    combinations: [
      ai('Alcohol', 'Caution', 'Both are hard on the liver, and vitamin A’s harm falls on the liver above all. Drinking heavily while taking a high-dose retinol supplement makes liver damage more likely, and heavy drinkers often run low on it to begin with, so this is a case for a doctor’s advice, not a bigger dose.'),
      ai('Orlistat', 'Low risk', 'Orlistat keeps some of the fat in a meal from being absorbed, and vitamin A travels with that fat, so less of it gets in. A multivitamin taken at bedtime, at least two hours away from the orlistat, makes up for it.'),
      ai('Isotretinoin', 'Unsafe', 'Isotretinoin and the other retinoid medicines are vitamin A itself in a stronger form, so a vitamin A supplement on top adds to the same poisoning: headache from pressure around the brain, dry cracked skin and lips, and aching joints. Don’t take one while on a retinoid.'),
    ],
    formula: 'C20H30O',
    molarMass: 286.45,
    helpfulLinks: [
      { title: 'NIH ODS: Vitamin A', description: 'Government fact sheet', url: ODS('VitaminA') },
      { title: 'NHS: Vitamin A', description: 'Health service guide', url: NHS('vitamin-a') },
      { title: 'Wikipedia', description: 'Encyclopedia article', url: WIKI('Vitamin A') },
      { title: '維基百科', description: 'zh:Encyclopedia article', url: ZH('維生素A') },
      { title: '维基百科', description: 'zh:Encyclopedia article', url: ZH_HANS('维生素A') },
    ],
  }),

  /* ── Vitamin B1 ────────────────────────────────────────────────────── */
  vitamin({
    id: 'vitamin-b1',
    says: { heavy: NO_UPPER },
    name: 'Vitamin B1',
    aliases: 'thiamine, thiamin, aneurine, benfotiamine, thiamine hydrochloride',
    summary:
      'Vitamin B1, or thiamine, is what cells need to get energy out of sugar: without it the steps that burn glucose stall, and the nerves and the heart, which burn a lot of it, suffer first. It’s in wholegrains, pork, beans, nuts and fortified cereal, and the body stores very little, about 25 to 30 mg. A shortage causes beriberi, and in people dependent on alcohol it causes Wernicke’s encephalopathy, a sudden confusion with unsteady walking and abnormal eye movements that can leave lasting memory damage if it isn’t treated at once. An adult needs about 1 mg a day.',
    pharmacology: {
      text: 'Thiamine is absorbed in the small intestine and turned into thiamine pyrophosphate, which several enzymes need as a helper: pyruvate dehydrogenase, which lets glucose enter the cell’s energy cycle, alpha-ketoglutarate dehydrogenase inside that cycle, and transketolase. Without it cells can’t finish burning glucose, lactate builds up, and the parts of the brain that work hardest are damaged first. The body holds only 25 to 30 mg and thiamine’s half-life is short, which is why a few weeks of poor eating, vomiting or heavy drinking can empty the store. Alcohol also cuts how much of it the gut absorbs.',
      source: 'Wikipedia, NIH ODS',
      kind: 'Water-soluble vitamin (B group)',
      body: [
        { what: 'absorbed', says: 'In the small intestine; poorly when drinking heavily' },
        { what: 'brokenDown', says: 'Turned into thiamine pyrophosphate, the form enzymes use' },
        { what: 'halfLife', says: 'Short: the body holds only 25 to 30 mg' },
        { what: 'leaves', says: 'Any excess in urine' },
      ],
    },
    uses: {
      text: 'To treat or prevent a shortage: in people dependent on alcohol, in people who are vomiting a lot or eating very little, after weight-loss surgery, and in long illness. For someone dependent on alcohol who is still eating and shows no signs of it, the UK’s Royal College of Physicians advises thiamine by mouth, 100 mg three times a day; anyone at high risk, or with signs of Wernicke’s, gets it by injection in hospital. It’s in B-complex and multivitamin tablets, which usually hold about 1.5 mg, and is added to flour and cereal in many countries.',
      source: 'NIH ODS, NHS',
      routes: 'Oral',
    },
    sideEffects: {
      text: 'Almost none: what the body doesn’t need is passed in urine, and no harm has been found from large amounts by mouth, so no upper level has been set. The NHS says 100 mg or less a day in supplements is unlikely to cause any harm.',
      source: 'NIH ODS, NHS',
    },
    advisory:
      'Sudden confusion, unsteady walking or abnormal eye movements in someone who drinks heavily or has been eating very little is a medical emergency, not drunkenness: it needs thiamine by injection that day. Tell the emergency department plainly how much the person has been drinking and how little they have been eating. Tablets help prevent it, but can’t be relied on to treat it once it has started.',
    warnings: [
      {
        text: 'In people dependent on alcohol, a thiamine shortage can cause Wernicke’s encephalopathy, with confusion, unsteady walking and abnormal eye movements, and untreated it can become Korsakoff’s, with memory loss that doesn’t come back. It’s treated in hospital with high doses, preferably into a vein: European guidance is 200 mg three times a day.',
        source: 'From the NIH Office of Dietary Supplements.',
        url: ODS_PRO('Thiamin'),
      },
      {
        text: 'Alcohol cuts how much thiamine the gut absorbs, and people who drink heavily often eat poorly as well, so they are the people most often short of it where food is plentiful. If you drink heavily, eating properly and taking thiamine daily matter more than anything taken after the fact.',
        source: 'From the NIH Office of Dietary Supplements.',
        url: ODS_PRO('Thiamin'),
      },
      W.foodFirst,
    ],
    doseBasis:
      'A day’s amount. An adult needs 0.8 mg (women) to 1 mg (men) by the NHS’s figures, and 1.1 to 1.2 mg by the US ones; a multivitamin holds about 1.5 mg. The NHS says 100 mg or less a day is unlikely to cause harm, and the 100 mg three times a day advised for people dependent on alcohol is at the top of this rail. No upper level has been set. The high doses given by injection in hospital are not covered here.',
    doseMaxTick: 500,
    doseRows: [rail({ light: [0.8, 2], common: [2, 100], strong: [100, 300], heavy: 300, source: 'NIH ODS, NHS' })],
    durationRows: [time('Oral', '30–60 min', '30–60 min', '1–2 h', '2–4 h', '4–8 h')],
    combinations: [
      ai('Alcohol', 'Caution', 'Alcohol is the main reason people run short of thiamine: it cuts how much the gut absorbs, and drinking usually replaces meals. Anyone drinking heavily should take thiamine daily and eat, and get help at once for sudden confusion or unsteady walking.'),
      ai('Glucose', 'Low risk', 'Burning glucose uses thiamine up, so in someone already very short of it, hospitals give thiamine before or along with a glucose drip. For anyone else there’s nothing between them.'),
    ],
    formula: 'C12H17N4OS+',
    molarMass: 265.36,
    helpfulLinks: [
      { title: 'NIH ODS: Thiamin', description: 'Government fact sheet', url: ODS('Thiamin') },
      { title: 'NHS: B vitamins and folic acid', description: 'Health service guide', url: NHS('vitamin-b') },
      { title: 'Wikipedia', description: 'Encyclopedia article', url: WIKI('Thiamine') },
      { title: '維基百科', description: 'zh:Encyclopedia article', url: ZH('硫胺') },
      { title: '维基百科', description: 'zh:Encyclopedia article', url: ZH_HANS('硫胺') },
    ],
  }),

  /* ── Vitamin B3 ────────────────────────────────────────────────────── */
  vitamin({
    id: 'vitamin-b3',
    name: 'Vitamin B3',
    aliases: 'niacin, nicotinic acid, niacinamide, nicotinamide, vitamin PP',
    summary:
      'Vitamin B3, or niacin, is what the body builds NAD from, the carrier nearly every energy-making reaction in the cell passes its electrons to. It comes as nicotinic acid or as nicotinamide, and the body can also make a little from the tryptophan in protein. Meat, fish, wholegrains, peanuts and fortified cereal hold it, and an adult needs about 13 to 17 mg a day. A shortage causes pellagra, with a sun-sensitive rash, diarrhoea and confusion. Nicotinic acid in gram doses was once widely used to lower cholesterol, and those doses are where its harms lie.',
    pharmacology: {
      text: 'Both forms are absorbed quickly and turned into NAD and NADP, which carry electrons in nearly every energy-making step and are used by the enzymes that repair DNA. Nicotinic acid, but not nicotinamide, also acts on a receptor on fat cells and in the skin: on fat cells it holds back the release of fatty acids, which is how it lowers blood fats, and in the skin it releases prostaglandins, which brings the flush, a hot red face and neck. Nicotinamide doesn’t flush, and doesn’t lower blood fats either.',
      source: 'Wikipedia, NIH ODS',
      kind: 'Water-soluble vitamin (B group)',
      body: [
        { what: 'absorbed', says: 'Quickly, in the stomach and small intestine' },
        { what: 'brokenDown', says: 'Into NAD and NADP; made in small amounts from tryptophan' },
        { what: 'leaves', says: 'In urine' },
      ],
    },
    uses: {
      text: 'To treat or prevent pellagra, and shortage in people dependent on alcohol or eating very little. It’s in B-complex and multivitamin tablets, and added to flour and cereal in many countries. Nicotinic acid at 1 to 3 g a day lowers LDL cholesterol and raises HDL, and was prescribed for that; at those doses it’s a medicine with a medicine’s risks, taken only under a doctor.',
      source: 'NIH ODS',
      routes: 'Oral',
    },
    sideEffects: {
      text: 'At the amount in food, none. From 30 to 50 mg of nicotinic acid, a flush: the face, arms and chest go hot and red, sometimes with itching or tingling. It alarms people who weren’t expecting it, but it’s harmless and passes. Gram doses taken for months or years can inflame the liver, more often with extended-release forms, make the body handle sugar worse, and set off gout.',
      source: 'NIH ODS',
    },
    advisory:
      'The flush from nicotinic acid is uncomfortable, not dangerous, and passes on its own. Don’t take gram doses to lower cholesterol on your own: that is where the liver damage and raised blood sugar come from. The NHS says 17 mg or less of nicotinic acid a day, or 500 mg or less of nicotinamide, is unlikely to cause any harm, and the US upper level for supplements is 35 mg a day.',
    warnings: [
      {
        text: 'Nicotinic acid at 1 to 3 g a day, taken for months or years, can inflame the liver, and extended-release forms do so more often. Yellow skin or eyes, dark urine, feeling sick or pain under the right ribs means stopping it and seeing a doctor. Those doses also impair how the body handles sugar, which matters in diabetes, and can bring on gout.',
        source: 'From the NIH Office of Dietary Supplements.',
        url: ODS_PRO('Niacin'),
      },
      {
        text: 'Thirty to 50 mg or more of nicotinic acid typically brings on a flush: the skin of the face, arms and chest turns red and hot, with burning, tingling or itching. It’s harmless. Nicotinamide doesn’t cause it.',
        source: 'From the NIH Office of Dietary Supplements.',
        url: ODS_PRO('Niacin'),
      },
      W.foodFirst,
    ],
    doseBasis:
      'A day’s amount, as nicotinic acid or nicotinamide. An adult needs 13.2 mg (women) to 16.5 mg (men) by the NHS’s figures, and 14 to 16 mg by the US ones. The NHS says 17 mg or less of nicotinic acid, or 500 mg or less of nicotinamide, is unlikely to cause harm; the US upper level for supplements is 35 mg, set by the flush. The 1 to 3 g once used for cholesterol is a medicine, taken under a doctor.',
    doseMaxTick: 1000,
    doseRows: [rail({ light: [5, 13], common: [13, 35], strong: [35, 500], heavy: 500, source: 'NIH ODS, NHS' })],
    durationRows: [time('Oral', '15–30 min', '15–30 min', '30–60 min', '1–2 h', '2–4 h')],
    combinations: [
      ai('Alcohol', 'Caution', 'Alcohol can make the nicotinic acid flush stronger, and both are hard on the liver, which matters most at the gram doses once used for cholesterol. People who drink heavily also run short of B3, so a shortage and an overdose can sit on the same shelf: food and a B-complex, not grams.'),
      ai('Metformin', 'Low risk', 'Gram doses of nicotinic acid make the body handle sugar worse, which can push a diabetes treatment off balance; the small amounts in food and multivitamins don’t. Nobody on metformin should start high-dose nicotinic acid without telling their doctor.'),
    ],
    formula: 'C6H5NO2',
    molarMass: 123.11,
    helpfulLinks: [
      { title: 'NIH ODS: Niacin', description: 'Government fact sheet', url: ODS('Niacin') },
      { title: 'NHS: B vitamins and folic acid', description: 'Health service guide', url: NHS('vitamin-b') },
      { title: 'Wikipedia', description: 'Encyclopedia article', url: WIKI('Niacin') },
      { title: '維基百科', description: 'zh:Encyclopedia article', url: ZH('菸鹼酸') },
      { title: '维基百科', description: 'zh:Encyclopedia article', url: ZH_HANS('烟酸') },
    ],
  }),

  /* ── Vitamin B6 ────────────────────────────────────────────────────── */
  vitamin({
    id: 'vitamin-b6',
    name: 'Vitamin B6',
    aliases: 'pyridoxine, pyridoxal, pyridoxamine, pyridoxal 5-phosphate, P5P',
    summary:
      'Vitamin B6 is the helper more than a hundred enzymes need, most of them working on amino acids, and it’s one of the steps the body uses to build serotonin, dopamine and GABA. It’s in fish, poultry, potatoes, chickpeas, bananas and fortified cereal, and an adult needs about 1.2 to 1.4 mg a day. Shortage on its own is uncommon. It’s the B vitamin where too much does real harm: high doses taken for a long time damage the nerves, leaving numb, tingling hands and feet.',
    pharmacology: {
      text: 'All its forms become pyridoxal 5-phosphate, which over a hundred enzymes use, nearly all of them handling amino acids: breaking them down, building them up, and making the messengers the brain runs on. The enzyme that turns 5-HTP into serotonin and L-DOPA into dopamine is one of them, and so is the one that makes GABA from glutamate; another uses it to build haem for red blood cells. This is also why high doses can interfere with levodopa taken on its own, by turning it into dopamine before it reaches the brain. Why high doses harm the nerves isn’t settled.',
      source: 'Wikipedia, NIH ODS',
      kind: 'Water-soluble vitamin (B group)',
      body: [
        { what: 'absorbed', says: 'In the small intestine, easily' },
        { what: 'brokenDown', says: 'Into pyridoxal 5-phosphate, the form enzymes use' },
        { what: 'leaves', says: 'In urine' },
      ],
    },
    uses: {
      text: 'To treat a shortage, which usually comes with other B vitamins running low: in people dependent on alcohol, in kidney disease, and with some medicines. Doctors also use it for sickness in pregnancy. It’s in B-complex tablets and widely sold in large doses for premenstrual symptoms and carpal tunnel, where the evidence is thin and the risk of taking too much for too long is real.',
      source: 'NIH ODS, NHS',
      routes: 'Oral',
    },
    sideEffects: {
      text: 'Nothing at food amounts or the few milligrams in a B-complex. The NHS says 200 mg or more a day can lead to a loss of feeling in the arms and legs (peripheral neuropathy); the severe cases in the US record took 1 to 6 g a day for one to three years. It usually improves after stopping, but not always completely.',
      source: 'NIH ODS, NHS',
    },
    advisory:
      'Don’t take more than 10 mg a day in supplements unless a doctor advises it, as the NHS says: high doses taken for a long time damage the nerves, and Europe’s food safety authority has set its upper level at 12 mg a day. If your hands or feet go numb or tingly while taking a B6 supplement, stop and see a doctor. The amount in food and in an ordinary multivitamin is nothing to worry about.',
    warnings: [
      {
        text: 'Taking 200 mg or more of vitamin B6 a day can lead to a loss of feeling in the arms and legs, known as peripheral neuropathy. It usually improves once the supplement is stopped, but in a few people who took large amounts for more than a few months it has been permanent. Don’t take more than 10 mg a day in supplements unless a doctor advises it.',
        source: 'From the NHS.',
        url: NHS('vitamin-b'),
      },
      {
        text: 'The US upper level is 100 mg a day, and the European Food Safety Authority’s is 12 mg a day for all adults. Supplements are sold well above both, so read the label: one 100 mg tablet a day is ten times what the NHS advises.',
        source: 'From the NIH Office of Dietary Supplements.',
        url: ODS_PRO('VitaminB6'),
      },
      W.foodFirst,
    ],
    doseBasis:
      'A day’s amount. An adult needs 1.2 mg (women) to 1.4 mg (men) by the NHS’s figures, and 1.3 to 1.7 mg by the US ones. The NHS advises no more than 10 mg a day in supplements, Europe’s upper level is 12 mg and the US one 100 mg; the NHS says 200 mg or more a day can damage the nerves.',
    doseMaxTick: 250,
    doseRows: [rail({ light: [1, 2], common: [2, 10], strong: [10, 100], heavy: 100, source: 'NIH ODS, NHS' })],
    durationRows: [time('Oral', '30–60 min', '30–60 min', '1–2 h', '3–5 h', '5–8 h')],
    combinations: [
      ai('Levodopa', 'Caution', 'B6 speeds the enzyme that turns levodopa into dopamine in the body before it reaches the brain, so high doses can weaken plain levodopa. Modern treatments pair levodopa with carbidopa or benserazide, which block that enzyme and largely remove the problem, but anyone on levodopa should ask before taking a high-dose B6.'),
      ai('Alcohol', 'Low risk', 'Heavy drinking lowers B6 along with the other B vitamins, so someone drinking heavily is likelier to be short of it. A B-complex at ordinary strength is the sensible answer; a large B6 dose on top adds the nerve risk without the benefit.'),
    ],
    formula: 'C8H11NO3',
    molarMass: 169.18,
    helpfulLinks: [
      { title: 'NIH ODS: Vitamin B6', description: 'Government fact sheet', url: ODS('VitaminB6') },
      { title: 'NHS: B vitamins and folic acid', description: 'Health service guide', url: NHS('vitamin-b') },
      { title: 'Wikipedia', description: 'Encyclopedia article', url: WIKI('Vitamin B6') },
      { title: '維基百科', description: 'zh:Encyclopedia article', url: ZH('維生素B6') },
      { title: '维基百科', description: 'zh:Encyclopedia article', url: ZH_HANS('维生素B6') },
    ],
  }),

  /* ── Vitamin B12 ───────────────────────────────────────────────────── */
  vitamin({
    id: 'vitamin-b12',
    says: { heavy: NO_UPPER },
    name: 'Vitamin B12',
    aliases: 'cobalamin, cyanocobalamin, methylcobalamin, hydroxocobalamin, adenosylcobalamin',
    summary:
      'Vitamin B12 is the one vitamin with a metal at its centre, cobalt, and it’s made by bacteria, not by plants or animals: animals carry what their gut bacteria or their food made. It’s needed to build red blood cells and to keep nerves working. It’s in meat, fish, eggs, dairy and fortified foods, and not in fruit, vegetables or grains, so vegans may not get enough, and nor does anyone whose stomach can’t absorb it. An adult needs about 1.5 to 2.4 μg a day. The liver stores a lot, so a shortage creeps up slowly: tiredness, a sore tongue, pins and needles, and in time nerve damage and memory trouble.',
    pharmacology: {
      text: 'Absorbing it takes several steps: stomach acid frees it from food, intrinsic factor made by the stomach binds it, and the last stretch of the small intestine takes that pair up. Anything that breaks a step causes a shortage no matter how much is eaten: pernicious anaemia, where the immune system attacks the cells that make intrinsic factor, surgery on the stomach or bowel, and long use of metformin or of acid-reducing medicines. In the body it helps two enzymes: one recycles homocysteine and hands folate back in usable form, which is why a B12 shortage looks like a folate one in the blood, and the other works in the mitochondria. Intrinsic factor can carry only a little at a time, so of a large dose only a small share gets in: about 2% of 500 μg and 1.3% of 1,000 μg. That is still several times a day’s need, which is why high-dose tablets are used.',
      source: 'Wikipedia, NIH ODS',
      kind: 'Water-soluble vitamin (B group)',
      body: [
        { what: 'absorbed', says: 'With intrinsic factor, at the end of the small intestine; 1 to 2% of a large dose' },
        { what: 'brokenDown', says: 'Into methylcobalamin and adenosylcobalamin, the forms enzymes use' },
        { what: 'halfLife', says: 'Years, as the liver’s store' },
        { what: 'leaves', says: 'In bile, mostly taken up again; excess in urine' },
      ],
    },
    uses: {
      text: 'To treat or prevent a shortage: in vegans, in older people, after stomach or bowel surgery, in pernicious anaemia, and in people on metformin or long-term acid-reducing medicines. Pernicious anaemia is usually treated with injections, though high-dose tablets are also used. It’s in B-complex tablets, energy drinks and fortified plant milks and cereals, often at hundreds of times the daily need, which is harmless but does nothing extra.',
      source: 'NIH ODS, NHS',
      routes: 'Oral',
    },
    sideEffects: {
      text: 'Essentially none: no harm has been found from large amounts, so no upper level has been set, and the NHS says 2 mg (2,000 μg) or less a day in supplements is unlikely to cause any harm.',
      source: 'NIH ODS, NHS',
    },
    advisory:
      'Pins and needles, numb feet, poor balance or memory trouble alongside tiredness can be B12 nerve damage, and that part doesn’t always come back once it has set in, so get a blood test rather than waiting. Don’t take folic acid alone for a tiredness you haven’t had checked: it can hide a B12 shortage while the nerves go on being harmed. On a vegan diet, a supplement or fortified food is needed.',
    warnings: [
      {
        text: 'Taking more than 1 mg of folic acid a day can mask the symptoms of a B12 deficiency, which can eventually damage the nervous system if it isn’t spotted and treated. Tiredness worth a supplement is tiredness worth a blood test, with B12 and folate measured together.',
        source: 'From the NHS.',
        url: NHS('vitamin-b'),
      },
      {
        text: 'B12 deficiency is a common side effect of metformin, affecting up to 1 in 10 people who take it. The MHRA advises testing B12 in anyone on metformin who has anaemia or new numbness or tingling, and checking it from time to time in those at higher risk, while carrying on with the metformin.',
        source: 'From the MHRA.',
        url: MHRA_METFORMIN,
      },
      {
        text: 'Acid-reducing medicines taken long term can lower B12, because stomach acid is what frees it from food: proton pump inhibitors such as omeprazole and lansoprazole, and H2 blockers such as cimetidine.',
        source: 'From the NIH Office of Dietary Supplements.',
        url: ODS_PRO('VitaminB12'),
      },
      {
        text: 'B12 isn’t found naturally in fruit, vegetables or grains, so vegans may not get enough of it. A supplement, or foods fortified with B12, covers it.',
        source: 'From the NHS.',
        url: NHS('vitamin-b'),
      },
    ],
    doseBasis:
      'A day’s amount. An adult needs 1.5 μg by the NHS’s figure and 2.4 μg by the US one, which food gives easily unless the diet or the gut is the problem; supplements hold 10 to 1,000 μg because only a small share of a large dose is absorbed. The NHS says 2,000 μg or less a day is unlikely to cause harm, and no upper level has been set. The injections used in pernicious anaemia are not covered here.',
    doseMaxTick: 3000,
    doseUnit: 'μg',
    doseRows: [rail({ unit: 'μg', light: [1.5, 10], common: [10, 500], strong: [500, 2000], heavy: 2000, source: 'NIH ODS, NHS' })],
    durationRows: [time('Oral', '1–3 h', '4–6 h', '2–4 h', '12–24 h', '1–2 d')],
    combinations: [
      ai('Metformin', 'Low risk', 'Metformin lowers B12 over years, in up to 1 in 10 people who take it. It isn’t a reason to stop metformin: it’s a reason to have B12 checked and to take a supplement if it’s low.'),
      ai('Alcohol', 'Low risk', 'Heavy drinking lowers B12 along with thiamine and folate, by damaging the stomach lining and by replacing meals. Someone drinking heavily is better served by thiamine, a B-complex and food than by B12 alone.'),
      ai('Nitrous oxide', 'Caution', 'Nitrous oxide inactivates B12 by oxidising its cobalt, so heavy or repeated use can cause numb hands and feet, poor balance and, in time, spinal cord damage, even when the blood level looks normal. Anyone using it often needs B12 checked, and numbness or unsteady walking means stopping and seeing a doctor.'),
    ],
    formula: 'C63H88CoN14O14P',
    molarMass: 1355.37,
    helpfulLinks: [
      { title: 'NIH ODS: Vitamin B12', description: 'Government fact sheet', url: ODS('VitaminB12') },
      { title: 'NHS: B vitamins and folic acid', description: 'Health service guide', url: NHS('vitamin-b') },
      { title: 'NHS: B12 or folate deficiency anaemia', description: 'Health service guide', url: NHS_ANAEMIA },
      { title: 'Wikipedia', description: 'Encyclopedia article', url: WIKI('Vitamin B12') },
      { title: '維基百科', description: 'zh:Encyclopedia article', url: ZH('維生素B12') },
      { title: '维基百科', description: 'zh:Encyclopedia article', url: ZH_HANS('维生素B12') },
    ],
  }),

  /* ── Vitamin C ─────────────────────────────────────────────────────── */
  vitamin({
    id: 'vitamin-c',
    name: 'Vitamin C',
    aliases: 'ascorbic acid, ascorbate, L-ascorbic acid, sodium ascorbate',
    summary:
      'Vitamin C is what the body needs to build collagen, the protein that holds skin, blood vessels, gums and healing wounds together, and it’s an antioxidant. Humans are among the few animals that can’t make it, so it has to be eaten: citrus, peppers, broccoli, strawberries and potatoes hold it. An adult needs 40 mg a day by the NHS’s figure, 75 to 90 mg by the US ones. Without it scurvy follows, with bleeding gums, bruising, wounds that don’t heal and exhaustion. Large doses are popular for colds, where they shorten one only a little.',
    pharmacology: {
      text: 'Vitamin C is absorbed by transporters in the small intestine that fill up, so the more you take, the smaller the share that gets in: about 70 to 90% at 30 to 180 mg a day, but under half above a gram, with the rest staying in the gut, which is where the loose stools come from. It gives up electrons easily, which is what makes it an antioxidant, and it keeps iron and copper in the form certain enzymes need: the ones that hold collagen’s strands in shape, which is why collagen fails without it, and those that build carnitine and noradrenaline. In the gut it also turns plant iron into the form the body absorbs. The kidneys hold on to it when it’s scarce and pass it quickly when it’s plentiful.',
      source: 'Wikipedia, NIH ODS',
      kind: 'Water-soluble vitamin',
      body: [
        { what: 'absorbed', says: 'In the small intestine; the share falls as the dose rises' },
        { what: 'leaves', says: 'In urine, quickly once the blood is full of it' },
      ],
    },
    uses: {
      text: 'To treat and prevent scurvy, which still turns up in people eating very little. It’s taken with iron to help absorb it. For the common cold, taking at least 200 mg every day doesn’t stop most people catching one, and shortens it only a little, by about 8% in adults and 14% in children; starting once a cold has begun doesn’t help.',
      source: 'NIH ODS, NHS',
      routes: 'Oral',
    },
    sideEffects: {
      text: 'None at the amounts food gives. More than 1,000 mg a day can cause stomach pain, diarrhoea and wind, which stop when the dose comes down. High doses raise oxalate in the urine, and in hereditary haemochromatosis, where the body stores too much iron, they could make the overload worse.',
      source: 'NIH ODS, NHS',
    },
    advisory:
      'Keep supplements to 1,000 mg a day or less, as the NHS advises: above that the usual result is diarrhoea and stomach ache, not better health. Anyone who passes kidney stones, or has haemochromatosis or another iron overload condition, should not take large doses.',
    warnings: [
      {
        text: 'Taking more than 1,000 mg of vitamin C a day can cause stomach pain, diarrhoea and wind. These stop once you stop taking it.',
        source: 'From the NHS.',
        url: NHS('vitamin-c'),
      },
      {
        text: 'High doses raise oxalate in the urine; the evidence that this leads to kidney stones is best in people who already pass too much oxalate. Vitamin C also increases the iron absorbed from food, so in hereditary haemochromatosis, high doses taken for long could worsen the iron overload.',
        source: 'From the NIH Office of Dietary Supplements.',
        url: ODS_PRO('VitaminC'),
      },
      W.foodFirst,
    ],
    doseBasis:
      'A day’s amount. An adult needs 40 mg by the NHS’s figure, and 75 mg (women) to 90 mg (men) by the US ones, with 35 mg more for smokers. The NHS says more than 1,000 mg a day can upset the stomach, and the US upper level is 2,000 mg. Absorption falls from 70 to 90% at ordinary amounts to under half above a gram.',
    doseMaxTick: 2500,
    doseRows: [rail({ light: [20, 90], common: [90, 500], strong: [500, 1000], heavy: 1000, source: 'NIH ODS, NHS' })],
    durationRows: [time('Oral', '30–60 min', '1–2 h', '1–2 h', '4–8 h', '8–12 h')],
    combinations: [
      ai('Iron', 'Low risk', 'Vitamin C turns plant iron into the form the gut absorbs, so taking them together raises how much iron gets in, which is why iron tablets are often taken with orange juice. In haemochromatosis or any iron overload, that same effect is a reason to avoid large doses.'),
      ai('Amphetamine', 'Low risk', 'Vitamin C makes the urine more acidic, and amphetamine is cleared faster in acidic urine, so a gram or two can shorten and weaken a dose a little. The effect is small and unreliable, and no way to end a night early.'),
    ],
    formula: 'C6H8O6',
    molarMass: 176.12,
    helpfulLinks: [
      { title: 'NIH ODS: Vitamin C', description: 'Government fact sheet', url: ODS('VitaminC') },
      { title: 'NHS: Vitamin C', description: 'Health service guide', url: NHS('vitamin-c') },
      { title: 'Wikipedia', description: 'Encyclopedia article', url: WIKI('Vitamin C') },
      { title: '維基百科', description: 'zh:Encyclopedia article', url: ZH('維生素C') },
      { title: '维基百科', description: 'zh:Encyclopedia article', url: ZH_HANS('维生素C') },
    ],
  }),

  /* ── Vitamin D3 ────────────────────────────────────────────────────── */
  vitamin({
    id: 'vitamin-d3',
    name: 'Vitamin D3',
    aliases: 'cholecalciferol, vitamin D, colecalciferol, sunshine vitamin',
    summary:
      'Vitamin D3 is made in the skin from sunlight and is the hormone that lets the gut absorb calcium: without enough, bones soften, which is rickets in children and osteomalacia in adults. Few foods hold much of it, oily fish, egg yolk and fortified foods aside, so most of it comes from the sun or a supplement. In Britain the sun is too weak in autumn and winter for the skin to make enough, which is why the NHS advises everyone to consider taking 10 μg (400 IU) a day then. It isn’t harmless in any amount: taken in very large doses for a long time it raises blood calcium dangerously.',
    pharmacology: {
      text: 'Ultraviolet B light turns a relative of cholesterol in the skin into vitamin D3. From the skin or the gut it goes to the liver, which turns it into 25-hydroxyvitamin D, the form a blood test measures, with a half-life of about 15 days, and then the kidneys make the active hormone, calcitriol, as the body calls for calcium. Calcitriol works like a steroid hormone, on receptors in the cell nucleus: it makes the gut absorb more calcium and phosphate, and with parathyroid hormone moves calcium in and out of bone. Poisoning is this same machinery pushed too far: blood calcium climbs, and that is what does the harm.',
      source: 'Wikipedia, NIH ODS',
      kind: 'Fat-soluble vitamin (a hormone)',
      body: [
        { what: 'absorbed', says: 'With fat in the gut, or made in the skin by sunlight' },
        { what: 'brokenDown', says: 'To 25-hydroxyvitamin D in the liver, then the active hormone in the kidneys' },
        { what: 'halfLife', says: 'About 15 days for the form the blood carries' },
        { what: 'leaves', says: 'In bile and stool' },
      ],
    },
    uses: {
      text: 'To prevent and treat a shortage, and rickets and osteomalacia; with calcium, for thinning bones. The NHS advises everyone to consider 10 μg a day in autumn and winter, and all year for people who are seldom outdoors, who cover their skin, or who have dark skin. Doctors give larger doses for a while to correct a low blood level.',
      source: 'NHS, NIH ODS',
      routes: 'Oral',
    },
    sideEffects: {
      text: 'None at the usual amounts. Poisoning comes only from supplements, never from the sun, and shows as too much calcium in the blood: loss of appetite, weight loss, passing a lot of urine and an irregular heartbeat, and in time damage to the kidneys, heart and bones. The US fact sheet puts the threshold at 10,000 to 40,000 IU a day, and says symptoms are unlikely below 10,000 IU.',
      source: 'NIH ODS, NHS',
    },
    advisory:
      'Take 10 μg (400 IU) a day in autumn and winter, and all year if you’re seldom outdoors or your skin is dark. Don’t take more than 100 μg (4,000 IU) a day without a doctor: the harm from megadoses is slow and easy to miss. Read the label twice, since 1 μg is 40 IU and a slip between the two is a fortyfold mistake.',
    warnings: [
      {
        text: 'Taking too much vitamin D over a long time lets calcium build up in the body (hypercalcaemia), which can weaken the bones and damage the kidneys and the heart. Don’t take more than 100 μg (4,000 IU) a day. You can’t overdose on vitamin D from sunlight.',
        source: 'From the NHS.',
        url: NHS('vitamin-d'),
      },
      {
        text: 'Orlistat and cholestyramine reduce how much vitamin D the gut absorbs, steroids such as prednisone work against it, and phenobarbital and phenytoin speed its breakdown. Anyone on one of these long term may need their vitamin D checked.',
        source: 'From the NIH Office of Dietary Supplements.',
        url: ODS_PRO('VitaminD'),
      },
      W.foodFirst,
    ],
    doseBasis:
      'A day’s amount, in micrograms: 1 μg is 40 IU, so the usual 400 IU tablet is 10 μg and a 1,000 IU one is 25 μg. The NHS advises 10 μg a day, the US sets 15 to 20 μg as the daily need, and both say not to pass 100 μg (4,000 IU). The larger doses doctors prescribe for a while to correct a low level are not covered here.',
    doseMaxTick: 150,
    doseUnit: 'μg',
    doseRows: [rail({ unit: 'μg', light: [5, 10], common: [10, 25], strong: [25, 100], heavy: 100, source: 'NHS, NIH ODS' })],
    durationRows: [time('Oral', '2–4 h', '6–10 h', '6–12 h', '2–4 d', '3–5 d')],
    combinations: [
      ai('Hydrochlorothiazide', 'Caution', 'Thiazide diuretics make the kidney hold calcium back while vitamin D makes the gut absorb more, so a high dose of vitamin D on top of one can push blood calcium too high. An ordinary 10 μg supplement is fine; a high dose needs a blood test.'),
      ai('Orlistat', 'Low risk', 'Orlistat blocks some of the fat in a meal from being absorbed, and vitamin D rides on that fat, so less gets in. A multivitamin at bedtime, at least two hours away from the orlistat, makes up for it.'),
      ai('Phenytoin', 'Low risk', 'Phenytoin speeds the liver’s breakdown of vitamin D, so over years it can lower the level and thin the bones. It’s a reason to have vitamin D checked and to take a supplement, not a reason to change the phenytoin.'),
    ],
    formula: 'C27H44O',
    molarMass: 384.64,
    helpfulLinks: [
      { title: 'NHS: Vitamin D', description: 'Health service guide', url: NHS('vitamin-d') },
      { title: 'NIH ODS: Vitamin D', description: 'Government fact sheet', url: ODS('VitaminD') },
      { title: 'Wikipedia', description: 'Encyclopedia article', url: WIKI('Cholecalciferol') },
      { title: '維基百科', description: 'zh:Encyclopedia article', url: ZH('膽鈣化醇') },
      { title: '维基百科', description: 'zh:Encyclopedia article', url: ZH_HANS('胆钙化醇') },
    ],
  }),

  /* ── Vitamin E ─────────────────────────────────────────────────────── */
  vitamin({
    id: 'vitamin-e',
    name: 'Vitamin E',
    aliases: 'alpha-tocopherol, tocopherol, tocotrienol, d-alpha-tocopherol, dl-alpha-tocopherol',
    summary:
      'Vitamin E is the antioxidant that sits in cell membranes and stops the fats in them going rancid. The form the body keeps is alpha-tocopherol, from vegetable oils, nuts, seeds and wheatgerm, and an ordinary diet gives enough: an adult needs 3 to 4 mg a day by the NHS’s figures and 15 mg by the US one. A real shortage is rare and comes from conditions that stop fat being absorbed. Supplements were once hoped to prevent heart disease and cancer; trials found they don’t, and high doses carry a bleeding risk.',
    pharmacology: {
      text: 'It’s absorbed with fat and carried in lipoproteins. The liver picks out alpha-tocopherol with a transfer protein and sends it back out into the blood, which is why that one form builds up while the others are mostly cleared. In the membrane it stops the chain reaction that turns fats rancid by handing an electron to a fat radical. High doses also get in the way of vitamin K and of platelets sticking together, which is where the bleeding risk comes from.',
      source: 'Wikipedia, NIH ODS',
      kind: 'Fat-soluble vitamin',
      body: [
        { what: 'absorbed', says: 'With fat, in the small intestine' },
        { what: 'brokenDown', says: 'Alpha-tocopherol kept by the liver; the other forms cleared' },
        { what: 'leaves', says: 'In bile and stool, some in urine' },
      ],
    },
    uses: {
      text: 'To treat the rare shortage that comes with poor fat absorption. Supplements don’t seem to prevent heart disease, most research finds they don’t prevent cancer, and there’s little evidence they help a healthy person’s brain. It’s in multivitamins, and in skin creams.',
      source: 'NIH ODS',
      routes: 'Oral',
    },
    sideEffects: {
      text: 'None at food amounts. High doses of supplements might increase the risk of bleeding, including serious bleeding in the brain (haemorrhagic stroke). In one large trial, men taking 180 mg (400 IU) a day for several years got more prostate cancer.',
      source: 'NIH ODS',
    },
    advisory:
      'There’s little reason to take more than food gives. The NHS says 540 mg (800 IU) or less a day in supplements is unlikely to cause harm, and the US upper level is 1,000 mg. Anyone on warfarin or another blood thinner or antiplatelet medicine should ask a doctor before taking a vitamin E supplement. Don’t take one hoping it prevents heart disease or cancer: the trials say it doesn’t.',
    warnings: [
      {
        text: 'High doses of vitamin E supplements might increase the risk of bleeding, including serious bleeding in the brain, and vitamin E can add to the bleeding risk of anticoagulant and antiplatelet medicines such as warfarin.',
        source: 'From the NIH Office of Dietary Supplements.',
        url: ODS('VitaminE'),
      },
      {
        text: 'Vitamin E supplements don’t seem to prevent heart disease, and most research finds they don’t prevent cancer and may do harm: in one trial, men who took 180 mg (400 IU) a day for several years were more likely to develop prostate cancer.',
        source: 'From the NIH Office of Dietary Supplements.',
        url: ODS('VitaminE'),
      },
      W.foodFirst,
    ],
    doseBasis:
      'A day’s amount as alpha-tocopherol. An adult needs 3 mg (women) to 4 mg (men) by the NHS’s figures, and 15 mg by the US one. The NHS says 540 mg (800 IU) or less a day is unlikely to cause harm, and the US upper level is 1,000 mg. On labels, 1 IU is 0.67 mg of the natural form (d-alpha-tocopherol) or 0.45 mg of the synthetic (dl-), so a 400 IU capsule holds about 270 mg of natural or 180 mg of synthetic vitamin E.',
    doseMaxTick: 1200,
    doseRows: [rail({ light: [3, 15], common: [15, 100], strong: [100, 540], heavy: 540, source: 'NIH ODS, NHS' })],
    durationRows: [time('Oral', '2–4 h', '4–8 h', '4–6 h', '1–2 d', '2–3 d')],
    combinations: [
      ai('Warfarin', 'Caution', 'High-dose vitamin E adds to warfarin’s bleeding risk, partly by getting in vitamin K’s way. Anyone on warfarin should ask the clinic that checks their INR before taking a vitamin E supplement; the few milligrams in food and a multivitamin are not the problem.'),
      ai('Aspirin', 'Caution', 'Both make bleeding more likely, aspirin by stopping platelets sticking together and high-dose vitamin E alongside it. Together, bruising, nosebleeds and stomach bleeding are likelier. An ordinary multivitamin is not the problem; 400 IU capsules are.'),
      ai('Ibuprofen', 'Caution', 'Ibuprofen irritates the stomach lining and slows platelets, and a high-dose vitamin E adds to the bleeding side. Watch for black stools or bruising that comes from nothing, and keep vitamin E to food amounts while taking ibuprofen regularly.'),
    ],
    formula: 'C29H50O2',
    molarMass: 430.71,
    helpfulLinks: [
      { title: 'NIH ODS: Vitamin E', description: 'Government fact sheet', url: ODS('VitaminE') },
      { title: 'NHS: Vitamin E', description: 'Health service guide', url: NHS('vitamin-e') },
      { title: 'Wikipedia', description: 'Encyclopedia article', url: WIKI('Vitamin E') },
      { title: '維基百科', description: 'zh:Encyclopedia article', url: ZH('維生素E') },
      { title: '维基百科', description: 'zh:Encyclopedia article', url: ZH_HANS('维生素E') },
    ],
  }),

  /* ── Vitamin K2 ────────────────────────────────────────────────────── */
  vitamin({
    id: 'vitamin-k2',
    says: { heavy: NO_UPPER },
    name: 'Vitamin K2',
    aliases: 'menaquinone, MK-4, MK-7, menatetrenone, menaquinone-7, vitamin K',
    summary:
      'Vitamin K is what the liver needs to finish making the proteins that clot blood, and what bone needs to finish making some of its own. K1 (phylloquinone) comes from green leaves and is most of what people eat; K2 (the menaquinones) comes from fermented food such as natto, from cheese and eggs, and from the bacteria in the gut. One form of K2, MK-7, lasts longer in the blood than K1, which is why supplements use it. Supplements are sold for bone and heart health, where the evidence is not settled, and they work against warfarin.',
    pharmacology: {
      text: 'Vitamin K is the helper for the enzyme that adds a second acid group to glutamate in certain proteins, which is what lets them hold calcium. In the liver that finishes the clotting factors; outside it, it finishes osteocalcin in bone and matrix Gla protein in artery walls, whose job is to keep calcium out of the vessel wall, which is the thinking behind taking K2 for the heart. The enzyme leaves vitamin K in a used form that a second enzyme recycles, and that recycling enzyme is what warfarin blocks: this is why vitamin K undoes warfarin’s effect. MK-7 has a longer half-life than K1, so a daily dose keeps a steadier level.',
      source: 'Wikipedia, NIH ODS',
      kind: 'Fat-soluble vitamin',
      body: [
        { what: 'absorbed', says: 'With fat, in the small intestine' },
        { what: 'brokenDown', says: 'Recycled by the enzyme warfarin blocks' },
        { what: 'halfLife', says: 'Longer for MK-7 than for K1' },
        { what: 'leaves', says: 'In bile and urine' },
      ],
    },
    uses: {
      text: 'Vitamin K itself is given to newborns to prevent bleeding, and to reverse warfarin. K2 supplements, usually MK-7, are sold for bone density and for keeping calcium out of the arteries, often alongside vitamin D. In Japan and other parts of Asia, a large dose of MK-4, 45 mg, is a treatment for osteoporosis. A real shortage is rare in adults.',
      source: 'NIH ODS',
      routes: 'Oral',
    },
    sideEffects: {
      text: 'None reported, and no upper level has been set, because no harm has been found from K1 or K2 in food or supplements. The NHS says 1 mg or less a day in supplements is unlikely to cause any harm. What it does do is work against warfarin.',
      source: 'NIH ODS, NHS',
    },
    advisory:
      'If you take warfarin, do not start or stop a vitamin K2 supplement without telling the clinic that checks your INR: it works directly against the medicine. Keep the vitamin K in your food steady from week to week for the same reason. Taking K2 with a meal that has some fat in it absorbs it better.',
    warnings: [
      {
        text: 'Vitamin K works against warfarin and similar anticoagulants, so a change in how much you take, up or down, changes how well the medicine works. Anyone on warfarin needs to keep their vitamin K intake steady, and tell their clinic before starting or stopping a supplement.',
        source: 'From the NIH Office of Dietary Supplements.',
        url: ODS_PRO('VitaminK'),
      },
      {
        text: 'Adults need about 1 μg of vitamin K a day for each kilogram they weigh, which a varied diet gives. Taking 1 mg or less a day in supplements is unlikely to cause any harm.',
        source: 'From the NHS.',
        url: NHS('vitamin-k'),
      },
      W.foodFirst,
    ],
    doseBasis:
      'A day’s amount of vitamin K2, in micrograms. There is no separate figure for K2: an adult needs about 1 μg of vitamin K per kilogram by the NHS’s rule, 90 μg (women) to 120 μg (men) by the US ones, mostly met by K1 from green vegetables. MK-7 supplements usually hold 45 to 180 μg. The NHS says 1,000 μg or less a day is unlikely to cause harm, and no upper level has been set.',
    doseMaxTick: 1500,
    doseUnit: 'μg',
    doseRows: [rail({ unit: 'μg', light: [10, 45], common: [45, 180], strong: [180, 1000], heavy: 1000, source: 'NIH ODS, NHS' })],
    durationRows: [time('Oral', '1–2 h', '2–4 h', '2–4 h', '2–4 d', '3–5 d')],
    combinations: [
      ai('Warfarin', 'Unsafe', 'Vitamin K is what warfarin works against, so a K2 supplement pushes the INR down and raises the risk of a clot. Never start or stop one while on warfarin without telling the clinic that checks your INR.'),
      ai('Vitamin D3', 'Low risk', 'They’re often sold together, the idea being that D brings calcium in and K2 helps put it in bone and keep it out of the artery wall. The evidence for the pairing is thin, but there’s no harm in it, and both absorb better with a meal that has some fat.'),
      ai('Vitamin E', 'Low risk', 'High-dose vitamin E gets in vitamin K’s way, which is part of its bleeding risk, so a large vitamin E dose can blunt what K2 does. At ordinary supplement doses this is a footnote.'),
    ],
    formula: 'C46H64O2',
    molarMass: 649.0,
    helpfulLinks: [
      { title: 'NIH ODS: Vitamin K', description: 'Government fact sheet', url: ODS('VitaminK') },
      { title: 'NHS: Vitamin K', description: 'Health service guide', url: NHS('vitamin-k') },
      { title: 'Wikipedia', description: 'Encyclopedia article', url: WIKI('Vitamin K2') },
      { title: '維基百科', description: 'zh:Encyclopedia article', url: ZH('維生素K2') },
      { title: '维基百科', description: 'zh:Encyclopedia article', url: ZH_HANS('维生素K2') },
    ],
  }),

  /* ── Folate ────────────────────────────────────────────────────────── */
  vitamin({
    id: 'folate',
    name: 'Folate',
    aliases: 'folic acid, vitamin B9, folacin, methylfolate, 5-MTHF, levomefolic acid',
    summary:
      'Folate is the B vitamin cells need to build DNA, so it matters most where cells divide fastest: a growing baby, and the marrow that makes blood. Folate is the form in food, in dark green leaves, pulses, liver and oranges; folic acid is the stable form in supplements and fortified foods. An adult needs 200 to 400 μg a day. Taken from before conception until the twelfth week of pregnancy, 400 μg of folic acid a day helps prevent spina bifida and the other neural tube defects, which is the clearest thing any vitamin supplement does.',
    pharmacology: {
      text: 'Folic acid is turned in the body into tetrahydrofolate, which carries single carbon units from one reaction to another: building the bases of DNA, and turning homocysteine back into methionine, a step that needs vitamin B12 as well. Where folate is short, cells can’t finish copying DNA, so the marrow turns out large, half-formed red cells, which is megaloblastic anaemia, and the same failure in an embryo’s first weeks is what leaves the neural tube unclosed. Because that step is shared with B12, folic acid can mend the blood picture of a B12 shortage while the nerve damage carries on. Methotrexate works by blocking folate, and some anti-epilepsy medicines lower it.',
      source: 'Wikipedia, NIH ODS',
      kind: 'Water-soluble vitamin (B group)',
      body: [
        { what: 'absorbed', says: 'In the small intestine; folic acid more completely than food folate' },
        { what: 'brokenDown', says: 'To tetrahydrofolate, which carries carbon units for DNA' },
        { what: 'leaves', says: 'In urine and bile' },
      ],
    },
    uses: {
      text: 'Before and during early pregnancy: 400 μg a day from before conception to week 12, and 5 mg, prescribed, for anyone with diabetes, on anti-epilepsy or HIV medicines, or with a neural tube defect in the family or in an earlier pregnancy. To treat folate deficiency anaemia. Many countries add folic acid to flour, which has cut neural tube defects.',
      source: 'NHS, NIH ODS',
      routes: 'Oral',
    },
    sideEffects: {
      text: 'Very few. The real concern isn’t a side effect but a mask: more than 1 mg a day can hide the symptoms of a B12 shortage, so the nerve damage goes unnoticed until it has done harm. That matters most to older people, who absorb B12 less well.',
      source: 'NIH ODS, NHS',
    },
    advisory:
      'Anyone who could become pregnant should take 400 μg of folic acid a day from before conception until week 12, because the neural tube closes very early, often before a pregnancy is known. More than 1,000 μg a day isn’t advised outside a doctor’s prescription, because of the B12 masking. If you’re taking folic acid for unexplained tiredness, get B12 checked at the same time.',
    warnings: [
      {
        text: 'Take 400 μg of folic acid a day from before you’re pregnant until you’re 12 weeks pregnant, to help prevent neural tube defects such as spina bifida. A higher dose, 5 mg, is prescribed if you or the baby’s father have a neural tube defect or one in the family, if an earlier pregnancy was affected, or if you have diabetes or take anti-epilepsy or HIV medicines.',
        source: 'From the NHS.',
        url: NHS_PREGNANCY,
      },
      {
        text: 'Taking more than 1 mg of folic acid a day can mask the symptoms of a B12 deficiency, which can eventually damage the nervous system if it isn’t spotted and treated. Never treat unexplained tiredness or anaemia with folic acid alone: have B12 measured too.',
        source: 'From the NHS.',
        url: NHS('vitamin-b'),
      },
      {
        text: 'Methotrexate works by blocking folate, so anyone taking it for cancer should ask before taking folic acid. Anti-epilepsy medicines such as phenytoin, carbamazepine and valproate lower folate, and folic acid can in turn lower phenytoin levels.',
        source: 'From the NIH Office of Dietary Supplements.',
        url: ODS_PRO('Folate'),
      },
      W.pregnancy,
    ],
    doseBasis:
      'A day’s amount, in micrograms of folic acid. An adult needs 200 μg by the NHS’s figure and 400 μg by the US one; 400 μg is the dose for pregnancy, and 5,000 μg (5 mg) the higher one a doctor prescribes. The US upper level for folic acid from supplements and fortified food is 1,000 μg a day, and the NHS warns that more than that can mask a B12 shortage.',
    doseMaxTick: 1500,
    doseUnit: 'μg',
    doseRows: [rail({ unit: 'μg', light: [100, 200], common: [200, 400], strong: [400, 1000], heavy: 1000, source: 'NIH ODS, NHS' })],
    durationRows: [time('Oral', '30–60 min', '30–60 min', '1–2 h', '3–6 h', '6–8 h')],
    combinations: [
      ai('Vitamin B12', 'Caution', 'Folic acid can mend the anaemia a B12 shortage causes while leaving the nerve damage to go on, so taking folate alone can hide a B12 problem. They belong together: have both measured, and don’t take high-dose folic acid on its own for tiredness.'),
      ai('Alcohol', 'Caution', 'Heavy drinking lowers folate, by replacing meals and by interfering with how the gut takes it up, and it’s a common cause of folate deficiency anaemia. Someone drinking heavily usually needs thiamine as well, and food more than either.'),
      ai('Phenytoin', 'Caution', 'Phenytoin lowers folate, and folic acid can in turn lower phenytoin levels, enough in some people to let a seizure through. The two are managed together by a doctor, and anyone on anti-epilepsy medicines planning a pregnancy takes the 5 mg dose under their care.'),
    ],
    formula: 'C19H19N7O6',
    molarMass: 441.4,
    helpfulLinks: [
      { title: 'NIH ODS: Folate', description: 'Government fact sheet', url: ODS('Folate') },
      { title: 'NHS: B vitamins and folic acid', description: 'Health service guide', url: NHS('vitamin-b') },
      { title: 'NHS: Vitamins in pregnancy', description: 'Health service guide', url: NHS_PREGNANCY },
      { title: 'Wikipedia', description: 'Encyclopedia article', url: WIKI('Folate') },
      { title: '維基百科', description: 'zh:Encyclopedia article', url: ZH('葉酸') },
      { title: '维基百科', description: 'zh:Encyclopedia article', url: ZH_HANS('叶酸') },
    ],
  }),
];
