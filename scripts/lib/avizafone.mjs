// Avizafone, written by hand: diazepam with the amino acid lysine joined on,
// which makes it dissolve in water. Nothing the sync reads covers it
// (PsychonautWiki and TripSit have no page, and Wikipedia's is a stub), so
// it's written here and scripts/sync-substances.mjs adds it to the
// catalogue, the way metformin and the heart medicines are.
//
// What it is, what it's for, its warnings and its side effects are from the
// one label it has, France's (INEUROPE, the Pharmacie Centrale des Armées'
// emergency injector, which holds it with atropine and pralidoxime), as the
// ANSM's public database serves it, read on 2026-11-30. How fast the
// diazepam it makes appears is from the only study of it in people (Abbara
// et al. 2009, 20 healthy men). Its structure is PubChem's (CID 71968).
//
// No source gives it a dose of its own: the only amount anyone has been
// given is the fixed one in that injector, under orders. Its rail is
// PsychonautWiki's for diazepam, weighed out as avizafone (the same number
// of molecules: 1 mg of diazepam is 1.77 mg of avizafone dihydrochloride,
// the salt the injector holds, 503.85 against 284.74 g/mol), and the page
// says as much above the rail. It is diazepam once in the blood, so it's filed as a
// benzodiazepine and the mix checker treats it as one; the pairs named here
// are the ones its label names. Its words in 正體中文 and 简体中文 are in
// src/lib/zh-Hant-data.ts and zh-Hans-data.ts, under `passages`.

const ANSM = 'https://base-donnees-publique.medicaments.gouv.fr/extrait.php?specid=68173375';
const ABBARA = 'https://doi.org/10.1111/j.1476-5381.2009.00330.x';
const pw = (name) => ({ name, url: `https://psychonautwiki.org/wiki/${name.replace(/ /g, '_')}` });
const label = (substance, status, note) => ({ substance, status, from: 'ANSM', note });

