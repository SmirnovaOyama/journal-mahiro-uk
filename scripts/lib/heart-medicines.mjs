// Medicines for blood pressure and the heart, written by hand: beta
// blockers, calcium channel blockers, ACE inhibitors, angiotensin II
// receptor blockers (sartans), diuretics, alpha blockers, the central
// alpha-2 agonists, the vasodilators, ivabradine and digoxin.
//
// Nothing the sync reads covers them (PsychonautWiki and TripSit have
// propranolol and clonidine only), so each is written here, the way
// metformin is in scripts/sync-substances.mjs, and that script adds them to
// the catalogue. Their doses and timings are from each one's US label (the
// FDA's, as DailyMed serves it: the link is on the page) and the NHS, read on
// 2026-11-29. A dose row is one dose: light is a low or starting dose, common
// the usual one, strong the top of the licensed range, heavy above it.
// Timings are what one dose does to blood pressure or the heart rate.
//
// Each class's words are said once, below, and shared by its members, so
// each is translated once: their 正體中文 is in src/lib/zh-Hant-data.ts,
// under `passages`, and the 简体中文 is written from it (scripts/zh-hans.mjs).
// What each one does with other drugs is AI's (src/lib/traits.ts and
// lib/mix.ts), and the pairs named here say so.

const DAILYMED = (setid) => `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${setid}`;
const NHS = (slug) => `https://www.nhs.uk/medicines/${slug}/`;
// Arotinolol isn't sold in the US: its label is Japan's, as the PMDA serves
// it (Sumitomo Pharma's, which was Almarl until 2012), read on 2026-11-29.
const PMDA_AROTINOLOL = 'https://www.pmda.go.jp/PmdaSearch/iyakuDetail/400093_2123014F1094_1_09';
const AHA = 'https://doi.org/10.1161/CIRCULATIONAHA.107.188950';
const SICK_DAYS = 'https://www.thinkkidneys.nhs.uk/aki/wp-content/uploads/sites/2/2018/01/Think-Kidneys-Sick-Day-Guidance-2018.pdf';

/* ── the dose rail ───────────────────────────────────────────────────────
   Drawn as sync-substances.mjs draws one from PsychonautWiki's figures: the
   rail runs from a little below the lightest dose to well past the heaviest,
   and each level starts where its words say. A level given as one amount
   (amlodipine's 2.5 mg) reaches to where the next one starts. */
const fmt = (n) => String(Number(n.toFixed(3)));
const span = ([a, b], unit) => (a === b ? `${fmt(a)} ${unit}` : `${fmt(a)}–${fmt(b)} ${unit}`);
function rail({ roa, unit = 'mg', light, common, strong, heavy, absorbed, source = 'FDA label' }) {
  const lo = light[0] * 0.8;
  const hi = Math.max(heavy * 1.35, common[1] * 2.2);
  const top = (r, next) => (r[0] === r[1] ? next : r[1]);
  return {
    roa,
    source,
    unit,
    ...(absorbed ? { absorbed: { min: absorbed[0], max: absorbed[1], source } } : {}),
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

/* ── what each class says ────────────────────────────────────────────────── */

const W = {
  // Beta blockers
  bbStop: {
    text: 'Don’t stop taking it suddenly. The heart, used to being slowed, can race, and angina or a heart attack can follow, more so in people with heart disease. A doctor lowers the dose over one to two weeks.',
    source: 'From the FDA label.',
  },
  bbStimulants: {
    text: 'A beta blocker doesn’t make a stimulant safe for the heart. On cocaine it slows the pulse but leaves the cocaine free to narrow blood vessels, the heart’s own among them, so blood pressure can climb and chest pain get worse: for this reason doctors avoid beta blockers for chest pain after cocaine. Amphetamine, methamphetamine and MDMA act on the same nerves.',
    source: 'From the American Heart Association.',
    url: AHA,
  },
  bbAsthma: {
    text: 'Beta blockers can tighten the airways and bring on an asthma attack. Propranolol, carvedilol and labetalol, which block the airways’ beta-2 receptors as well, do so most; selective ones such as bisoprolol less, but still at times. People with asthma are usually given another medicine, and wheezing or breathlessness on one needs a doctor that day.',
    source: 'From the FDA label.',
  },
  bbSugar: {
    text: 'It can hide the shaking and racing heart that warn of low blood sugar, which matters for people on insulin or a sulfonylurea, and after drinking without eating. Sweating, hunger and confusion still come.',
    source: 'From the FDA label.',
  },
  // Calcium channel blockers
  grapefruit: {
    text: 'Grapefruit and grapefruit juice stop the gut breaking it down, so more of it reaches the blood and side effects such as dizziness and low blood pressure are more likely. Avoid them while taking it.',
    source: 'From the NHS.',
  },
  rateLimiting: {
    text: 'Taken with a beta blocker, digoxin, ivabradine or clonidine, it can slow the heart too far or stop each beat passing on from the upper chambers to the lower. These are combined only when a doctor is watching the heart rate, and ivabradine not at all.',
    source: 'From the FDA label.',
  },
  cyp3a4: {
    text: 'It slows how the liver clears many other drugs, among them fentanyl, oxycodone, buprenorphine, alprazolam, triazolam, midazolam, sildenafil and some statins, so the same dose of them hits harder and lasts longer.',
    source: 'From the FDA label.',
  },
  weakHeart: {
    text: 'It makes the heart beat less forcefully, so it isn’t given to people whose heart failure comes from a weakened heart muscle.',
    source: 'From the FDA label.',
  },
  ccbOverdose:
    'An overdose of a calcium channel blocker is one of the most dangerous: blood pressure and the heart rate can fall too far to keep the heart and kidneys supplied, and with extended release the worst can come 12 hours or more later. Anyone who has taken more than their prescribed dose needs an ambulance, even if they feel well.',
  // ACE inhibitors and sartans
  pregnancy: {
    text: 'It isn’t taken in pregnancy: from the second trimester it can harm the baby’s kidneys and skull and can kill it. Anyone who could become pregnant talks to a doctor before trying, and stops it and sees one as soon as a test is positive.',
    source: 'From the FDA label.',
  },
  potassium: {
    text: 'It makes the body keep potassium and can strain the kidneys, so a blood test checks both before it starts, a week or two after, and after each dose increase. Potassium supplements, salt substitutes such as LoSalt, and spironolactone or another potassium-sparing diuretic add to it.',
    source: 'From the NHS.',
    // Said on the NHS's page for each one that has a page; losartan's is one.
    nhsFallback: NHS('losartan'),
  },
  sickDays: {
    text: 'Being ill with vomiting, diarrhoea or a fever, or dried out after a long night in the heat, can drop blood pressure and harm the kidneys while taking it. Many doctors advise pausing it until you’ve been eating and drinking normally for 24 to 48 hours: ask a pharmacist or doctor.',
    source: 'From the NHS (Think Kidneys).',
    url: SICK_DAYS,
  },
  angioedema: {
    text: 'Rarely the face, lips, tongue or throat swell (angioedema), sometimes after years on it, and more often in people of African descent. Swelling of the tongue or throat, or trouble breathing or swallowing, needs an ambulance.',
    source: 'From the NHS.',
    url: 'https://www.nhs.uk/conditions/angioedema/',
  },
  // Diuretics
  saltAndWater: {
    text: 'It can lower the potassium and sodium in the blood, more so in older people, so blood tests check them. Muscle cramps, weakness, confusion or an uneven heartbeat can be signs. MDMA also lowers sodium: together, with a lot of water drunk on top, the sodium can fall far enough to swell the brain.',
    source: 'From the NHS and the FDA label.',
  },
  // Alpha blockers
  firstDose: {
    text: 'The first dose, the first after a few days without it, or the first at a higher dose can drop blood pressure enough to faint, usually within 30 to 90 minutes. It’s taken at bedtime to start with: get up slowly, and sit or lie down if you feel light-headed.',
    source: 'From the FDA label.',
  },
  pde5: {
    text: 'With sildenafil, tadalafil or another medicine for erections, blood pressure can fall sharply. The labels advise being settled on the alpha blocker first, then starting the other at its lowest dose, and not taking sildenafil above 25 mg within 4 hours of it.',
    source: 'From the FDA label.',
  },
  cataract: {
    text: 'Before cataract surgery, tell the eye surgeon: it can make the iris go floppy during the operation, even after it’s been stopped.',
    source: 'From the FDA label.',
  },
};

const ADVISORY = {
  bb: 'An overdose of a beta blocker can slow the heart and drop blood pressure far enough to faint or for the heart to stop, usually within a few hours. Anyone who has taken more than their prescribed dose needs medical help straight away, and an ambulance if they feel faint, dizzy or breathless or took a lot.',
  raas: 'It must not be taken in pregnancy, and rarely the face, tongue or throat swell, which needs an ambulance. An overdose mostly drops blood pressure: lie down with the legs raised and get medical help.',
  alpha: 'An overdose drops blood pressure far enough to faint: lay the person down with their legs raised and get medical help.',
  diuretic: 'It makes the body lose water and salts, so being ill with vomiting or diarrhoea, sweating a lot or drinking little can leave it dried out, with low blood pressure, cramps and kidney strain. An overdose does the same, faster: get medical help.',
};

const SIDE = {
  bb: 'Feeling tired, dizzy or light-headed, cold hands and feet, a slow heartbeat, headaches, and feeling sick, diarrhoea or constipation are common, and most ease within the first weeks. Some people sleep badly or have vivid dreams, more often on beta blockers that reach the brain easily, such as propranolol and metoprolol. Less often it causes erection problems or low mood. A heartbeat so slow that you feel faint, or wheezing, needs a doctor that day.',
  dhp: 'Swollen ankles and feet are the commonest side effect, more so at higher doses: they come from blood pooling in widened vessels, not from fluid the body keeps, so a diuretic does little for them. Headaches, a flushed face, dizziness, tiredness and a fast or pounding heartbeat are common in the first weeks. Over months the gums can grow over the teeth; brushing, flossing and a dentist help.',
  rate: 'Constipation is common, above all with verapamil. Headaches, dizziness, flushing, swollen ankles, tiredness and a slow heartbeat can happen. A heartbeat so slow that you feel faint, or new breathlessness, needs a doctor straight away.',
  acei: 'A dry, tickly cough that won’t go away is the commonest side effect, and it stops within weeks of changing to another medicine, often a sartan. Dizziness, above all in the first days or after a dose goes up, headaches, tiredness and feeling sick are common too. Rarely the face, lips, tongue or throat swell (angioedema).',
  arb: 'Most people have none. Dizziness, above all in the first days or after a dose goes up, headaches, tiredness, and back or joint aches are the commonest. Rarely the face, lips, tongue or throat swell (angioedema). Unlike an ACE inhibitor it seldom causes a cough.',
  thiazide: 'You pass more urine for some hours after each dose, which is why it’s taken in the morning. Dizziness on standing, thirst, muscle cramps, and skin that burns more easily in the sun are common. It can lower potassium and sodium and raise blood sugar, uric acid (and with it gout) and cholesterol a little, so blood tests check them.',
  alpha: 'Dizziness or fainting on standing up is the main one, worst after the first dose or a dose increase. Headaches, tiredness, weakness, a stuffy nose, swollen ankles and feeling sick are common. Rarely it causes an erection that won’t go down (priapism), which needs A&E.',
};

const PHARM = {
  bbNonSelective:
    'It blocks both kinds of beta receptor that adrenaline and noradrenaline act on: beta-1 in the heart, which slows it and makes it beat less forcefully, and beta-2 in the airways, blood vessels and muscles. That’s why it also calms the pounding heart and shaking of stage fright, and why it can tighten the airways in asthma. It passes easily into the brain, which may be why some people have vivid dreams on it.',
  bbSelective:
    'It blocks beta-1 receptors, the ones adrenaline and noradrenaline act on in the heart, so the heart beats more slowly and less forcefully, needs less oxygen and pushes blood out at a lower pressure. It also lowers the kidneys’ release of renin, a hormone that raises blood pressure. At usual doses it leaves the beta-2 receptors of the airways mostly alone, though not entirely.',
  dhp: 'It blocks L-type calcium channels in the muscle of the artery walls. With less calcium coming in, the muscle relaxes, the arteries widen and blood pressure falls. At usual doses it acts on the blood vessels far more than on the heart, so it doesn’t slow the heartbeat, and the heart may beat a little faster to make up.',
  rate: 'It blocks L-type calcium channels in the heart as well as in the arteries. In the heart this slows the natural pacemaker and the passing of each beat from the upper chambers to the lower, so the heart beats more slowly and less forcefully; in the arteries it widens them. That’s why it’s used to slow a fast heart rhythm such as atrial fibrillation, as well as for blood pressure and angina.',
  acei: 'It blocks angiotensin-converting enzyme (ACE), which makes angiotensin II, a hormone that tightens blood vessels and makes the kidneys keep salt and water. With less of it the vessels relax and the body holds less fluid, so blood pressure falls and the heart works less hard. The same enzyme breaks down bradykinin, and the bradykinin that builds up is behind the dry cough many people get.',
  arb: 'It blocks the AT1 receptors that angiotensin II acts on, a hormone that tightens blood vessels and makes the kidneys keep salt and water. The vessels relax and the body holds less fluid, so blood pressure falls. Unlike an ACE inhibitor it doesn’t let bradykinin build up, so it seldom causes a cough, and it’s what many people are given when an ACE inhibitor’s cough is too much.',
  thiazide:
    'It blocks the carrier that takes sodium and chloride back into the blood in the distal tubule of the kidney, so more salt, and the water with it, leaves in the urine. Over the first weeks the blood volume falls; after that the blood vessels relax a little, in a way not fully understood, and that keeps blood pressure down.',
  alpha:
    'It blocks alpha-1 receptors, the ones noradrenaline acts on to tighten blood vessels and the muscle of the prostate and the neck of the bladder. The vessels widen, so blood pressure falls, and urine flows more easily past an enlarged prostate.',
};

const EFFECTS = {
  bb: ['Decreased heart rate', 'Fatigue', 'Dizziness', 'Cold hands and feet'],
  dhp: ['Ankle swelling', 'Headache', 'Flushing of the face', 'Dizziness', 'Increased heart rate'],
  rate: ['Decreased heart rate', 'Constipation', 'Dizziness', 'Headache', 'Ankle swelling'],
  acei: ['Dry cough', 'Dizziness', 'Headache', 'Fatigue'],
  arb: ['Dizziness', 'Headache', 'Fatigue'],
  thiazide: ['Frequent urination', 'Thirst', 'Dizziness on standing', 'Muscle cramps'],
  alpha: ['Dizziness on standing', 'Headache', 'Fatigue', 'Stuffy nose'],
};

/* ── what each class mixes badly with, as lib/mix.ts works it out ────────
   AI's, the same words the mix checker gives, so the page can name them. */
const MIX = {
  cocaine: 'A beta blocker leaves cocaine free to narrow blood vessels, the heart’s own among them, so blood pressure can climb and chest pain get worse. Doctors avoid giving one for chest pain after cocaine.',
  stimulant: 'A beta blocker slows the pulse but doesn’t protect the heart from a stimulant, which can still narrow blood vessels and push blood pressure up. Keep the stimulant dose low.',
  heartBlock: 'Both slow the heart and the passing of each beat through it. Together the pulse can fall dangerously low or the beat stop getting through: they’re combined only when a doctor is watching the heart rate.',
  alcohol: 'Alcohol lowers blood pressure for a few hours as well, so you may feel dizzy or faint, above all when standing up quickly. Drink less than usual, and sit or lie down if you feel light-headed.',
  raasTwice: 'Both block the same hormone system. Together they make kidney failure and dangerously high potassium more likely without protecting the heart any more, so they aren’t prescribed together.',
  lithium: 'It makes the kidneys hold on to lithium, which can build up to a poisonous level. If both are prescribed, lithium levels are checked more often.',
  nsaid: 'Anti-inflammatory painkillers weaken its effect on blood pressure and, taken for more than a few days, can strain the kidneys, more so with a diuretic as well. An occasional dose is usually fine, and so is low-dose aspirin taken for the heart.',
  potassium: 'Both make the body keep potassium. Together it can climb high enough to upset the heartbeat, so they’re prescribed together only with regular blood tests.',
  mdmaSalt: 'A diuretic dries the body out and can lower the sodium in the blood, and a long night on MDMA or a stimulant does both too. Sip water steadily, no more than about 500 mL an hour, have something salty or a sports drink, and get help for a headache, vomiting or confusion.',
  stimulantBp: 'The stimulant pushes blood pressure and heart rate up, against what this medicine is for, and strains a heart that may already need it. Keep the stimulant dose low.',
  pde5: 'Both widen blood vessels. Together blood pressure can drop sharply, more so in the first days of either: take the lowest dose of the erection medicine, hours apart from the alpha blocker.',
  slowHeart: 'Both slow the heart. Together the pulse can drop low enough to make you dizzy or faint.',
  cyp3a4Opioid: 'It slows how the liver clears this opioid, so the same dose rises in the blood and lasts longer, and breathing can slow dangerously. Its label warns against the pair: if both are prescribed, start the opioid low.',
  cyp3a4Benzo: 'It slows how the liver clears this one, so the same dose hits harder and lasts longer. Take a lower dose.',
  digoxinUp: 'It raises the level of digoxin in the blood and slows the heart as well: digoxin poisoning and a dangerously slow heartbeat are more likely. Digoxin’s dose is lowered and its level checked.',
  digoxinSalt: 'The diuretic can lower potassium, and with less potassium digoxin poisons the heart more easily. Blood tests check both.',
  ivabradine: 'It raises the level of ivabradine and slows the heart as well, so the two are never taken together.',
};
const ai = (substance, status, note) => ({ substance, status, ai: true, note });
const COMBOS = {
  bb: [
    ai('Cocaine', 'Unsafe', MIX.cocaine),
    ai('Amphetamine', 'Caution', MIX.stimulant),
    ai('Methamphetamine', 'Caution', MIX.stimulant),
    ai('MDMA', 'Caution', MIX.stimulant),
    ai('Verapamil', 'Unsafe', MIX.heartBlock),
    ai('Diltiazem', 'Unsafe', MIX.heartBlock),
    ai('Alcohol', 'Caution', MIX.alcohol),
  ],
  rate: [
    ai('Ivabradine', 'Unsafe', MIX.ivabradine),
    ai('Fentanyl', 'Unsafe', MIX.cyp3a4Opioid),
    ai('Oxycodone', 'Unsafe', MIX.cyp3a4Opioid),
    ai('Buprenorphine', 'Caution', MIX.cyp3a4Opioid),
    ai('Alprazolam', 'Caution', MIX.cyp3a4Benzo),
    ai('Triazolam', 'Caution', MIX.cyp3a4Benzo),
    ai('Midazolam', 'Caution', MIX.cyp3a4Benzo),
    ai('Cocaine', 'Caution', MIX.stimulantBp),
    ai('Alcohol', 'Caution', MIX.alcohol),
  ],
  raas: [
    ai('Lithium', 'Unsafe', MIX.lithium),
    ai('Spironolactone', 'Caution', MIX.potassium),
    ai('Ibuprofen', 'Caution', MIX.nsaid),
    ai('Naproxen', 'Caution', MIX.nsaid),
    ai('Diclofenac', 'Caution', MIX.nsaid),
    ai('Alcohol', 'Caution', MIX.alcohol),
  ],
  diuretic: [
    ai('Lithium', 'Unsafe', MIX.lithium),
    ai('MDMA', 'Caution', MIX.mdmaSalt),
    ai('Ibuprofen', 'Caution', MIX.nsaid),
    ai('Naproxen', 'Caution', MIX.nsaid),
    ai('Digoxin', 'Caution', MIX.digoxinSalt),
    ai('Alcohol', 'Caution', MIX.alcohol),
  ],
  dhp: [ai('Cocaine', 'Caution', MIX.stimulantBp), ai('Alcohol', 'Caution', MIX.alcohol)],
  alpha: [ai('Viagra', 'Caution', MIX.pde5), ai('Cialis', 'Caution', MIX.pde5), ai('Alcohol', 'Caution', MIX.alcohol)],
};

/* ── one medicine ────────────────────────────────────────────────────────── */

function med(m) {
  // Its label: the FDA's on DailyMed, or for one the US doesn't sell
  // (arotinolol), the label where it is sold, given as `labelSource`.
  const src = m.labelSource ?? { name: 'FDA label', title: `DailyMed: ${m.label}`, url: DAILYMED(m.setid) };
  const links = [];
  if (m.nhs) links.push({ title: `NHS: ${m.name}`, description: 'Health service guide', url: NHS(m.nhs) });
  links.push({ title: src.title, description: src.name, url: src.url });
  links.push({ title: 'Wikipedia', description: 'Encyclopedia article', url: `https://en.wikipedia.org/wiki/${m.wiki ?? m.name}` });
  if (m.zhwiki) {
    const t = encodeURIComponent(m.zhwiki);
    links.push(
      { title: '維基百科', description: 'zh:Encyclopedia article', url: `https://zh.wikipedia.org/zh-tw/${t}` },
      { title: '维基百科', description: 'zh:Encyclopedia article', url: `https://zh.wikipedia.org/zh-cn/${t}` },
    );
  }
  const label = src.url;
  const nhs = m.nhs ? NHS(m.nhs) : null;
  const named = m.nhs ? `NHS, ${src.name}` : src.name;
  // A warning with no address of its own points to this medicine's label,
  // or to its NHS page where the NHS says it.
  const warn = ({ nhsFallback, ...w }) => ({ ...w, url: w.url ?? (/NHS/.test(w.source) ? nhs ?? nhsFallback ?? label : label) });
  return {
    id: m.id,
    name: m.name,
    aliases: m.aliases,
    category: 'Cardiovascular',
    form: m.form ?? 'tablet',
    status: 'Well-documented',
    chemicalClass: m.family,
    psychoactiveClass: m.use,
    halfLife: m.halfLife,
    summarySources: named,
    summary: m.summary,
    pharmacology: { text: m.pharm, source: src.name, kind: m.kind, body: m.body },
    uses: { text: m.uses, source: named, brands: m.brands, routes: 'Oral' },
    sideEffects: { text: m.side, source: named },
    advisory: m.advisory,
    warnings: (m.warnings ?? []).map(warn),
    doseBasis: m.doseBasis,
    doseUnit: m.doseRows[0].unit,
    doseRows: m.doseRows,
    durationSources: src.name,
    durationRows: m.durationRows,
    subjectiveEffects: (m.effects ?? []).map((name) => ({ name })),
    combinations: m.combos ?? [],
    formula: m.formula,
    molarMass: m.molarMass,
    helpfulLinks: [...links, ...(m.links ?? [])],
  };
}

const body = (absorbed, halfLife, brokenDown, leaves, turnsInto) => [
  ...(absorbed ? [{ what: 'absorbed', says: absorbed }] : []),
  { what: 'halfLife', says: halfLife },
  { what: 'brokenDown', says: brokenDown },
  ...(turnsInto ? [{ what: 'turnsInto', says: turnsInto }] : []),
  { what: 'leaves', says: leaves },
];

/* ── beta blockers ───────────────────────────────────────────────────────── */

const BB = { family: 'Beta blockers', use: 'Antihypertensive', side: SIDE.bb, advisory: ADVISORY.bb, effects: EFFECTS.bb, combos: COMBOS.bb };
const bbWarnings = [W.bbStop, W.bbStimulants, W.bbAsthma, W.bbSugar];
const ACEI = {
  family: 'ACE inhibitors',
  use: 'Antihypertensive',
  kind: 'ACE inhibitor',
  pharm: PHARM.acei,
  side: SIDE.acei,
  advisory: ADVISORY.raas,
  effects: EFFECTS.acei,
  combos: COMBOS.raas,
  warnings: [W.pregnancy, W.angioedema, W.potassium, W.sickDays],
};
const arbWarnings = [W.pregnancy, W.potassium, W.sickDays, W.angioedema];
const ARB = {
  family: 'Angiotensin II receptor blockers',
  use: 'Antihypertensive',
  kind: 'Angiotensin II receptor blocker (sartan)',
  pharm: PHARM.arb,
  side: SIDE.arb,
  advisory: ADVISORY.raas,
  effects: EFFECTS.arb,
  combos: COMBOS.raas,
};
const thiazideWarnings = [W.saltAndWater, W.sickDays];
const THIAZIDE = {
  family: 'Thiazide diuretics',
  use: 'Diuretic, antihypertensive',
  pharm: PHARM.thiazide,
  side: SIDE.thiazide,
  advisory: ADVISORY.diuretic,
  effects: EFFECTS.thiazide,
  combos: COMBOS.diuretic,
};
const ALPHA = {
  family: 'Alpha blockers',
  use: 'Antihypertensive',
  kind: 'Alpha-1 blocker',
  side: SIDE.alpha,
  advisory: ADVISORY.alpha,
  effects: EFFECTS.alpha,
  combos: COMBOS.alpha,
  warnings: [W.firstDose, W.pde5, W.cataract],
};

export const HEART_MEDICINES = [
  med({
    ...BB,
    id: 'propranolol',
    name: 'Propranolol',
    aliases: 'Inderal, Inderal LA, InnoPran XL, Hemangeol, Deralin, propranolol hydrochloride, propranolol MR, propranolol SR',
    kind: 'Non-selective beta blocker',
    halfLife: '3–6 h',
    summary:
      'Propranolol is a beta blocker, the first to be widely used. It slows the heart and lowers blood pressure, and it calms the pounding heart, shaking and sweating that come with anxiety, which is why it’s often prescribed for stage fright and anxiety, though it does nothing for the worry itself. It’s also taken to prevent migraine and for a tremor. It’s only available with a prescription.',
    pharm: PHARM.bbNonSelective,
    body: body('25% (extensive first-pass metabolism)', '3–6 hours', 'Liver (CYP2D6, CYP1A2, glucuronidation)', 'Urine (91%, metabolites)'),
    uses:
      'The physical symptoms of anxiety, such as a racing heart, sweating and shaking, often taken only before a stressful event; preventing migraine; essential tremor; high blood pressure, though it’s seldom the first choice now; angina, and some fast heart rhythms; an overactive thyroid until other treatment works; and, as a syrup, a growing birthmark (infantile haemangioma).',
    brands: 'Inderal, Inderal LA, InnoPran XL, Hemangeol',
    advisory:
      'Propranolol is one of the most dangerous medicines in overdose. Within a few hours it can slow the heart, drop blood pressure, and bring on seizures and coma, and a few weeks’ supply taken at once has killed. In England it has been behind many deaths by overdose of people prescribed it for anxiety or migraine, often with an antidepressant. Anyone who has taken more than their prescribed dose needs an ambulance at once, even if they feel well.',
    warnings: [
      {
        text: 'England’s patient safety body has warned that the danger of propranolol in overdose is under-recognised, and that people prescribed it for migraine or anxiety who also have depression are among those most at risk of using it to self-harm.',
        source: 'From the HSSIB.',
        url: 'https://www.hssib.org.uk/patient-safety-investigations/potential-under-recognised-risk-of-harm-from-the-use-of-propranolol/investigation-report/',
      },
      ...bbWarnings,
    ],
    doseBasis:
      'Amounts are for one dose. For anxiety it’s usually 10 to 40 mg, up to three times a day or only before a stressful event; for blood pressure or migraine 40 to 80 mg two or three times a day, or 80 to 160 mg once a day as extended release. Take it as it’s prescribed: an extra dose can be dangerous.',
    doseRows: [
      rail({ roa: 'Oral', light: [10, 20], common: [40, 80], strong: [80, 160], heavy: 240, absorbed: [25, 25] }),
      rail({ roa: 'Oral (extended release)', light: [60, 80], common: [80, 160], strong: [160, 320], heavy: 480 }),
    ],
    durationRows: [
      time('Oral', '30–60 min', '1–2 h', '2–4 h', '3–6 h', '6–12 h'),
      time('Oral (extended release)', '1–2 h', '4–6 h', '6–10 h', '8–12 h', '24 h'),
    ],
    effects: ['Decreased heart rate', 'Anxiety suppression', 'Fatigue', 'Dizziness', 'Cold hands and feet', 'Vivid dreams'],
    formula: 'C16H21NO2',
    molarMass: 259.34,
    nhs: 'propranolol',
    label: 'Propranolol',
    setid: '062a1734-00d1-4871-8e7e-450b0ff5864c',
    links: [{ title: 'TripSit Factsheet', description: 'Rapid harm-reduction summary and combination data', url: 'https://drugs.tripsit.me/propranolol' }],
  }),
  med({
    ...BB,
    id: 'metoprolol',
    name: 'Metoprolol',
    aliases: 'Lopressor, Toprol-XL, Betaloc, Betaloc ZOK, Kapspargo, metoprolol tartrate, metoprolol succinate, metoprolol ER, metoprolol XL',
    kind: 'Beta-1 selective beta blocker',
    halfLife: '3–7 h',
    summary:
      'Metoprolol is a beta blocker that acts mainly on the heart. It slows the heartbeat and lowers blood pressure, and it’s one of the medicines most often prescribed for the heart: for high blood pressure, angina, after a heart attack, in heart failure and to slow a fast heartbeat. It comes as tartrate, taken two or three times a day, and as succinate, released slowly over a day. It’s only available with a prescription.',
    pharm: PHARM.bbSelective,
    body: body('50% (first-pass metabolism)', '3–7 hours', 'Liver (CYP2D6)', 'Urine (mostly metabolites)'),
    uses:
      'High blood pressure; angina; after a heart attack, to protect the heart; heart failure, as extended release; fast heart rhythms such as atrial fibrillation; and preventing migraine. About 1 in 12 people of European descent break it down slowly (CYP2D6 poor metabolisers) and get several times the usual level.',
    brands: 'Lopressor, Toprol-XL, Betaloc, Betaloc ZOK',
    warnings: bbWarnings,
    doseBasis:
      'Amounts are for one dose. Tartrate is taken twice a day, usually 50 to 100 mg each time, up to 400 or 450 mg a day; succinate (extended release) once a day, 25 to 200 mg, from 12.5 mg in heart failure. In mainland China succinate tablets are labelled 23.75, 47.5 and 95 mg, the same as 25, 50 and 100 mg of tartrate. Take it with or just after food.',
    doseRows: [
      rail({ roa: 'Oral', light: [12.5, 25], common: [25, 100], strong: [100, 200], heavy: 300, absorbed: [50, 50] }),
      rail({ roa: 'Oral (extended release)', light: [12.5, 25], common: [25, 100], strong: [100, 200], heavy: 400 }),
    ],
    durationRows: [
      time('Oral', '30–60 min', '1–1.5 h', '2–4 h', '3–6 h', '6–12 h'),
      time('Oral (extended release)', '1–2 h', '3–6 h', '6–12 h', '6–10 h', '24 h'),
    ],
    effects: [...EFFECTS.bb, 'Vivid dreams'],
    formula: 'C15H25NO3',
    molarMass: 267.36,
    nhs: 'metoprolol',
    label: 'Lopressor',
    setid: '0283bc9d-6998-493a-824a-d4c85f704111',
    zhwiki: '美托洛尔',
  }),
  med({
    ...BB,
    id: 'atenolol',
    name: 'Atenolol',
    aliases: 'Tenormin, Tenoretic',
    kind: 'Beta-1 selective beta blocker',
    halfLife: '6–7 h',
    summary:
      'Atenolol is a beta blocker that acts mainly on the heart and hardly reaches the brain. It slows the heartbeat and lowers blood pressure, and one dose lasts a day. It leaves the body through the kidneys without being broken down, so it builds up when they work less well. It’s only available with a prescription.',
    pharm: PHARM.bbSelective,
    body: body('50%', '6–7 hours', 'Not significantly metabolized', 'Urine (unchanged)'),
    uses: 'High blood pressure; angina; after a heart attack; fast heart rhythms; and, off-label, preventing migraine and the physical symptoms of anxiety.',
    brands: 'Tenormin',
    warnings: bbWarnings,
    doseBasis:
      'Amounts are for one dose, taken once a day: 25 to 50 mg for blood pressure, up to 100 mg, and up to 200 mg for angina in the US. The dose is lowered when the kidneys work less well. Take it as it’s prescribed.',
    doseRows: [rail({ roa: 'Oral', light: [12.5, 25], common: [25, 50], strong: [50, 100], heavy: 200, absorbed: [50, 50] })],
    durationRows: [time('Oral', '30–60 min', '1–3 h', '4–8 h', '12–16 h', '24 h')],
    formula: 'C14H22N2O3',
    molarMass: 266.34,
    nhs: 'atenolol',
    label: 'Atenolol',
    setid: '0fadc652-b075-46ec-ae05-beaf7d91ae13',
    zhwiki: '阿替洛尔',
  }),
  med({
    ...BB,
    id: 'bisoprolol',
    name: 'Bisoprolol',
    aliases: 'Concor, Zebeta, Cardicor, Emcor, Monocor, bisoprolol fumarate',
    kind: 'Beta-1 selective beta blocker',
    halfLife: '9–12 h',
    summary:
      'Bisoprolol is a beta blocker, among the most selective for the heart. It slows the heartbeat and lowers blood pressure, one dose lasts a day, and it’s one of the beta blockers shown to help people with heart failure live longer. It’s only available with a prescription.',
    pharm: PHARM.bbSelective,
    body: body('80%', '9–12 hours', 'Liver (CYP3A4), partly', 'Urine (50% unchanged)'),
    uses: 'High blood pressure; heart failure, starting from 1.25 mg; angina; and fast heart rhythms such as atrial fibrillation.',
    brands: 'Concor, Zebeta, Cardicor',
    warnings: bbWarnings,
    doseBasis:
      'Amounts are for one dose, taken once a day in the morning: usually 5 to 10 mg, up to 20 mg; in heart failure it starts at 1.25 mg and rises slowly, up to 10 mg. Take it as it’s prescribed.',
    doseRows: [rail({ roa: 'Oral', light: [1.25, 2.5], common: [5, 10], strong: [10, 20], heavy: 30, absorbed: [80, 80] })],
    durationRows: [time('Oral', '30–60 min', '1–3 h', '4–8 h', '12–16 h', '24 h')],
    formula: 'C18H31NO4',
    molarMass: 325.4,
    nhs: 'bisoprolol',
    label: 'Bisoprolol fumarate',
    setid: '084308e4-3b8b-40d6-acbf-d775772a8a73',
    zhwiki: '毕索洛尔',
  }),
  med({
    ...BB,
    id: 'carvedilol',
    name: 'Carvedilol',
    aliases: 'Coreg, Coreg CR, Dilatrend, Eucardic',
    kind: 'Beta and alpha-1 blocker',
    halfLife: '7–10 h',
    summary:
      'Carvedilol is a beta blocker that also widens blood vessels. It slows the heart and lowers blood pressure, and it’s one of the beta blockers shown to help people with heart failure live longer. It’s taken twice a day with food. It’s only available with a prescription.',
    pharm:
      'It blocks beta-1 and beta-2 receptors, which slows the heart and makes it beat less forcefully, and alpha-1 receptors in the blood vessels, which widens them, so it lowers blood pressure both ways. Because it blocks the airways’ beta-2 receptors too, it isn’t given to people with asthma.',
    body: body('25–35% (first-pass metabolism)', '7–10 hours', 'Liver (CYP2D6, CYP2C9)', 'Feces (60%), urine (16%)'),
    uses: 'Heart failure; high blood pressure; and the weakened heart after a heart attack.',
    brands: 'Coreg, Dilatrend, Eucardic',
    warnings: bbWarnings,
    doseBasis:
      'Amounts are for one dose, taken twice a day with food. For blood pressure it starts at 6.25 mg and can rise to 25 mg; in heart failure it starts at 3.125 mg and rises every two weeks, up to 25 mg, or 50 mg for someone over 85 kg. Taking it with food slows how fast it gets in and makes dizziness on standing less likely.',
    doseRows: [rail({ roa: 'Oral', light: [3.125, 6.25], common: [6.25, 25], strong: [25, 50], heavy: 75, absorbed: [25, 35] })],
    durationRows: [time('Oral', '30–60 min', '1–1.5 h', '2–4 h', '4–8 h', '8–12 h')],
    effects: [...EFFECTS.bb, 'Dizziness on standing'],
    formula: 'C24H26N2O4',
    molarMass: 406.5,
    nhs: 'carvedilol',
    label: 'Carvedilol',
    setid: '03b7c07c-14ba-40c8-8c0a-8dfa4a10f580',
    zhwiki: '卡維地洛',
  }),
  med({
    ...BB,
    id: 'nebivolol',
    name: 'Nebivolol',
    aliases: 'Bystolic, Nebilet, Nebivolol hydrochloride',
    kind: 'Beta-1 selective beta blocker that widens blood vessels',
    halfLife: '12–19 h',
    summary:
      'Nebivolol is the most selective of the beta blockers for the heart, and it also widens blood vessels. It slows the heartbeat and lowers blood pressure, and one dose lasts a day. It’s only available with a prescription.',
    pharm:
      'It blocks beta-1 receptors in the heart more selectively than any other beta blocker, and makes the lining of blood vessels release nitric oxide, which widens them. Together these slow the heart and lower blood pressure.',
    body: body(null, '12–19 hours', 'Liver (CYP2D6, glucuronidation)', 'Urine (38%), feces (44%)'),
    uses: 'High blood pressure; and, in Europe, heart failure in people over 70.',
    brands: 'Bystolic, Nebilet',
    warnings: bbWarnings,
    doseBasis:
      'Amounts are for one dose, taken once a day: usually 5 mg, in Europe up to 10 mg, and in the US up to 40 mg. Take it as it’s prescribed.',
    doseRows: [rail({ roa: 'Oral', light: [1.25, 2.5], common: [5, 10], strong: [10, 40], heavy: 60 })],
    durationRows: [time('Oral', '1–2 h', '1–3 h', '4–8 h', '12–16 h', '24 h')],
    formula: 'C22H25F2NO4',
    molarMass: 405.4,
    label: 'Nebivolol',
    setid: '126de78c-fb3d-4a53-9aaf-f2dfe1ac2a2f',
    zhwiki: '耐比洛',
  }),
  med({
    ...BB,
    id: 'labetalol',
    name: 'Labetalol',
    aliases: 'Trandate, Normodyne, labetalol hydrochloride',
    kind: 'Beta and alpha-1 blocker',
    halfLife: '6–8 h',
    summary:
      'Labetalol is a beta blocker that also widens blood vessels. It’s one of the medicines most often used for high blood pressure in pregnancy, and it’s given into a vein in hospital when blood pressure is dangerously high. It’s only available with a prescription.',
    pharm:
      'It blocks beta receptors, which slows the heart, and alpha-1 receptors in the blood vessels, which widens them, so blood pressure falls without the heart racing to make up. Because it blocks the airways’ beta-2 receptors too, it isn’t given to people with asthma.',
    body: body('25% (first-pass metabolism)', '6–8 hours', 'Liver (glucuronidation)', 'Urine (55–60%), feces'),
    uses: 'High blood pressure, above all in pregnancy and in pre-eclampsia; and a blood pressure emergency, as an injection.',
    brands: 'Trandate, Normodyne',
    warnings: [
      ...bbWarnings,
      {
        text: 'Rarely it inflames the liver, at any time while taking it. Yellow skin or eyes, dark urine, itching, or pain under the right ribs need a doctor straight away.',
        source: 'From the FDA label.',
      },
    ],
    doseBasis:
      'Amounts are for one dose, taken two or three times a day with food: it starts at 100 mg twice a day, the usual dose is 200 to 400 mg twice a day, and the most is 2,400 mg a day. Take it as it’s prescribed.',
    doseRows: [rail({ roa: 'Oral', light: [50, 100], common: [100, 400], strong: [400, 800], heavy: 1200, absorbed: [25, 25] })],
    durationRows: [time('Oral', '20–60 min', '1–3 h', '2–4 h', '4–8 h', '8–12 h')],
    effects: [...EFFECTS.bb, 'Dizziness on standing'],
    formula: 'C19H24N2O3',
    molarMass: 328.4,
    label: 'Labetalol Hydrochloride',
    setid: '143ae21e-c350-4c92-b318-7537f4e46596',
    zhwiki: '拉贝洛尔',
  }),
  med({
    ...BB,
    id: 'arotinolol',
    name: 'Arotinolol',
    aliases: 'Almarl, arotinolol hydrochloride, S-596',
    kind: 'Beta and alpha-1 blocker',
    halfLife: '10 h',
    summary:
      'Arotinolol is a beta blocker that also widens blood vessels, sold in Japan and China but not in the US or Europe. It slows the heart and lowers blood pressure, and in Japan it’s also licensed for essential tremor, a shaking of the hands that often runs in families. It’s taken twice a day. It’s only available with a prescription.',
    pharm:
      'It blocks beta-1 and beta-2 receptors, which slows the heart and makes it beat less forcefully, and alpha-1 receptors in the blood vessels, which widens them; its hold on alpha-1 is about an eighth of its hold on beta. Blocking beta receptors in muscle is thought to be how it calms a tremor, and blocking the airways’ beta-2 receptors is why it isn’t given to people with asthma. The body turns some of it into a metabolite that blocks beta receptors too, but not alpha-1.',
    body: body(null, '10 hours', 'Liver (esterases)', 'Urine (4–5% unchanged)', 'AC-623 (blocks beta receptors)'),
    uses:
      'In Japan: mild to moderate high blood pressure, angina, a fast heart rhythm, and essential tremor. It’s second choice for most of these, after a better-known beta blocker such as propranolol. In China it’s sold for blood pressure and tremor too.',
    brands: 'Almarl',
    side: 'Dizziness or light-headedness, above all on standing up and in the first weeks, tiredness, a slow heartbeat, low blood pressure, headaches, drowsiness, and loose stools, stomach ache or feeling sick are the commonest. Less often it causes wheezing, cold or painful hands and feet, sleeping badly, low mood or erection problems. People taking it for a tremor have a slow heartbeat, dizziness and low blood pressure more often than those taking it for blood pressure. A heartbeat so slow that you feel faint, or wheezing, needs a doctor that day.',
    // Its own label says these two as well.
    warnings: [
      { ...W.bbStop, source: 'From the PMDA label.' },
      {
        text: 'It blocks the airways’ beta-2 receptors as well as the heart’s, so it can tighten them and bring on an asthma attack. Its label says it isn’t taken by anyone with asthma or a tendency to wheeze, and wheezing or breathlessness on it needs a doctor that day.',
        source: 'From the PMDA label.',
      },
      {
        text: 'It isn’t taken with a very slow heartbeat, heart block or heart failure. With a tremor the heart slows more often than with blood pressure: a pulse that feels very slow, fainting, or new breathlessness or swollen ankles needs a doctor.',
        source: 'From the PMDA label.',
      },
      {
        text: 'Its alpha-1 block widens blood vessels, so blood pressure can drop when you stand up, above all in the first weeks and after a dose goes up. Get up slowly, sit or lie down if you feel light-headed, and take care driving until you know how it affects you. Older people start at 5 mg.',
        source: 'From the PMDA label.',
      },
      { ...W.bbSugar, source: 'From the PMDA label.' },
      W.bbStimulants,
      {
        text: 'Its label says it isn’t taken in pregnancy, or by anyone who may be pregnant, and advises against breastfeeding on it.',
        source: 'From the PMDA label.',
      },
    ],
    doseBasis:
      'Amounts are for one dose, taken twice a day: usually 10 mg, so 20 mg a day, and up to 15 mg, 30 mg a day, if that isn’t enough. For a tremor it starts at 10 mg a day and usually rises to 10 mg twice a day. Older people start at 5 mg. Take it as it’s prescribed.',
    doseRows: [rail({ roa: 'Oral', light: [5, 5], common: [10, 10], strong: [15, 15], heavy: 20, source: 'PMDA label' })],
    durationRows: [time('Oral', '30–60 min', '1–2 h', '2–4 h', '6–8 h', '12 h')],
    effects: [...EFFECTS.bb, 'Dizziness on standing'],
    formula: 'C15H21N3O2S3',
    molarMass: 371.5,
    labelSource: { name: 'PMDA label', title: 'PMDA: アロチノロール塩酸塩錠「DSP」', url: PMDA_AROTINOLOL },
    links: [{ title: 'PubChem', description: 'Structure', url: 'https://pubchem.ncbi.nlm.nih.gov/compound/2239' }],
  }),

  /* ── calcium channel blockers ─────────────────────────────────────────── */

  med({
    family: 'Calcium channel blockers',
    use: 'Antihypertensive',
    kind: 'Dihydropyridine calcium channel blocker',
    pharm: PHARM.dhp,
    side: SIDE.dhp,
    advisory: W.ccbOverdose,
    effects: EFFECTS.dhp,
    combos: COMBOS.dhp,
    id: 'amlodipine',
    name: 'Amlodipine',
    aliases: 'Norvasc, Istin, Amlocard, Katerzia, amlodipine besylate, amlodipine besilate, amlodipine maleate, Exforge, Twynsta, Caduet',
    halfLife: '30–50 h',
    summary:
      'Amlodipine is a calcium channel blocker and one of the medicines most prescribed for high blood pressure anywhere. It widens the arteries, so blood pressure falls, and it lasts so long that one dose a day keeps it down around the clock. It’s also used to prevent angina. It’s only available with a prescription.',
    body: body('64–90%', '30–50 hours', 'Liver (CYP3A4), extensive', 'Urine (70%, mostly metabolites)'),
    uses:
      'High blood pressure, often as the first medicine, on its own or with a sartan, an ACE inhibitor or a diuretic; angina, including the kind brought on by spasm of the heart’s arteries; and coronary artery disease. Its full effect on blood pressure takes one to two weeks.',
    brands: 'Norvasc, Istin',
    warnings: [W.grapefruit],
    doseBasis:
      'Amounts are for one dose, taken once a day at any time, with or without food: usually 5 mg, up to 10 mg, and 2.5 mg to start for older or frail people or with liver problems. It’s sold as different salts (besylate, maleate), with the dose written as amlodipine itself. Take it as it’s prescribed.',
    doseRows: [rail({ roa: 'Oral', light: [2.5, 2.5], common: [5, 10], strong: [10, 10], heavy: 15, absorbed: [64, 90] })],
    durationRows: [time('Oral', '2–4 h', '4–8 h', '6–12 h', '12–24 h', '24–48 h')],
    formula: 'C20H25ClN2O5',
    molarMass: 408.9,
    nhs: 'amlodipine',
    label: 'Amlodipine besylate',
    setid: '090f3e51-8129-4b5d-97f9-ab410e14df2d',
    zhwiki: '氨氯地平',
  }),
  med({
    family: 'Calcium channel blockers',
    use: 'Antihypertensive',
    kind: 'Dihydropyridine calcium channel blocker',
    pharm: PHARM.dhp,
    side: SIDE.dhp,
    advisory: W.ccbOverdose,
    effects: EFFECTS.dhp,
    combos: COMBOS.dhp,
    id: 'nifedipine',
    name: 'Nifedipine',
    aliases: 'Adalat, Adalat CC, Adalat LA, Adalat OROS, Adalat Retard, Procardia, Procardia XL, Coracten, nifedipine GITS, nifedipine ER, nifedipine SR, nifedipine XL',
    form: 'capsule',
    halfLife: '2 h, 7 h as extended release',
    summary:
      'Nifedipine is a calcium channel blocker that widens the arteries, used for high blood pressure and angina. For these it’s taken as extended release, once or twice a day. Capsules and tablets that release it all at once can drop blood pressure fast enough to cause harm, and aren’t advised for high blood pressure. It’s only available with a prescription.',
    body: body('45–56% (first-pass metabolism)', '2 hours', 'Liver, gut wall (CYP3A4)', 'Urine (60–80%, metabolites)'),
    uses:
      'High blood pressure and angina, as extended release; Raynaud’s phenomenon, where cold turns the fingers white and numb; and, in hospital, high blood pressure in pregnancy and slowing early labour. The quick-release form is kept for angina.',
    brands: 'Adalat, Procardia, Coracten',
    warnings: [
      {
        text: 'Quick-release capsules or tablets, swallowed or bitten and held under the tongue, can drop blood pressure so fast that the brain or heart goes short of blood, which has caused strokes and heart attacks. They aren’t used to bring high blood pressure down quickly, at home or in hospital.',
        source: 'From the FDA label.',
      },
      W.grapefruit,
    ],
    doseBasis:
      'Amounts are for one dose. Extended release is taken once a day (twice for some brands) and swallowed whole, usually 30 to 60 mg, up to 90 or 120 mg a day; quick-release capsules or tablets 10 to 20 mg three times a day. Brands release it differently, so one isn’t swapped for another without asking a pharmacist.',
    doseRows: [
      rail({ roa: 'Oral (extended release)', light: [20, 30], common: [30, 60], strong: [60, 90], heavy: 150 }),
      rail({ roa: 'Oral', light: [5, 10], common: [10, 20], strong: [20, 30], heavy: 40, absorbed: [45, 56] }),
    ],
    durationRows: [
      time('Oral (extended release)', '1–2 h', '2–4 h', '6–12 h', '8–12 h', '24 h'),
      time('Oral', '15–30 min', '30–60 min', '1–2 h', '2–4 h', '4–8 h'),
    ],
    formula: 'C17H18N2O6',
    molarMass: 346.3,
    nhs: 'nifedipine',
    label: 'Nifedipine',
    setid: '0b4e9bbc-4c16-4611-9ea2-903852804227',
    zhwiki: '硝苯地平',
  }),
  med({
    family: 'Calcium channel blockers',
    use: 'Antihypertensive',
    kind: 'Dihydropyridine calcium channel blocker',
    pharm: PHARM.dhp,
    side: SIDE.dhp,
    advisory: W.ccbOverdose,
    effects: EFFECTS.dhp,
    combos: COMBOS.dhp,
    id: 'felodipine',
    name: 'Felodipine',
    aliases: 'Plendil, Felodur, Cardioplen XL, Neofel XL, felodipine ER',
    halfLife: '11–16 h',
    summary:
      'Felodipine is a calcium channel blocker that widens the arteries, taken once a day as extended release for high blood pressure and angina. Grapefruit raises the amount of it in the blood more than it does for almost any other medicine. It’s only available with a prescription.',
    body: body('15–20% (extensive first-pass metabolism)', '11–16 hours', 'Liver, gut wall (CYP3A4)', 'Urine (70%, metabolites), feces (10%)'),
    uses: 'High blood pressure, on its own or with other medicines; and preventing angina.',
    brands: 'Plendil',
    warnings: [
      {
        text: 'Grapefruit juice can more than double how much felodipine gets into the blood, and one glass still has an effect a day later, so blood pressure can fall too far. Don’t eat grapefruit or drink its juice while taking it.',
        source: 'From the NHS and the FDA label.',
      },
    ],
    doseBasis:
      'Amounts are for one dose, taken once a day in the morning and swallowed whole: it starts at 5 mg, or 2.5 mg for older people, the usual dose is 5 to 10 mg, and the most is 10 mg in the US and 20 mg in the UK.',
    doseRows: [rail({ roa: 'Oral', light: [2.5, 2.5], common: [5, 10], strong: [10, 20], heavy: 30, absorbed: [15, 20] })],
    durationRows: [time('Oral', '1–2 h', '2–4 h', '4–8 h', '12–16 h', '24 h')],
    formula: 'C18H19Cl2NO4',
    molarMass: 384.2,
    nhs: 'felodipine',
    label: 'Felodipine',
    setid: '129c48eb-29f2-462b-ad8a-b3bf1b193115',
  }),
  med({
    family: 'Calcium channel blockers',
    use: 'Antihypertensive, antiarrhythmic',
    kind: 'Non-dihydropyridine calcium channel blocker',
    pharm: PHARM.rate,
    side: SIDE.rate,
    advisory: W.ccbOverdose,
    effects: EFFECTS.rate,
    id: 'diltiazem',
    name: 'Diltiazem',
    aliases: 'Cardizem, Cardizem CD, Cardizem LA, Tiazac, Herbesser, Adizem, Tildiem, Dilzem, Slozem, diltiazem hydrochloride',
    form: 'capsule',
    halfLife: '3–4.5 h',
    summary:
      'Diltiazem is a calcium channel blocker that both widens the arteries and slows the heart. It’s used for angina and high blood pressure, and to slow a fast heart rhythm such as atrial fibrillation, mostly as extended release taken once or twice a day. It’s only available with a prescription.',
    body: body('40% (first-pass metabolism)', '3–4.5 hours', 'Liver (CYP3A4)', 'Urine, bile (mostly metabolites)'),
    uses:
      'Angina, including the kind brought on by spasm of the heart’s arteries; high blood pressure; slowing the heart in atrial fibrillation or flutter, by mouth or, in hospital, into a vein; and, as a cream, anal fissures.',
    brands: 'Cardizem, Tiazac, Herbesser, Adizem, Tildiem',
    warnings: [W.rateLimiting, W.cyp3a4, W.weakHeart],
    doseBasis:
      'Amounts are for one dose. Extended release is taken once or twice a day, usually 180 to 360 mg a day in all, up to 480 mg; quick-release tablets 30 to 90 mg three or four times a day. Brands release it differently, so one isn’t swapped for another without asking a pharmacist.',
    doseRows: [
      rail({ roa: 'Oral (extended release)', light: [120, 120], common: [180, 360], strong: [360, 480], heavy: 720 }),
      rail({ roa: 'Oral', light: [30, 30], common: [60, 90], strong: [90, 120], heavy: 180, absorbed: [40, 40] }),
    ],
    durationRows: [
      time('Oral (extended release)', '2–3 h', '4–8 h', '6–12 h', '6–10 h', '24 h'),
      time('Oral', '30–60 min', '1–2 h', '2–3 h', '2–4 h', '6–8 h'),
    ],
    combos: [...COMBOS.rate, ai('Digoxin', 'Caution', MIX.digoxinUp)],
    formula: 'C22H26N2O4S',
    molarMass: 414.5,
    nhs: 'diltiazem',
    label: 'Diltiazem Hydrochloride',
    setid: '090aa3a9-910e-4f96-b748-783109aa96e6',
    zhwiki: '地尔硫䓬',
  }),
  med({
    family: 'Calcium channel blockers',
    use: 'Antihypertensive, antiarrhythmic',
    kind: 'Non-dihydropyridine calcium channel blocker',
    pharm: PHARM.rate,
    side: SIDE.rate,
    advisory: W.ccbOverdose,
    effects: EFFECTS.rate,
    id: 'verapamil',
    name: 'Verapamil',
    aliases: 'Calan, Calan SR, Isoptin, Isoptin SR, Verelan, Securon, Univer, Half Securon, verapamil hydrochloride',
    halfLife: '3–7 h',
    summary:
      'Verapamil is the calcium channel blocker that acts most on the heart: it slows it and the passing of each beat through it, and it widens the arteries. It’s used to slow a fast heart rhythm, for angina and high blood pressure, and to prevent cluster headaches. It’s only available with a prescription.',
    body: body('20–35% (extensive first-pass metabolism)', '3–7 hours', 'Liver (CYP3A4)', 'Urine (70%, metabolites), feces (16%)'),
    uses:
      'Slowing a fast heart rhythm such as atrial fibrillation, and stopping some others; angina; high blood pressure; and, at higher doses, preventing cluster headaches.',
    brands: 'Calan, Isoptin, Verelan, Securon',
    warnings: [
      W.rateLimiting,
      W.cyp3a4,
      W.weakHeart,
      { text: 'Grapefruit juice raises the level of verapamil in the blood. Avoid it while taking it.', source: 'From the FDA label.' },
    ],
    doseBasis:
      'Amounts are for one dose. Quick-release tablets are taken three times a day, usually 80 to 120 mg each, up to 480 mg a day; extended release once or twice a day, 120 to 480 mg a day in all. For cluster headaches the dose goes higher, with heart tracings (ECGs) to check. Brands release it differently, so one isn’t swapped for another.',
    doseRows: [
      rail({ roa: 'Oral', light: [40, 40], common: [80, 120], strong: [120, 160], heavy: 240, absorbed: [20, 35] }),
      rail({ roa: 'Oral (extended release)', light: [120, 120], common: [180, 240], strong: [240, 480], heavy: 720 }),
    ],
    durationRows: [
      time('Oral', '30–60 min', '1–2 h', '2–4 h', '3–4 h', '6–10 h'),
      time('Oral (extended release)', '1–2 h', '4–8 h', '8–12 h', '6–10 h', '24 h'),
    ],
    combos: [...COMBOS.rate, ai('Digoxin', 'Unsafe', MIX.digoxinUp)],
    formula: 'C27H38N2O4',
    molarMass: 454.6,
    nhs: 'verapamil',
    label: 'Verapamil Hydrochloride',
    setid: '18f6d349-8c5c-4443-ac65-16bf6619ecdc',
    zhwiki: '维拉帕米',
  }),

  /* ── ACE inhibitors ─────────────────────────────────────────────────────── */

  med({
    ...ACEI,
    id: 'captopril',
    name: 'Captopril',
    aliases: 'Capoten, Capozide, Acepril',
    halfLife: '2 h',
    summary:
      'Captopril was the first ACE inhibitor, and it acts for the shortest time: it starts within an hour and is taken two or three times a day, an hour before meals. It lowers blood pressure and eases the load on a failing heart. It’s only available with a prescription.',
    body: body('60–75% (less with food)', '2 hours', 'Partly (oxidation)', 'Urine (95%, 40–50% unchanged)'),
    uses: 'High blood pressure; heart failure; protecting the heart after a heart attack; and kidney disease from type 1 diabetes.',
    brands: 'Capoten',
    doseBasis:
      'Amounts are for one dose, taken two or three times a day, an hour before meals: it starts at 6.25 to 25 mg, the usual dose is 25 to 50 mg, and the most is 150 mg a day in the UK and 450 mg a day in the US.',
    doseRows: [rail({ roa: 'Oral', light: [6.25, 12.5], common: [25, 50], strong: [50, 150], heavy: 200, absorbed: [60, 75] })],
    durationRows: [time('Oral', '15–30 min', '30–60 min', '1–2 h', '3–8 h', '6–12 h')],
    formula: 'C9H15NO3S',
    molarMass: 217.29,
    label: 'Captopril',
    setid: '1a91ac7f-b75d-d111-e063-6394a90a2a93',
    zhwiki: '卡托普利',
  }),
  med({
    ...ACEI,
    id: 'enalapril',
    name: 'Enalapril',
    aliases: 'Vasotec, Renitec, Innovace, Epaned, Vaseretic, enalapril maleate',
    halfLife: '11 h (enalaprilat)',
    summary:
      'Enalapril is an ACE inhibitor taken once or twice a day for high blood pressure and heart failure. The liver turns it into its active form, enalaprilat. It’s only available with a prescription.',
    body: body('60%', '11 hours (enalaprilat)', 'Liver (hydrolysis)', 'Urine (61%), feces (33%)', 'Enalaprilat (active)'),
    uses: 'High blood pressure; heart failure; and a weakened heart without symptoms yet, to keep heart failure from starting.',
    brands: 'Vasotec, Renitec, Innovace',
    doseBasis:
      'Amounts are for one dose, taken once or twice a day: it starts at 2.5 to 5 mg, the usual dose is 10 to 20 mg, and the most is 40 mg a day.',
    doseRows: [rail({ roa: 'Oral', light: [2.5, 5], common: [10, 20], strong: [20, 40], heavy: 60, absorbed: [60, 60] })],
    durationRows: [time('Oral', '45–60 min', '3–5 h', '4–8 h', '8–12 h', '12–24 h')],
    formula: 'C20H28N2O5',
    molarMass: 376.4,
    nhs: 'enalapril',
    label: 'Enalapril Maleate',
    setid: '0c829189-fba2-48f8-a23f-d5471a0345f6',
    zhwiki: '依那普利',
  }),
  med({
    ...ACEI,
    id: 'lisinopril',
    name: 'Lisinopril',
    aliases: 'Zestril, Prinivil, Qbrelis, Carace, Zestoretic',
    halfLife: '12 h',
    summary:
      'Lisinopril is an ACE inhibitor and one of the medicines most prescribed for high blood pressure in the US. It works as it is, without being broken down, and one dose lasts a day. It’s only available with a prescription.',
    body: body('25% (6–60%)', '12 hours', 'Not metabolized', 'Urine (unchanged)'),
    uses: 'High blood pressure; heart failure; after a heart attack; and protecting the kidneys in diabetes.',
    brands: 'Zestril, Prinivil, Carace',
    doseBasis:
      'Amounts are for one dose, taken once a day: it starts at 2.5 to 10 mg, the usual dose is 10 to 40 mg, and the most is 80 mg. The dose is lower when the kidneys work less well.',
    doseRows: [rail({ roa: 'Oral', light: [2.5, 5], common: [10, 20], strong: [20, 40], heavy: 80, absorbed: [25, 25] })],
    durationRows: [time('Oral', '1–2 h', '4–6 h', '4–8 h', '10–14 h', '24 h')],
    formula: 'C21H31N3O5',
    molarMass: 405.5,
    nhs: 'lisinopril',
    label: 'Lisinopril',
    setid: '021831ab-dfeb-40fc-aede-4aa1fbb8d918',
    zhwiki: '賴諾普利',
  }),
  med({
    ...ACEI,
    id: 'ramipril',
    name: 'Ramipril',
    aliases: 'Altace, Tritace, Triatec, Ramace',
    form: 'capsule',
    halfLife: '13–17 h (ramiprilat)',
    summary:
      'Ramipril is an ACE inhibitor and among the medicines most prescribed in the UK. It lowers blood pressure and, in people at high risk, makes heart attacks and strokes less likely. The liver turns it into its active form, ramiprilat. It’s only available with a prescription.',
    body: body('28% (44% as ramiprilat)', '13–17 hours (ramiprilat)', 'Liver (hydrolysis)', 'Urine (60%), feces (40%)', 'Ramiprilat (active)'),
    uses:
      'High blood pressure; lowering the risk of heart attack, stroke and death in people with heart disease, a past stroke, or diabetes with another risk; heart failure after a heart attack; and kidney disease.',
    brands: 'Altace, Tritace',
    doseBasis:
      'Amounts are for one dose, taken once a day (sometimes split in two): it starts at 1.25 to 2.5 mg, the usual dose is 5 to 10 mg, and the most is 10 mg in the UK and 20 mg in the US. It comes as capsules and tablets.',
    doseRows: [rail({ roa: 'Oral', light: [1.25, 2.5], common: [5, 10], strong: [10, 20], heavy: 30, absorbed: [28, 28] })],
    durationRows: [time('Oral', '1–2 h', '2–4 h', '4–8 h', '12–16 h', '24 h')],
    formula: 'C23H32N2O5',
    molarMass: 416.5,
    nhs: 'ramipril',
    label: 'Ramipril',
    setid: '1e1dfacf-b831-4743-a874-9a5e5ef8a120',
    zhwiki: '雷米普利',
  }),
  med({
    ...ACEI,
    id: 'perindopril',
    name: 'Perindopril',
    aliases: 'Coversyl, Aceon, Coversum, Coversyl Plus, Prestarium, perindopril erbumine, perindopril tert-butylamine, perindopril arginine',
    halfLife: '3–10 h (perindoprilat)',
    summary:
      'Perindopril is an ACE inhibitor taken once a day for high blood pressure, heart failure and stable heart disease. It’s sold as two salts that hold different amounts: 4 mg of perindopril erbumine (tert-butylamine) is the same as 5 mg of perindopril arginine. It’s only available with a prescription.',
    body: body('75% (25% as perindoprilat)', '3–10 hours (perindoprilat)', 'Liver (hydrolysis)', 'Urine', 'Perindoprilat (active)'),
    uses: 'High blood pressure; stable coronary artery disease, to lower the risk of a heart attack; and heart failure.',
    brands: 'Coversyl, Aceon',
    doseBasis:
      'Amounts are for one dose of perindopril erbumine, taken once a day before breakfast: it starts at 2 to 4 mg, the usual dose is 4 to 8 mg, and the most is 8 mg in the UK and 16 mg in the US. For perindopril arginine, 5 mg is the same as 4 mg here.',
    doseRows: [rail({ roa: 'Oral', light: [2, 2], common: [4, 8], strong: [8, 16], heavy: 24, absorbed: [75, 75] })],
    durationRows: [time('Oral', '1–2 h', '3–6 h', '4–8 h', '10–14 h', '24 h')],
    formula: 'C19H32N2O5',
    molarMass: 368.5,
    nhs: 'perindopril',
    label: 'Perindopril Erbumine',
    setid: '87768fbf-7c63-47da-8925-0316f343d6ef',
    zhwiki: '培哚普利',
  }),
  med({
    ...ACEI,
    id: 'benazepril',
    name: 'Benazepril',
    aliases: 'Lotensin, Cibacen, Lotrel, benazepril hydrochloride',
    halfLife: '10–11 h (benazeprilat)',
    summary:
      'Benazepril is an ACE inhibitor taken once a day for high blood pressure, and widely used in mainland China. The liver turns it into its active form, benazeprilat. It’s only available with a prescription.',
    body: body('37%', '10–11 hours (benazeprilat)', 'Liver (hydrolysis, glucuronidation)', 'Urine, bile', 'Benazeprilat (active)'),
    uses: 'High blood pressure; and, in some countries, heart failure and slowing kidney disease.',
    brands: 'Lotensin, Cibacen',
    doseBasis:
      'Amounts are for one dose, taken once a day (or split in two): it starts at 10 mg, or 5 mg with a diuretic or weak kidneys, and goes up to 40 mg a day.',
    doseRows: [rail({ roa: 'Oral', light: [5, 5], common: [10, 20], strong: [20, 40], heavy: 80, absorbed: [37, 37] })],
    durationRows: [time('Oral', '45–60 min', '1–3 h', '4–8 h', '12–16 h', '24 h')],
    formula: 'C24H28N2O5',
    molarMass: 424.5,
    label: 'Benazepril Hydrochloride',
    setid: '032ea0f7-3304-4778-b3a6-6125ea7537ab',
  }),

  /* ── angiotensin II receptor blockers (sartans) ────────────────────────── */

  med({
    ...ARB,
    id: 'losartan',
    name: 'Losartan',
    aliases: 'Cozaar, Hyzaar, losartan potassium',
    halfLife: '2 h (6–9 h for EXP3174)',
    summary:
      'Losartan was the first sartan (angiotensin II receptor blocker). It’s taken once a day for high blood pressure and to protect the kidneys in type 2 diabetes, and it’s often what people move to when an ACE inhibitor gives them a cough. Most of its effect comes from what the liver turns it into. It’s only available with a prescription.',
    body: body('33%', '2 hours (6–9 hours for EXP3174)', 'Liver (CYP2C9, CYP3A4)', 'Feces (58%), urine (35%)', 'EXP3174 (active)'),
    uses:
      'High blood pressure; lowering the risk of stroke in people with high blood pressure and a thickened heart; kidney disease in type 2 diabetes; and heart failure when an ACE inhibitor can’t be taken.',
    brands: 'Cozaar, Hyzaar',
    warnings: [...arbWarnings, { text: 'Grapefruit juice can stop losartan working properly. Avoid it while taking it.', source: 'From the NHS.' }],
    doseBasis:
      'Amounts are for one dose, taken once a day: usually 50 mg, 25 mg to start with liver problems, up to 100 mg, and 150 mg in heart failure.',
    doseRows: [rail({ roa: 'Oral', light: [25, 25], common: [50, 100], strong: [100, 150], heavy: 200, absorbed: [33, 33] })],
    durationRows: [time('Oral', '1–2 h', '3–5 h', '4–8 h', '10–14 h', '24 h')],
    formula: 'C22H23ClN6O',
    molarMass: 422.9,
    nhs: 'losartan',
    label: 'Losartan Potassium',
    setid: '021cd76a-b093-4704-8410-5e7d01e20a54',
    zhwiki: '氯沙坦',
  }),
  med({
    ...ARB,
    id: 'valsartan',
    name: 'Valsartan',
    aliases: 'Diovan, Co-Diovan, Exforge',
    halfLife: '6 h',
    summary:
      'Valsartan is a sartan (angiotensin II receptor blocker) taken once or twice a day for high blood pressure and heart failure. Combined with sacubitril it’s the heart failure medicine Entresto. It’s only available with a prescription.',
    body: body('25% (10–35%)', '6 hours', 'Minimal', 'Feces (83%), urine (13%)'),
    uses: 'High blood pressure; heart failure; and after a heart attack that has weakened the heart.',
    brands: 'Diovan',
    warnings: arbWarnings,
    doseBasis:
      'Amounts are for one dose: for blood pressure 80 to 160 mg once a day, up to 320 mg; in heart failure 40 mg twice a day at first, up to 160 mg twice a day.',
    doseRows: [rail({ roa: 'Oral', light: [40, 40], common: [80, 160], strong: [160, 320], heavy: 480, absorbed: [25, 25] })],
    durationRows: [time('Oral', '1–2 h', '2–4 h', '4–8 h', '12–16 h', '24 h')],
    formula: 'C24H29N5O3',
    molarMass: 435.5,
    nhs: 'valsartan',
    label: 'Valsartan',
    setid: '04b3301f-e054-ed5d-e063-6294a90a819c',
    zhwiki: '缬沙坦',
  }),
  med({
    ...ARB,
    id: 'irbesartan',
    name: 'Irbesartan',
    aliases: 'Avapro, Aprovel, Avalide, Karvea, CoAprovel',
    halfLife: '11–15 h',
    summary:
      'Irbesartan is a sartan (angiotensin II receptor blocker) taken once a day for high blood pressure and for kidney disease in type 2 diabetes. It’s on mainland China’s list of essential medicines. It’s only available with a prescription.',
    body: body('60–80%', '11–15 hours', 'Liver (CYP2C9, glucuronidation)', 'Feces (80%), urine (20%)'),
    uses: 'High blood pressure; and kidney disease in type 2 diabetes with high blood pressure.',
    brands: 'Avapro, Aprovel',
    warnings: arbWarnings,
    doseBasis: 'Amounts are for one dose, taken once a day: it starts at 150 mg, or 75 mg for some people on dialysis or over 75, and goes up to 300 mg.',
    doseRows: [rail({ roa: 'Oral', light: [75, 75], common: [150, 150], strong: [300, 300], heavy: 450, absorbed: [60, 80] })],
    durationRows: [time('Oral', '1–2 h', '2–4 h', '4–8 h', '12–16 h', '24 h')],
    formula: 'C25H28N6O',
    molarMass: 428.5,
    nhs: 'irbesartan',
    label: 'Irbesartan',
    setid: '08c85ada-de6f-4cff-bc81-2332a22bef45',
  }),
  med({
    ...ARB,
    id: 'telmisartan',
    name: 'Telmisartan',
    aliases: 'Micardis, Micardis HCT, Twynsta, Pritor',
    halfLife: '24 h',
    summary:
      'Telmisartan is the sartan (angiotensin II receptor blocker) with the longest half-life, about a day. It’s taken once a day for high blood pressure and to lower the risk of heart attack and stroke. It’s only available with a prescription.',
    body: body('42–58%', '24 hours', 'Liver (glucuronidation), minimal', 'Feces (97%)'),
    uses:
      'High blood pressure; and lowering the risk of heart attack, stroke and death from heart disease in people over 55 at high risk who can’t take an ACE inhibitor.',
    brands: 'Micardis, Pritor',
    warnings: arbWarnings,
    doseBasis:
      'Amounts are for one dose, taken once a day: it starts at 20 to 40 mg and goes up to 80 mg. People with liver or bile duct problems take no more than 40 mg.',
    doseRows: [rail({ roa: 'Oral', light: [20, 20], common: [40, 80], strong: [80, 80], heavy: 120, absorbed: [42, 58] })],
    durationRows: [time('Oral', '1–3 h', '2–4 h', '6–12 h', '12–16 h', '24 h')],
    formula: 'C33H30N4O2',
    molarMass: 514.6,
    label: 'Telmisartan',
    setid: '09d31eee-cd22-4918-a889-3eb4d2969525',
    zhwiki: '替米沙坦',
  }),
  med({
    ...ARB,
    id: 'candesartan',
    name: 'Candesartan',
    aliases: 'Atacand, Blopress, Amias, Atacand Plus, candesartan cilexetil',
    halfLife: '9 h',
    summary:
      'Candesartan is a sartan (angiotensin II receptor blocker) taken once a day for high blood pressure and heart failure. It’s taken as candesartan cilexetil, which the gut wall turns into candesartan as it’s absorbed. It’s only available with a prescription.',
    body: body('15%', '9 hours', 'Gut wall (hydrolysis), liver (CYP2C9)', 'Feces (67%), urine (33%)'),
    uses: 'High blood pressure; and heart failure with a weakened heart.',
    brands: 'Atacand, Blopress, Amias',
    warnings: arbWarnings,
    doseBasis:
      'Amounts are for one dose, taken once a day: usually 8 to 16 mg, up to 32 mg; in heart failure it starts at 4 mg and doubles every two weeks, if tolerated, up to 32 mg.',
    doseRows: [rail({ roa: 'Oral', light: [2, 4], common: [8, 16], strong: [16, 32], heavy: 48, absorbed: [15, 15] })],
    durationRows: [time('Oral', '1–2 h', '3–6 h', '4–8 h', '10–14 h', '24 h')],
    formula: 'C24H20N6O3',
    molarMass: 440.5,
    nhs: 'candesartan',
    label: 'Candesartan cilexetil',
    setid: '4621249c-1f44-4d95-8513-a1a2b1859e41',
    zhwiki: '坎地沙坦',
  }),
  med({
    ...ARB,
    id: 'olmesartan',
    name: 'Olmesartan',
    aliases: 'Benicar, Olmetec, Azor, Sevikar, Tribenzor, olmesartan medoxomil',
    halfLife: '13 h',
    summary:
      'Olmesartan is a sartan (angiotensin II receptor blocker) taken once a day for high blood pressure. It’s taken as olmesartan medoxomil, which is turned into olmesartan as it’s absorbed. It’s only available with a prescription.',
    body: body('26%', '13 hours', 'Gut wall (hydrolysis)', 'Feces (50–65%), urine (35–50%)'),
    uses: 'High blood pressure, on its own or with other medicines.',
    brands: 'Benicar, Olmetec',
    warnings: [
      ...arbWarnings,
      {
        text: 'Rarely, months or years after starting, it causes severe, lasting diarrhoea with weight loss (sprue-like enteropathy), which goes away once it’s stopped. Diarrhoea like this while taking olmesartan needs a doctor.',
        source: 'From the FDA label.',
      },
    ],
    doseBasis: 'Amounts are for one dose, taken once a day: it starts at 10 to 20 mg and goes up to 40 mg.',
    doseRows: [rail({ roa: 'Oral', light: [10, 10], common: [20, 40], strong: [40, 40], heavy: 60, absorbed: [26, 26] })],
    durationRows: [time('Oral', '1–2 h', '2–4 h', '6–10 h', '10–14 h', '24 h')],
    formula: 'C24H26N6O3',
    molarMass: 446.5,
    label: 'Olmesartan Medoxomil',
    setid: '04f0107b-4194-4412-9ebb-3219da5a9ac9',
    zhwiki: '奥美沙坦',
  }),

  /* ── diuretics ──────────────────────────────────────────────────────────── */

  med({
    ...THIAZIDE,
    id: 'hydrochlorothiazide',
    name: 'Hydrochlorothiazide',
    aliases: 'HCTZ, Microzide, HydroDiuril, Esidrex, Aquazide',
    kind: 'Thiazide diuretic',
    halfLife: '6–15 h',
    summary:
      'Hydrochlorothiazide is a diuretic, or water pill, and one of the medicines most prescribed for high blood pressure. It makes the kidneys pass more salt and water, and it’s often combined in one tablet with a sartan, an ACE inhibitor or a beta blocker. It’s only available with a prescription.',
    body: body('60–80%', '6–15 hours', 'Not metabolized', 'Urine (95%, unchanged)'),
    uses: 'High blood pressure, on its own or in combination tablets; and swelling from fluid the body keeps in heart failure, liver or kidney disease, or on steroids.',
    brands: 'Microzide, HydroDiuril, Esidrex',
    warnings: [
      ...thiazideWarnings,
      {
        text: 'Taken for years, hydrochlorothiazide makes non-melanoma skin cancer more likely, more so the higher the total dose. Protect the skin from the sun and sunbeds, and show a doctor any new or changing mark on it.',
        source: 'From the MHRA.',
        url: 'https://www.gov.uk/drug-safety-update/hydrochlorothiazide-risk-of-non-melanoma-skin-cancer-particularly-in-long-term-use',
      },
    ],
    doseBasis: 'Amounts are for one dose, taken once a day in the morning: for blood pressure 12.5 to 25 mg, up to 50 mg; for swelling 25 to 100 mg.',
    doseRows: [rail({ roa: 'Oral', light: [6.25, 12.5], common: [12.5, 25], strong: [25, 50], heavy: 100, absorbed: [60, 80] })],
    durationRows: [time('Oral', '1–2 h', '2–3 h', '2–4 h', '4–6 h', '6–12 h')],
    formula: 'C7H8ClN3O4S2',
    molarMass: 297.7,
    label: 'Hydrochlorothiazide',
    setid: '01ad3531-5ed9-434c-b7d5-02d72aa82e46',
    zhwiki: '氢氯噻嗪',
  }),
  med({
    ...THIAZIDE,
    id: 'chlortalidone',
    name: 'Chlortalidone',
    aliases: 'chlorthalidone, Hygroton, Thalitone, Tenoretic, Edarbyclor',
    kind: 'Thiazide-like diuretic',
    halfLife: '40–60 h',
    summary:
      'Chlortalidone is a thiazide-like diuretic, or water pill, with a half-life of about two days, so one dose a day lowers blood pressure around the clock. It was the diuretic in several of the large trials that showed treating high blood pressure saves lives. It’s only available with a prescription.',
    body: body(null, '40–60 hours', 'Not significantly metabolized', 'Urine (unchanged)'),
    uses: 'High blood pressure; and swelling from fluid the body keeps in heart failure, liver or kidney disease.',
    brands: 'Hygroton, Thalitone',
    warnings: thiazideWarnings,
    doseBasis: 'Amounts are for one dose, taken once a day in the morning with food: for blood pressure 12.5 to 25 mg, up to 50 mg; for swelling 50 to 100 mg.',
    doseRows: [rail({ roa: 'Oral', light: [6.25, 12.5], common: [12.5, 25], strong: [25, 50], heavy: 100 })],
    durationRows: [time('Oral', '2–3 h', '2–4 h', '4–12 h', '24–48 h', '24–72 h')],
    formula: 'C14H11ClN2O4S',
    molarMass: 338.8,
    label: 'Chlorthalidone',
    setid: '01065eda-7515-46bc-b858-a062c3aa35bd',
    zhwiki: '氯噻酮',
  }),
  med({
    ...THIAZIDE,
    id: 'indapamide',
    name: 'Indapamide',
    aliases: 'Natrilix, Natrilix SR, Lozol, Tensaid XL, Coversyl Plus, indapamide SR',
    kind: 'Thiazide-like diuretic',
    halfLife: '14–18 h',
    summary:
      'Indapamide is a thiazide-like diuretic, or water pill, taken once a day in the morning for high blood pressure, at a dose that lowers blood pressure without much extra urine. It’s only available with a prescription.',
    body: body(null, '14–18 hours', 'Liver (CYP3A4), extensive', 'Urine (70%, 7% unchanged), feces (23%)'),
    uses: 'High blood pressure, on its own or with an ACE inhibitor such as perindopril; and, at higher doses, swelling from heart failure.',
    brands: 'Natrilix, Lozol',
    warnings: thiazideWarnings,
    doseBasis:
      'Amounts are for one dose, taken once a day in the morning: 2.5 mg as plain tablets (1.25 mg to start in the US, up to 5 mg), or one 1.5 mg extended-release tablet.',
    doseRows: [rail({ roa: 'Oral', light: [1.25, 1.25], common: [1.5, 2.5], strong: [2.5, 5], heavy: 7.5 })],
    durationRows: [time('Oral', '1–2 h', '1–2 h', '4–8 h', '12–20 h', '24–36 h')],
    formula: 'C16H16ClN3O3S',
    molarMass: 365.8,
    nhs: 'indapamide',
    label: 'Indapamide',
    setid: '59cd3331-7afe-432a-8b50-39533fd5f392',
    zhwiki: '吲達帕胺',
  }),
  med({
    id: 'spironolactone',
    name: 'Spironolactone',
    aliases: 'Aldactone, CaroSpir, Aldactazide, spiro',
    family: 'Potassium-sparing diuretics',
    use: 'Diuretic, antiandrogen',
    kind: 'Mineralocorticoid receptor antagonist; antiandrogen',
    halfLife: '1.4 h (13–17 h for its active metabolites)',
    summary:
      'Spironolactone is a diuretic, or water pill, that keeps potassium in the body. It’s used for heart failure, for high blood pressure that other medicines haven’t brought down, and for fluid from liver disease. It also blocks testosterone’s effects, so it’s prescribed for acne and excess hair, and as the antiandrogen in many trans women’s hormone therapy. It’s only available with a prescription.',
    pharm:
      'It blocks the receptor for aldosterone, a hormone that makes the kidneys keep salt and water and let potassium go, so more salt and water leave and potassium stays. It also blocks androgen receptors and, more weakly, slows the making of testosterone, which is why it softens acne, body hair and other effects of testosterone. Its effect on blood pressure builds over two weeks or more.',
    body: body(null, '1.4 hours (13–17 hours for metabolites)', 'Liver, extensive', 'Urine, bile', 'Canrenone, 7α-thiomethylspironolactone (active)'),
    uses:
      'Heart failure with a weakened heart, where it helps people live longer; high blood pressure that other medicines haven’t controlled; fluid in the belly or legs from liver cirrhosis or kidney disease; too much aldosterone (primary hyperaldosteronism); and, off-label, acne, excess hair (hirsutism) and feminising hormone therapy.',
    brands: 'Aldactone, CaroSpir',
    side:
      'It can raise potassium, which at high levels upsets the heartbeat, so blood tests check it. Breast growth and tenderness, lower sex drive and erection problems are common: unwanted for some people, and wanted in feminising hormone therapy. Periods can become irregular. Thirst, passing more urine, dizziness, tiredness and feeling sick are common too.',
    advisory:
      'It makes the body keep potassium. With an ACE inhibitor, a sartan, potassium supplements, salt substitutes such as LoSalt, trimethoprim, or kidneys that work less well, potassium can climb high enough to stop the heart. Muscle weakness, tiredness, numbness and an uneven heartbeat are the signs, and they need a doctor straight away.',
    warnings: [
      {
        text: 'A blood test checks potassium and the kidneys before it starts, within about a week, and regularly after, more often at higher doses or with an ACE inhibitor or a sartan. Bananas, avocados and salt substitutes such as LoSalt add potassium too.',
        source: 'From the NHS.',
      },
      { text: 'It isn’t usually taken in pregnancy, as it can affect a baby’s development.', source: 'From the NHS.' },
      W.sickDays,
    ],
    doseBasis:
      'Amounts are for one dose, taken once a day or split in two, with food: 25 to 50 mg for heart failure, 25 to 100 mg for blood pressure, and 100 to 400 mg for liver disease or too much aldosterone. As an antiandrogen in feminising hormone therapy it’s usually 100 to 300 mg a day, split in two.',
    doseRows: [rail({ roa: 'Oral', light: [12.5, 25], common: [25, 100], strong: [100, 200], heavy: 400 })],
    durationRows: [time('Oral', '1–2 h', '2–4 h', '6–12 h', '12–24 h', '24–48 h')],
    effects: ['Frequent urination', 'Breast growth', 'Dizziness', 'Fatigue', 'Thirst'],
    combos: [
      ai('Lithium', 'Unsafe', MIX.lithium),
      ai('Ibuprofen', 'Caution', MIX.nsaid),
      ai('Naproxen', 'Caution', MIX.nsaid),
      ai('MDMA', 'Caution', MIX.mdmaSalt),
      ai('Alcohol', 'Caution', MIX.alcohol),
    ],
    formula: 'C24H32O4S',
    molarMass: 416.6,
    nhs: 'spironolactone',
    label: 'Spironolactone',
    setid: '0c45d793-6f2f-4622-b5ed-6875acfbc02b',
    zhwiki: '螺内酯',
  }),
  med({
    id: 'furosemide',
    name: 'Furosemide',
    aliases: 'Lasix, frusemide, Furoscix, Frusol',
    family: 'Loop diuretics',
    use: 'Diuretic',
    kind: 'Loop diuretic',
    halfLife: '2 h',
    summary:
      'Furosemide is a loop diuretic, the strongest kind of water pill: within an hour of a dose you pass a lot of urine, for about six hours. It’s used mostly to clear the fluid that builds up in heart failure and liver or kidney disease, and sometimes for blood pressure. It’s only available with a prescription.',
    pharm:
      'It blocks the carrier that takes sodium, potassium and chloride back into the blood in the thick part of the kidney’s loop of Henle, where about a quarter of the filtered salt is reclaimed. So much more salt and water leave in the urine than with a thiazide, and potassium, magnesium and calcium go with them.',
    body: body('64%', '2 hours', 'Liver, kidney (glucuronidation)', 'Urine (66%), bile (33%)'),
    uses:
      'Swelling and fluid on the lungs from heart failure; fluid from liver cirrhosis or kidney disease; and, less often, high blood pressure. In hospital it’s given into a vein, where it works within minutes.',
    brands: 'Lasix',
    side:
      'Passing a lot of urine, thirst, dizziness on standing and muscle cramps are common. It can lower potassium, sodium and magnesium, and raise uric acid and with it gout, so blood tests check them. At high doses, above all given fast into a vein, it can harm the hearing, sometimes for good.',
    advisory: ADVISORY.diuretic,
    warnings: [W.saltAndWater, W.sickDays],
    doseBasis:
      'Amounts are for one dose, taken in the morning, or in the morning and early afternoon so it doesn’t wake you at night: 20 to 80 mg for swelling, and 20 to 40 mg twice a day for blood pressure. Doses of several hundred milligrams are used in kidney failure, under a specialist.',
    doseRows: [rail({ roa: 'Oral', light: [10, 20], common: [20, 80], strong: [80, 160], heavy: 240, absorbed: [64, 64] })],
    durationRows: [time('Oral', '30–60 min', '30–60 min', '1–2 h', '3–5 h', '6–8 h')],
    effects: ['Frequent urination', 'Thirst', 'Dizziness on standing', 'Muscle cramps'],
    combos: COMBOS.diuretic,
    formula: 'C12H11ClN2O5S',
    molarMass: 330.74,
    nhs: 'furosemide',
    label: 'Furosemide',
    setid: '020bc039-9e99-4895-96f8-0c6a556d3e67',
    zhwiki: '呋塞米',
  }),

  /* ── alpha blockers ─────────────────────────────────────────────────────── */

  med({
    ...ALPHA,
    id: 'doxazosin',
    name: 'Doxazosin',
    aliases: 'Cardura, Cardura XL, Cardura XR, doxazosin mesylate, doxazosin mesilate',
    halfLife: '22 h',
    summary:
      'Doxazosin is an alpha blocker taken once a day for high blood pressure and for an enlarged prostate that makes it hard to pass urine. It widens blood vessels and relaxes the muscle around the neck of the bladder. It’s only available with a prescription.',
    pharm: PHARM.alpha,
    body: body('65%', '22 hours', 'Liver (CYP3A4), extensive', 'Feces (63%), urine (9%)'),
    uses: 'High blood pressure, usually added to other medicines; and the urinary symptoms of an enlarged prostate (benign prostatic hyperplasia).',
    brands: 'Cardura',
    doseBasis:
      'Amounts are for one dose, taken once a day: plain tablets start at 1 mg and rise slowly every one to two weeks, usually to 2 to 4 mg, up to 16 mg for blood pressure and 8 mg for the prostate; extended release is 4 to 8 mg.',
    doseRows: [rail({ roa: 'Oral', light: [0.5, 1], common: [2, 4], strong: [4, 16], heavy: 24, absorbed: [65, 65] })],
    durationRows: [time('Oral', '1–2 h', '1–2 h', '2–6 h', '12–18 h', '24 h')],
    formula: 'C23H25N5O5',
    molarMass: 451.5,
    nhs: 'doxazosin',
    label: 'Doxazosin mesylate',
    setid: '2e524986-7903-416f-b2b8-d27295103e75',
  }),
  med({
    ...ALPHA,
    id: 'prazosin',
    name: 'Prazosin',
    aliases: 'Minipress, Hypovase, prazosin hydrochloride',
    form: 'capsule',
    halfLife: '2–3 h',
    summary:
      'Prazosin is an alpha blocker, the first of its kind, taken two or three times a day for high blood pressure. Taken at bedtime it’s also widely prescribed, off-label, for the nightmares of post-traumatic stress disorder (PTSD), though trials disagree on how well it works. It’s only available with a prescription.',
    pharm:
      'It blocks alpha-1 receptors, the ones noradrenaline acts on to tighten blood vessels and the muscle of the prostate and the neck of the bladder, so blood pressure falls and urine flows more easily. It also reaches the brain, where blocking the same receptors is thought to dampen the stress response behind the nightmares of PTSD.',
    body: body(null, '2–3 hours', 'Liver, extensive', 'Bile, feces'),
    uses: 'High blood pressure; the urinary symptoms of an enlarged prostate; Raynaud’s phenomenon; and, off-label, nightmares and poor sleep in PTSD, at bedtime.',
    brands: 'Minipress, Hypovase',
    doseBasis:
      'Amounts are for one dose. For blood pressure it starts at 0.5 or 1 mg two or three times a day, the first at bedtime, and rises to 6 to 15 mg a day in all, up to 20 mg. For nightmares it starts at 1 mg at bedtime and rises slowly, often to 3 to 15 mg.',
    doseRows: [rail({ roa: 'Oral', light: [0.5, 1], common: [1, 5], strong: [5, 15], heavy: 20 })],
    durationRows: [time('Oral', '30–90 min', '1–2 h', '2–4 h', '4–6 h', '8–12 h')],
    formula: 'C19H21N5O4',
    molarMass: 383.4,
    label: 'Prazosin Hydrochloride',
    setid: '12cdde5b-173c-4f31-a326-3128d521930c',
  }),

  /* ── acting in the brain ────────────────────────────────────────────────── */

  med({
    id: 'methyldopa',
    name: 'Methyldopa',
    aliases: 'Aldomet, alpha-methyldopa, Dopamet',
    family: 'Alpha-2 agonists',
    use: 'Antihypertensive',
    kind: 'Central alpha-2 agonist (prodrug)',
    halfLife: '1.5–2 h',
    summary:
      'Methyldopa is one of the oldest medicines for high blood pressure. It’s little used now except in pregnancy, where it has the longest record of safety for the baby. It acts in the brain, and drowsiness is common at first. It’s only available with a prescription.',
    pharm:
      'In the brain it’s turned into alpha-methylnoradrenaline, which acts on alpha-2 receptors and turns down the nerve signals that tighten blood vessels and speed the heart, so blood pressure falls. Its full effect comes 4 to 6 hours after a dose, and after a few days of regular use.',
    body: body(null, '1.5–2 hours', 'Liver, gut wall', 'Urine (70%, metabolites)', 'Alpha-methylnoradrenaline (active)'),
    uses: 'High blood pressure in pregnancy, including pre-eclampsia; and, rarely now, high blood pressure in others.',
    brands: 'Aldomet',
    side:
      'Drowsiness, tiredness and headache are common in the first days and after a dose goes up, and usually ease. A dry mouth, a stuffy nose, dizziness on standing, low mood and lower sex drive can happen. Rarely it inflames the liver or breaks down red blood cells (haemolytic anaemia).',
    advisory:
      'It makes you drowsy, more so with alcohol, sleeping pills, opioids or anything else that does, so don’t drive until you know how it affects you. An overdose causes deep sleepiness, a slow heartbeat and low blood pressure: get medical help.',
    warnings: [
      {
        text: 'Over months it can turn the immune system against red blood cells: a blood test (the Coombs test) turns positive in 10 to 20% of people, and a few of them become anaemic. Rarely it inflames the liver, usually in the first three months. Unusual tiredness, breathlessness, yellow skin or eyes, or dark urine need a doctor.',
        source: 'From the FDA label.',
      },
    ],
    doseBasis:
      'Amounts are for one dose: it starts at 250 mg two or three times a day and usually rises to 500 mg to 2 g a day in two to four doses, up to 3 g a day. Dose increases are best made in the evening, because of the drowsiness.',
    doseRows: [rail({ roa: 'Oral', light: [125, 250], common: [250, 500], strong: [500, 1000], heavy: 1500 })],
    durationRows: [time('Oral', '2–3 h', '2–3 h', '4–6 h', '6–12 h', '12–24 h')],
    effects: ['Drowsiness', 'Fatigue', 'Dry mouth', 'Stuffy nose', 'Dizziness on standing'],
    combos: [ai('MAOIs', 'Unsafe', 'Together they can push blood pressure up, with headaches and hallucinations. Its label advises against the pair.')],
    formula: 'C10H13NO4',
    molarMass: 211.21,
    label: 'Methyldopa',
    setid: '9e22e1d8-04ec-4b67-92ea-b09c706f2703',
    zhwiki: '甲基多巴',
  }),
  med({
    id: 'guanfacine',
    name: 'Guanfacine',
    aliases: 'Intuniv, Tenex, Estulic, guanfacine hydrochloride, guanfacine ER',
    family: 'Alpha-2 agonists',
    use: 'Antihypertensive, ADHD',
    kind: 'Alpha-2A agonist',
    halfLife: '10–30 h',
    summary:
      'Guanfacine acts in the brain to lower blood pressure and the heart rate. Once a medicine for high blood pressure, today it’s mostly prescribed, as extended release, for ADHD in children and adults, on its own or with a stimulant. It isn’t a stimulant and isn’t habit-forming. It’s only available with a prescription.',
    pharm:
      'It acts on alpha-2A receptors in the brain, turning down the nerve signals that tighten blood vessels and speed the heart, so blood pressure and the heart rate fall. In the prefrontal cortex the same receptors strengthen the signals behind attention and self-control, which is why it helps in ADHD.',
    body: body('80–100%', '10–30 hours', 'Liver (CYP3A4)', 'Urine (80%, 50% unchanged)'),
    uses: 'ADHD, as extended release (Intuniv), on its own or added to a stimulant; and high blood pressure, as plain tablets, now seldom.',
    brands: 'Intuniv, Tenex',
    side:
      'Sleepiness, tiredness, headache, tummy pain and dizziness are common, above all at first and after a dose goes up. It lowers blood pressure and the heart rate, so fainting can happen, more so in the heat or when short of water. A dry mouth and irritability can happen too.',
    advisory:
      'Don’t stop it suddenly: blood pressure and the heart rate can rebound above where they started, with headache, agitation and a racing heart. A doctor lowers the dose by no more than 1 mg every three to seven days. An overdose causes sleepiness, a slow heartbeat and low blood pressure, sometimes hours later: get medical help.',
    warnings: [
      {
        text: 'Its level rises with drugs that slow the liver enzyme CYP3A4, such as ketoconazole, clarithromycin and ritonavir, and falls with ones that speed it, such as rifampicin, carbamazepine and St John’s wort, so the dose is changed with them.',
        source: 'From the FDA label.',
      },
    ],
    doseBasis:
      'Amounts are for one dose, taken once a day at the same time. Extended release starts at 1 mg and rises by no more than 1 mg a week, usually to 1 to 4 mg, up to 7 mg; it’s swallowed whole, not with a high-fat meal, and isn’t swapped for plain tablets milligram for milligram. Plain tablets for blood pressure are 1 to 3 mg at bedtime.',
    doseRows: [
      rail({ roa: 'Oral (extended release)', light: [1, 1], common: [2, 4], strong: [4, 7], heavy: 10, absorbed: [58, 58] }),
      rail({ roa: 'Oral', light: [0.5, 0.5], common: [1, 2], strong: [2, 3], heavy: 4 }),
    ],
    durationRows: [
      time('Oral (extended release)', '2–3 h', '3–5 h', '8–12 h', '10–14 h', '24 h'),
      time('Oral', '1–2 h', '2–4 h', '6–10 h', '10–14 h', '24 h'),
    ],
    effects: ['Drowsiness', 'Fatigue', 'Decreased heart rate', 'Dizziness', 'Dry mouth'],
    formula: 'C9H9Cl2N3O',
    molarMass: 246.09,
    label: 'Guanfacine Extended-Release',
    setid: '07a701e2-39b7-4bb1-a7c7-d9baed4ab18a',
  }),

  /* ── widening the arteries directly ─────────────────────────────────────── */

  med({
    id: 'hydralazine',
    name: 'Hydralazine',
    aliases: 'Apresoline, BiDil, hydralazine hydrochloride',
    family: 'Vasodilators',
    use: 'Antihypertensive',
    kind: 'Direct-acting vasodilator',
    halfLife: '3–7 h',
    summary:
      'Hydralazine widens the small arteries directly. It’s used for high blood pressure in pregnancy and in hospital, and with a nitrate for heart failure, above all in Black people. On its own it makes the heart race, so it’s usually taken with a beta blocker and a diuretic. It’s only available with a prescription.',
    pharm:
      'It relaxes the muscle in the walls of the small arteries directly, in a way not fully understood, so they widen and blood pressure falls. The heart speeds up and the body keeps salt and water to make up, which a beta blocker and a diuretic prevent. People whose liver breaks it down slowly (slow acetylators, about half of Europeans and fewer East Asians) get more of it.',
    body: body('26–50% (first-pass metabolism)', '3–7 hours', 'Liver, extensive', 'Urine (mostly metabolites)'),
    uses:
      'High blood pressure, added to other medicines; severe high blood pressure in pregnancy, by injection in hospital; and heart failure, with isosorbide dinitrate (BiDil), above all in Black people.',
    brands: 'Apresoline, BiDil',
    side:
      'Headaches, a fast or pounding heartbeat, flushing, feeling sick, diarrhoea and a stuffy nose are common at first. Taken for months at higher doses, above all by slow acetylators, it can cause a lupus-like illness, which clears once it’s stopped. Chest pain needs a doctor straight away.',
    advisory:
      'By making the heart beat faster and harder, it can bring on angina in someone with heart disease, which is why a beta blocker is usually taken with it. An overdose drops blood pressure and makes the heart race: get medical help.',
    warnings: [
      {
        text: 'Taken for months at higher doses, it can bring on a lupus-like illness: aching joints, a rash, fever, tiredness, and chest pain on breathing in. Blood tests check for it, and it clears once it’s stopped.',
        source: 'From the FDA label.',
      },
    ],
    doseBasis:
      'Amounts are for one dose, taken two to four times a day: it starts at 10 to 25 mg and rises to 25 to 50 mg each time. For blood pressure the most is usually 100 mg a day in the UK, and in the US up to 300 mg for a few people.',
    doseRows: [rail({ roa: 'Oral', light: [10, 25], common: [25, 50], strong: [50, 75], heavy: 100 })],
    durationRows: [time('Oral', '20–30 min', '30–60 min', '1–2 h', '2–4 h', '4–8 h')],
    effects: ['Headache', 'Increased heart rate', 'Flushing of the face', 'Stuffy nose'],
    combos: [ai('Alcohol', 'Caution', MIX.alcohol)],
    formula: 'C8H8N4',
    molarMass: 160.18,
    label: 'Hydralazine Hydrochloride',
    setid: '0d65e146-83e5-427f-ac06-04c0d8e72cea',
    zhwiki: '肼屈嗪',
  }),
  med({
    id: 'minoxidil',
    name: 'Minoxidil',
    aliases: 'Loniten, Rogaine, Regaine, oral minoxidil, LDOM, low-dose oral minoxidil',
    family: 'Vasodilators',
    use: 'Antihypertensive, hair loss',
    kind: 'Potassium channel opener (vasodilator)',
    halfLife: '3–4 h',
    summary:
      'Minoxidil is one of the strongest medicines for blood pressure, kept for blood pressure nothing else brings down, and always taken with a beta blocker and a diuretic. It also makes hair grow: it’s rubbed into the scalp for hair loss, and taken by mouth at a small fraction of the blood pressure dose for the same reason. As tablets it’s only available with a prescription.',
    pharm:
      'It’s turned into minoxidil sulfate, which opens potassium channels in the muscle of the small arteries and relaxes it strongly, so they widen and blood pressure falls. The heart races and the body keeps salt and water to make up, which a beta blocker and a diuretic prevent. How it makes hair grow isn’t fully known: it lengthens the growing phase of the hair follicle.',
    body: body('90%', '3–4 hours', 'Liver (glucuronidation, sulfation)', 'Urine (97%, metabolites)', 'Minoxidil sulfate (active)'),
    uses:
      'Severe high blood pressure that other medicines haven’t controlled, with a beta blocker and a diuretic; and hair loss, as a 2% or 5% solution or foam on the scalp and, off-label and more and more often, as low-dose tablets of 0.25 to 5 mg a day.',
    brands: 'Loniten, Rogaine, Regaine',
    side:
      'At blood pressure doses it makes the body hold salt and water, with swelling and weight gain, and makes the heart race; fluid can gather around the heart. Hair grows thicker and darker on the face and body in most people, wanted by some and not by others. At the low doses for hair loss, side effects are fewer: some unwanted hair growth, light-headedness, a faster heartbeat and swollen ankles.',
    advisory:
      'At blood pressure doses it can cause fluid around the heart (pericardial effusion) and worsen angina, so it’s taken with a beta blocker and a diuretic, under close watch. Fast weight gain, swelling, breathlessness or chest pain need a doctor straight away. An overdose drops blood pressure and makes the heart race: get medical help.',
    warnings: [
      {
        text: 'It’s poisonous to cats, even the solution on a person’s skin or pillow; dogs are at risk too if they swallow it.',
        source: 'From Wikipedia.',
        url: 'https://en.wikipedia.org/wiki/Minoxidil',
      },
    ],
    doseBasis:
      'Amounts are for one dose. For blood pressure it starts at 5 mg a day and is usually 10 to 40 mg, up to 100 mg, in one or two doses. For hair loss, taken by mouth off-label, it’s 0.25 to 5 mg a day: usually 0.625 to 2.5 mg for women and 2.5 to 5 mg for men.',
    doseRows: [
      rail({ roa: 'Oral', light: [2.5, 5], common: [5, 20], strong: [20, 40], heavy: 60, absorbed: [90, 90] }),
      rail({ roa: 'Oral (for hair loss)', light: [0.25, 0.625], common: [0.625, 2.5], strong: [2.5, 5], heavy: 10, absorbed: [90, 90] }),
    ],
    durationRows: [
      time('Oral', '30–60 min', '1–2 h', '2–8 h', '24–48 h', '48–72 h'),
      time('Oral (for hair loss)', '30–60 min', '1–2 h', '2–8 h', '24–48 h', '48–72 h'),
    ],
    effects: ['Increased heart rate', 'Ankle swelling', 'Hair growth', 'Headache'],
    combos: [ai('Alcohol', 'Caution', MIX.alcohol)],
    formula: 'C9H15N5O',
    molarMass: 209.25,
    label: 'Minoxidil',
    setid: '0354a7f5-5917-44dc-9963-411104008cb5',
    zhwiki: '米诺地尔',
  }),

  /* ── slowing the heart alone ────────────────────────────────────────────── */

  med({
    id: 'ivabradine',
    name: 'Ivabradine',
    aliases: 'Corlanor, Procoralan, ivabradine hydrochloride',
    family: 'HCN channel blockers',
    use: 'Heart rate lowering',
    kind: 'HCN channel blocker (If inhibitor)',
    halfLife: '6 h',
    summary:
      'Ivabradine slows the heart rate and does little else: unlike a beta blocker it doesn’t lower blood pressure or weaken the heartbeat. It’s used in heart failure and angina when the heart is still too fast on a beta blocker, or when one can’t be taken, and off-label for postural tachycardia syndrome (POTS). It’s only available with a prescription.',
    pharm:
      'It blocks the “funny” current (If) through HCN channels in the heart’s natural pacemaker, the sinoatrial node, the current that sets how fast it fires. The heart beats less often but just as strongly, and blood pressure barely changes. It acts only while the heart is in its normal rhythm, so it does nothing for atrial fibrillation.',
    body: body('40% (first-pass metabolism)', '6 hours', 'Liver, gut wall (CYP3A4)', 'Urine, feces (metabolites)'),
    uses:
      'Heart failure with a weakened heart and a resting heart rate of 70 or more despite a beta blocker; stable angina, in Europe; and, off-label, postural tachycardia syndrome (POTS) and other fast heart rates that don’t come from an irregular rhythm.',
    brands: 'Corlanor, Procoralan',
    side:
      'Seeing brief bright spots, bands or haloes of light (phosphenes), often when the light changes suddenly, is common in the first months and usually fades. A heartbeat that’s too slow, dizziness, blurred vision and headaches can happen. It makes atrial fibrillation a little more likely: a fast, irregular heartbeat needs a doctor.',
    advisory:
      'An overdose slows the heart too far, with dizziness, fainting and tiredness: get medical help. Because of the flashes of light, take care driving at night, when lights change suddenly, in the first months.',
    warnings: [
      {
        text: 'Drugs that strongly slow the liver enzyme CYP3A4, such as clarithromycin, ketoconazole and ritonavir, raise its level, and verapamil and diltiazem raise it and slow the heart as well: none of these is taken with it.',
        source: 'From the FDA label.',
      },
      { text: 'It can harm an unborn baby. Anyone who could become pregnant uses effective contraception while taking it.', source: 'From the FDA label.' },
    ],
    doseBasis:
      'Amounts are for one dose, taken twice a day with food: it starts at 5 mg (2.5 mg for some people), and after two weeks the dose is changed to keep the resting heart rate between 50 and 60, up to 7.5 mg.',
    doseRows: [rail({ roa: 'Oral', light: [2.5, 2.5], common: [5, 5], strong: [7.5, 7.5], heavy: 10, absorbed: [40, 40] })],
    durationRows: [time('Oral', '30–60 min', '1–2 h', '2–4 h', '4–6 h', '8–12 h')],
    effects: ['Decreased heart rate', 'Seeing flashes of light', 'Dizziness', 'Headache'],
    combos: [ai('Verapamil', 'Unsafe', MIX.ivabradine), ai('Diltiazem', 'Unsafe', MIX.ivabradine)],
    formula: 'C27H36N2O5',
    molarMass: 468.6,
    label: 'Ivabradine',
    setid: '2e70f883-8c01-4ac2-815d-4a6d561c711a',
  }),
  med({
    id: 'digoxin',
    name: 'Digoxin',
    aliases: 'Lanoxin, Digitek, Digox, Lanoxicaps',
    family: 'Cardiac glycosides',
    use: 'Antiarrhythmic, heart failure',
    kind: 'Cardiac glycoside',
    halfLife: '36–48 h',
    summary:
      'Digoxin comes from the foxglove plant. It slows a fast, irregular heartbeat (atrial fibrillation) and makes each beat a little stronger in heart failure. The dose that helps is close to the dose that poisons, so it’s measured in micrograms and blood tests check its level. It’s only available with a prescription.',
    pharm:
      'It blocks the sodium-potassium pump in heart muscle cells, which leaves more calcium in them, so each beat is a little stronger. It also strengthens the vagus nerve’s brake on the heart and slows the passing of each beat from the upper chambers to the lower, which slows the heart in atrial fibrillation. It binds more where potassium is low, which is why low potassium makes poisoning more likely.',
    body: body('60–80%', '36–48 hours', 'Liver, minor', 'Urine (mostly unchanged)'),
    uses: 'Slowing the heart in atrial fibrillation or flutter, often with a beta blocker; and heart failure with a weakened heart, to ease symptoms and keep people out of hospital.',
    brands: 'Lanoxin, Digitek',
    side:
      'At the right level most people have few side effects. Too much shows first as losing your appetite, feeling or being sick, diarrhoea, tiredness and confusion, then blurred vision, seeing yellow or green tinges or haloes, and a slow or irregular heartbeat. Rarely it causes breast growth.',
    advisory:
      'Digoxin poisoning can kill, and it builds up quietly over days: from a few extra doses, from kidneys that slow with age, illness or dehydration, from low potassium, or from another medicine. Feeling sick, losing your appetite, confusion, seeing yellow or green, or a slow or uneven heartbeat while taking it need a doctor that day, and an ambulance if severe. There is an antidote, given in hospital.',
    warnings: [
      {
        text: 'Many medicines raise its level, among them verapamil, diltiazem, amiodarone, clarithromycin, quinidine and some antifungals, and diuretics make poisoning more likely by lowering potassium. St John’s wort lowers it. Ask a pharmacist before starting or stopping anything.',
        source: 'From the NHS and the FDA label.',
      },
    ],
    doseBasis:
      'Amounts are for one dose, in micrograms: usually 62.5 to 250 μg once a day, guided by blood levels and how well the kidneys work. To start quickly, a doctor may give a loading dose of 0.75 to 1.5 mg over 24 hours. Take it as it’s prescribed.',
    doseRows: [rail({ roa: 'Oral', unit: 'μg', light: [62.5, 62.5], common: [125, 250], strong: [250, 500], heavy: 750, absorbed: [60, 80] })],
    durationRows: [time('Oral', '30–120 min', '2–4 h', '6–12 h', '48–72 h', '72–96 h')],
    effects: ['Decreased heart rate', 'Nausea'],
    combos: [
      ai('Verapamil', 'Unsafe', MIX.digoxinUp),
      ai('Diltiazem', 'Caution', MIX.digoxinUp),
      ai('Amiodarone', 'Unsafe', MIX.digoxinUp),
      ai('Furosemide', 'Caution', MIX.digoxinSalt),
      ai('Hydrochlorothiazide', 'Caution', MIX.digoxinSalt),
    ],
    formula: 'C41H64O14',
    molarMass: 780.9,
    nhs: 'digoxin',
    label: 'Digoxin',
    setid: '1b7e5c6e-e052-41b0-a4ce-05dfe62faaaf',
    zhwiki: '地高辛',
  }),
];