export const AVIZAFONE = [
  {
    id: 'avizafone',
    name: 'Avizafone',
    aliases: 'pro-diazepam, prodiazepam, avizafone hydrochloride, avizafone dihydrochloride, Ro 03-7355, lysine-diazepam, INEUROPE',
    category: 'Depressant',
    form: 'injection',
    status: 'Documented',
    chemicalClass: 'Benzodiazepines',
    psychoactiveClass: 'Depressant',
    addictionPotential: 'the same as diazepam, which it becomes: physically and psychologically addictive',
    toxicity: ['low toxicity on its own', 'potentially lethal when mixed with alcohol, opioids or other depressants'],
    halfLife: '32–47 h, as the diazepam it becomes',
    summarySources: 'ANSM label, Abbara et al. 2009',
    summary:
      'Avizafone is diazepam with the amino acid lysine joined on, which makes it dissolve in water instead of needing oil or propylene glycol. It does nothing itself: enzymes in the blood cut the lysine off within minutes and what is left is diazepam, so everything felt from it is diazepam’s. It exists for one reason, to be injected into a muscle in an emergency, and its only licence anywhere is in a French military injector against the seizures of nerve agent poisoning. Almost nothing is published about it in people: one study in 20 healthy men, and that label.',
    pharmacology: {
      text: 'It has no effect of its own at the GABA receptors. An aminopeptidase in the blood splits the lysine off it, half of it in about four minutes, and the rest is diazepam, which makes GABA-A receptors open more readily to GABA, the brain’s main calming signal: that is what calms, sedates, relaxes muscle and stops a seizure. Because it dissolves in water it leaves a muscle more evenly than an oily diazepam injection does, so the diazepam appears faster and reaches about twice the peak level, while the total amount that gets into the blood is the same. After it, the body shows only diazepam’s own metabolites, desmethyldiazepam (nordazepam) and oxazepam, both of which are active and long-lasting.',
      source: 'ANSM label, Abbara et al. 2009',
    },
    uses: {
      text: 'One use, in one place: France’s emergency injector for poisoning by organophosphate nerve agents such as sarin, soman, tabun and VX, where it is held together with atropine and pralidoxime and its part is to stop the seizures such poisoning causes. The injector is for adults, and its label says it is to be used only on the order of the authorities who hold it. It is not a prescription medicine for anything, is sold nowhere as a medicine of its own, and was never licensed for anxiety, sleep or alcohol withdrawal, which diazepam itself is used for. Elsewhere it has been studied as a way to get diazepam in quickly without an oily injection, and in research it is bought only as a reference standard, labelled not for human use.',
      source: 'ANSM label',
      routes: 'Intramuscular',
    },
    sideEffects: {
      text: 'Its own are diazepam’s, and in that injector they arrive alongside atropine’s and pralidoxime’s. The label lists drowsiness, weakness and dulled alertness; dizziness and unsteadiness; losing the memory of what happens after it (anterograde amnesia); slack muscles; and paradoxical reactions, where instead of calm come restlessness, irritability, aggression, confusion, nightmares or sleeplessness, which are more likely in older people. Rashes, sometimes itchy, happen. Very rarely liver enzymes rise or the skin yellows. The injection itself hurts for a while.',
      source: 'ANSM label',
    },
    advisory:
      'It becomes diazepam, so it carries diazepam’s one great danger: with alcohol, an opioid, another benzodiazepine, a barbiturate or any other depressant, breathing can slow and stop. Injected, the whole amount is in the blood within minutes and nothing can be taken back. Flumazenil is the antidote for the benzodiazepine part, and someone who is deeply asleep, cannot be woken or is breathing slowly needs an ambulance, laid on their side while help comes.',
    warnings: [
      {
        text: 'It is diazepam. Added to alcohol, an opioid such as heroin, methadone or buprenorphine, another benzodiazepine, a barbiturate, GHB or gabapentin, breathing slows further than either would alone, and that is how most benzodiazepine deaths happen. Its label warns that with a barbiturate or with buprenorphine the pair can be fatal, and that with clozapine the heart or breathing can stop.',
        source: 'From the ANSM label.',
        url: ANSM,
      },
      {
        text: 'Injected into a muscle, diazepam appears in the blood within half an hour and peaks at about twice the level the same amount of oily diazepam reaches. There is no waiting to see how it feels and no way to take any of it back, which is what makes an injected benzodiazepine more dangerous than a swallowed one.',
        source: 'From Abbara et al. 2009.',
        url: ABBARA,
      },
      {
        text: 'What it leaves behind lasts for days. Diazepam’s half-life is 32 to 47 hours and that of desmethyldiazepam, which it turns into, 30 to 150 hours, both still working. Alertness, memory and balance can be off well into the next day and longer: no driving, no machines, and no drinking on top of it while it is still there.',
        source: 'From the ANSM label.',
        url: ANSM,
      },
      {
        text: 'Its label says to be careful of it in older people, in liver or kidney disease and in sleep apnoea, and in the emergency it is for, to respect myasthenia. How much to give in old age or in liver or kidney failure, it says plainly, is not known.',
        source: 'From the ANSM label.',
        url: ANSM,
      },
      {
        text: 'Taken more than once it is as habit-forming as diazepam: the body gets used to it within days of continuous use, and stopping suddenly after weeks of it can bring seizures. Nothing is published on taking it repeatedly, because nobody is meant to.',
        source: 'From the ANSM label.',
        url: ANSM,
      },
      {
        text: 'The injector it is in is not avizafone alone. The atropine beside it dries the mouth, widens the pupils, speeds the heart and can confuse an older person, and the pralidoxime can double vision and bring on dizziness and a headache. Its only licensed use is a poisoning that itself needs a hospital, so an injection is never the end of it.',
        source: 'From the ANSM label.',
        url: ANSM,
      },
    ],
    /* The rail is diazepam's, weighed out as avizafone: see the note at the
       top of this file. PsychonautWiki's oral figures for diazepam, each
       multiplied by 1.77, and the page says so in `doseBasis`. */
    doseBasis:
      'No source gives a dose of avizafone, because nobody is meant to choose one: the only amount anyone has been given is 20 mg from that injector, once, with a second allowed after 15 minutes. The amounts here are PsychonautWiki’s for diazepam, weighed out as avizafone: the same number of molecules, so 1 mg of diazepam is 1.77 mg of avizafone dihydrochloride, the salt the injector holds. That is arithmetic, not anyone’s advice. Injected, it doesn’t pass the liver first and can’t be taken back, so the same amount arrives faster and higher than a swallowed dose of diazepam does. The injector’s own 20 mg lands in the middle of the common band, which is the one check these numbers pass.',
    // It comes ready measured, in that injector: nothing here is weighed out.
    preMeasured: true,
    doseMaxTick: 80,
    doseUnit: 'mg',
    doseRows: [
      {
        roa: 'Intramuscular',
        source: 'PsychonautWiki (converted from diazepam)',
        unit: 'mg',
        threshold: '1.8 mg',
        light: '4.4–8.8 mg',
        common: '8.8–26.5 mg',
        strong: '26.5–53.1 mg',
        heavy: '53.1 mg+',
        commonEstimate: 17.7,
        band: { low: 8.8, high: 26.5 },
        domain: [3.5, 71.7],
        segments: { light: [4.4, 8.8], common: [8.8, 26.5], strong: [26.5, 53.1], heavy: [53.1, 68.8] },
      },
    ],
    // One injection into a muscle, as the study and the label describe it:
    // the diazepam is measurable within minutes, highest at about three
    // quarters of an hour, and days in leaving.
    durationSources: 'Abbara et al. 2009, ANSM label',
    durationRows: [
      { roa: 'Intramuscular', onset: '5–15 min', comeup: '15–45 min', peak: '30–60 min', offset: '4–8 h', afterEffects: '12–36 h', total: '6–12 h' },
    ],
    tolerance: {
      buildUp: 'within a couple of days of continuous use, as with diazepam',
      reset: '7-14 days',
      milestones: [
        { label: 'Full tolerance', value: 'within a couple of days of continuous use', tone: 'danger' },
        { label: 'Baseline', value: '7-14 days', tone: 'positive' },
      ],
      crossTolerances: [{ group: 'Cross-tolerance', items: ['Benzodiazepines'] }],
    },
    subjectiveEffects: [
      pw('Sedation'),
      pw('Anxiety suppression'),
      pw('Muscle relaxation'),
      pw('Seizure suppression'),
      pw('Amnesia'),
      pw('Motor control loss'),
      pw('Dizziness'),
      pw('Respiratory depression'),
      pw('Disinhibition'),
      pw('Thought deceleration'),
      { name: 'Paradoxical agitation' },
    ],
    // What its own label names, beside everything the mix checker gives a
    // benzodiazepine (src/lib/mix.ts, through its chemical class).
    combinations: [
      label('Alcohol', 'Dangerous', 'Its label advises against alcohol with it, and against medicines that contain alcohol: sedation deepens and breathing slows.'),
      label('Depressants', 'Dangerous', 'Its label names opioids, barbiturates, other benzodiazepines, anxiolytics, hypnotics, sedating antidepressants and antihistamines, baclofen and central blood pressure medicines: sedation and slowed breathing add up.'),
      label('Opioids', 'Dangerous', 'Its label: sedation and slowed breathing add up, and coma and death can follow, in older people above all.'),
      label('Buprenorphine', 'Dangerous', 'Its label names this pair on its own: slowed breathing that can be fatal.'),
      label('Barbiturates', 'Dangerous', 'Its label: sedation and slowed breathing deepen, as far as coma and death.'),
      label('GHB', 'Dangerous', 'Its label advises against sodium oxybate, which is GHB as a medicine: both depress the brain.'),
      label('Clozapine', 'Dangerous', 'Its label: a greater risk of collapse with the breathing or the heart stopping.'),
      label('Benzodiazepines', 'Dangerous', 'It is diazepam once in the blood, so another benzodiazepine on top is more of the same drug than it looks.'),
    ],
    formula: 'C22H27ClN4O3',
    molarMass: 430.93,
    helpfulLinks: [
      { title: 'ANSM: INEUROPE', description: 'Drug label (French)', url: ANSM },
      { title: 'Abbara et al. 2009', description: 'The one study in people', url: ABBARA },
      { title: 'Wikipedia', description: 'Encyclopedia article', url: 'https://en.wikipedia.org/wiki/Avizafone' },
      { title: 'Wikidata', description: 'Structured data on Avizafone', url: 'https://www.wikidata.org/wiki/Q4830655' },
      { title: 'PubChem', description: 'Structure', url: 'https://pubchem.ncbi.nlm.nih.gov/compound/71968' },
      { title: '維基百科', description: 'zh:Encyclopedia article', url: 'https://zh.wikipedia.org/zh-tw/%E9%98%BF%E7%B6%AD%E6%89%8E%E5%B0%81' },
      { title: '维基百科', description: 'zh:Encyclopedia article', url: 'https://zh.wikipedia.org/zh-cn/%E9%98%BF%E7%BB%B4%E6%89%8E%E5%B0%81' },
    ],
    citations: [
      {
        title: 'Bioavailability of diazepam after intramuscular injection of its water-soluble prodrug alone or with atropine–pralidoxime in healthy volunteers',
        url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2765321/',
      },
      {
        title: 'Pharmacokinetic analysis of pralidoxime after its intramuscular injection alone or in combination with atropine-avizafone in healthy volunteers',
        url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3010588/',
      },
    ],
  },
];
