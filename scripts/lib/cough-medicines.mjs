// The two ingredients of 新ブロン液エース (SS製薬's cough syrup, the white
// rabbit's, lib/products.ts) that the catalogue didn't have, written by hand:
// chlorphenamine, the antihistamine, and guaifenesin, the expectorant. Its
// other two, dihydrocodeine and caffeine, were already in it.
//
// Nothing the sync reads covers them (PsychonautWiki and TripSit have no
// page), so each is written here, the way avizafone and the heart medicines
// are, and scripts/sync-substances.mjs adds them to the catalogue. Read on
// 2026-11-30:
//
// - doses and warnings from each one's US over-the-counter label (Drug
//   Facts), chlorphenamine's as DailyMed serves it;
// - how long they last from Wikipedia, which cites the AHFS for
//   chlorphenamine, and from a US guaifenesin label for its half-life;
// - side effects from MedlinePlus and Wikipedia.
//
// A dose row is one dose, as the heart medicines' are: light a child's
// dose from 6 years (half a tablet), common the adult's, strong the most in
// one dose any label gives, heavy half as much again, past every label. The
// pairs named here are the labels'; anything else the mix checker says of
// them is AI's (src/lib/traits.ts). Structures are drawn here with RDKit
// (scripts/draw-structures.mjs). Their 正體中文 and 简体中文 are in
// src/lib/zh-Hant-data.ts and zh-Hans-data.ts, under `passages`.

const CPM_LABEL = 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=922ec870-79d5-46be-80d8-20fb0ecd823b';
const CPM_MEDLINE = 'https://medlineplus.gov/druginfo/meds/a682543.html';
const CPM_WIKI = 'https://en.wikipedia.org/wiki/Chlorphenamine';
const GG_LABEL = 'https://ndclist.com/ndc/24689-122/label';
const GG_RX = 'https://www.drugs.com/pro/guaifenesin-tablets.html';
const GG_MEDLINE = 'https://medlineplus.gov/druginfo/meds/a682494.html';
const GG_WIKI = 'https://en.wikipedia.org/wiki/Guaifenesin';
const BRON = 'https://www.pmda.go.jp/PmdaSearch/otcDetail/170039_J0601012517_12_01';

const label = (substance, status, note) => ({ substance, status, from: 'FDA label', note });

/* One dose: light, common, strong as the label gives them, heavy half as
   much again as strong. The rail is drawn a little past each end. */
function rail({ light, common, strong, heavy, source }) {
  const hi = heavy * 1.5;
  const f = (n) => Number(n.toFixed(2));
  const span = ([a, b]) => (a === b ? `${f(a)} mg` : `${f(a)}–${f(b)} mg`);
  return {
    roa: 'Oral',
    source,
    unit: 'mg',
    light: span(light),
    common: span(common),
    strong: span(strong),
    heavy: `${f(heavy)} mg+`,
    commonEstimate: f((common[0] + common[1]) / 2),
    band: { low: common[0], high: common[1] },
    domain: [f(light[0] * 0.8), f(hi)],
    // Each level reaches to where the next one starts. Where the most in
    // one dose is the usual dose (one tablet), common is drawn reaching
    // half-way to heavy, and strong the rest.
    segments: {
      light: [light[0], common[0]],
      common: [common[0], strong[0] > common[1] ? strong[0] : f((common[1] + heavy) / 2)],
      strong: [strong[0] > common[1] ? strong[0] : f((common[1] + heavy) / 2), heavy],
      heavy: [heavy, f(hi * 0.96)],
    },
  };
}

export const COUGH_MEDICINES = [
  {
    id: 'chlorphenamine',
    name: 'Chlorphenamine',
    aliases: 'chlorpheniramine, chlorpheniramine maleate, chlorphenamine maleate, CPM, Chlor-Trimeton, Piriton, Aller-Chlor, クロルフェニラミン, クロルフェニラミンマレイン酸塩',
    category: 'Depressant',
    form: 'tablet',
    status: 'Documented',
    chemicalClass: 'Alkylamine',
    psychoactiveClass: 'First-generation antihistamine',
    toxicity: ['drowsiness and slowed reactions at ordinary doses', 'more sedating with alcohol, sedatives or tranquilizers'],
    halfLife: '13.9–43.4 h',
    summarySources: 'FDA label, MedlinePlus, Wikipedia',
    summary:
      'Chlorphenamine (chlorpheniramine) is an older antihistamine, sold without a prescription for hay fever and colds and mixed into many cold and cough medicines, Japan’s ブロン among them. Like other first-generation antihistamines it reaches the brain, so it makes people drowsy. A dose works within about two hours and lasts about four to six, though the body takes far longer to clear it: its half-life is from about 14 to over 40 hours.',
    pharmacology: {
      text: 'It blocks the histamine H1 receptor (as an inverse agonist), which calms sneezing, itching and a runny nose. It crosses into the brain, where blocking H1 causes drowsiness. It also binds the serotonin transporter, and it has some anticholinergic effects such as a dry mouth and trouble urinating. The liver breaks it down, partly through CYP2D6, and it leaves in the urine.',
      source: 'Wikipedia, DrugBank',
    },
    uses: {
      text: 'Hay fever and other allergies, and the runny nose and sneezing of a cold. It is in many combination products: with paracetamol, with dextromethorphan, and in Japanese cough medicines with dihydrocodeine, methylephedrine and caffeine (エスエスブロン錠) or with dihydrocodeine, guaifenesin and caffeine (新ブロン液エース).',
      source: 'Wikipedia, PMDA',
      routes: 'Oral',
    },
    sideEffects: {
      text: 'Drowsiness is the commonest. Also a dry mouth, nose and throat, nausea, vomiting, constipation, loss of appetite, headache, dizziness, restlessness and weakness, and in children excitability instead of sleepiness. Blurred vision and trouble urinating need a doctor straight away. In people over 65, years of regular first-generation antihistamines have been linked to a higher risk of dementia.',
      source: 'MedlinePlus, Wikipedia',
    },
    advisory:
      'It makes you drowsy and slows your reactions. Alcohol, sedatives and tranquilizers add to that, and in a cough medicine it usually comes with an opioid such as dihydrocodeine, which sedates too. Don’t drive until you know how it affects you, and count every product you take: many cold medicines contain it.',
    warnings: [
      {
        text: 'Its label says to avoid alcohol, and that alcohol, sedatives and tranquilizers may increase the drowsiness. Ask a doctor or pharmacist first if you take sedatives or tranquilizers.',
        source: 'From the FDA label.',
        url: CPM_LABEL,
      },
      {
        text: 'Drowsiness may occur: be careful driving or using machinery. In children it can cause excitability, and it must not be used to make a child sleepy.',
        source: 'From the FDA label.',
        url: CPM_LABEL,
      },
      {
        text: 'Ask a doctor first with glaucoma, trouble urinating because of an enlarged prostate, or a breathing problem such as emphysema or chronic bronchitis.',
        source: 'From the FDA label.',
        url: CPM_LABEL,
      },
      {
        text: 'Many cold and allergy products contain it. Taking two of them together can add up to an overdose.',
        source: 'From MedlinePlus.',
        url: CPM_MEDLINE,
      },
    ],
    doseBasis:
      'One tablet is 4 mg, taken every 4 to 6 hours, and the label allows no more than 6 tablets, 24 mg, in 24 hours. Children from 6 to 11 take half a tablet, 2 mg. Heavy starts at half as much again as the largest dose any label gives, which is past every label, not a dose anyone recommends. 10 mL of 新ブロン液エース has 2 mg; 4 tablets of エスエスブロン錠 have 2.7 mg.',
    preMeasured: true,
    doseUnit: 'mg',
    doseRows: [rail({ light: [2, 2], common: [4, 4], strong: [4, 4], heavy: 6, source: 'FDA label' })],
    durationSources: 'Wikipedia (AHFS)',
    // "Takes effect within two hours and lasts for about 4–6 hours": a
    // total alone, so its shape is drawn as a guess (src/lib/time.ts).
    durationRows: [{ roa: 'Oral', total: '4–6 h', source: { name: 'Wikipedia (AHFS)', url: CPM_WIKI } }],
    subjectiveEffects: [{ name: 'Sedation' }, { name: 'Dry mouth' }, { name: 'Dizziness' }, { name: 'Motor control loss' }, { name: 'Restlessness' }],
    combinations: [
      label('Alcohol', 'Caution', 'Its label says to avoid alcohol: it adds to the drowsiness.'),
      label('Depressants', 'Caution', 'Its label: sedatives and tranquilizers may increase the drowsiness, so ask a doctor or pharmacist first.'),
      label('Benzodiazepines', 'Caution', 'Its label: tranquilizers may increase the drowsiness, so ask a doctor or pharmacist first.'),
      label('Opioids', 'Caution', 'Its label: sedatives may increase the drowsiness, and an opioid is one. In a cough medicine it usually comes with dihydrocodeine or codeine.'),
    ],
    formula: 'C16H19ClN2',
    molarMass: 274.79,
    helpfulLinks: [
      { title: 'DailyMed: Chlorpheniramine maleate 4 mg', description: 'FDA label', url: CPM_LABEL },
      { title: 'MedlinePlus: Chlorpheniramine', description: 'Health service guide', url: CPM_MEDLINE },
      { title: 'Wikipedia', description: 'Encyclopedia article', url: CPM_WIKI },
      { title: 'PubChem', description: 'Chemistry, safety and literature', url: 'https://pubchem.ncbi.nlm.nih.gov/compound/2725' },
      { title: 'PMDA: 新ブロン液エース', description: 'Japanese label', url: BRON },
    ],
  },
  {
    id: 'guaifenesin',
    name: 'Guaifenesin',
    aliases: 'guaiphenesin, glyceryl guaiacolate, Mucinex, Robitussin, グアイフェネシン',
    category: 'Other',
    form: 'tablet',
    status: 'Documented',
    chemicalClass: 'Guaiacol glyceryl ether',
    psychoactiveClass: 'Expectorant',
    toxicity: ['low acute toxicity'],
    halfLife: '1 h',
    summarySources: 'FDA label, MedlinePlus, Wikipedia',
    summary:
      'Guaifenesin is an expectorant: a cough medicine meant to loosen mucus so it is easier to cough up. It is sold without a prescription on its own (Mucinex) and in many cough syrups, Japan’s 新ブロン液エース among them, often beside an opioid cough suppressant. It does not act on the brain the way the other ingredients of those syrups do, and it leaves the blood quickly, with a half-life of about an hour.',
    pharmacology: {
      text: 'How it works is not fully known. It is thought to increase the amount of the secretions in the windpipe and airways and make them thinner, so they are easier to cough up. It is absorbed quickly from the gut, broken down quickly and excreted in the urine.',
      source: 'Wikipedia, US label',
    },
    uses: {
      text: 'A chesty cough with thick mucus, with colds and similar infections. Alone or in combinations with cough suppressants such as dextromethorphan, codeine or dihydrocodeine, and with decongestants.',
      source: 'MedlinePlus, Wikipedia',
      routes: 'Oral',
    },
    sideEffects: {
      text: 'Usually few: headache, nausea, vomiting, dizziness, sleepiness and rash, and rarely an allergic reaction.',
      source: 'MedlinePlus, Wikipedia',
    },
    advisory:
      'On its own it is one of the milder things in a cough medicine, but it rarely comes on its own. In a syrup with an opioid or an antihistamine, those are what decide how much is safe, not the guaifenesin.',
    warnings: [
      {
        text: 'Ask a doctor first with a long-lasting cough, as from smoking, asthma, bronchitis or emphysema, or a cough with a lot of mucus. A cough that lasts more than a week, keeps coming back, or comes with fever, rash or a headache that won’t go away may be a sign of something serious.',
        source: 'From the FDA label.',
        url: GG_LABEL,
      },
      {
        text: 'Cough and cold combination products, including ones with guaifenesin, can cause serious harm or death in young children: not under 4 years. Several products can contain the same ingredients, which can add up to an overdose.',
        source: 'From MedlinePlus.',
        url: GG_MEDLINE,
      },
    ],
    doseBasis:
      'One 400 mg tablet every 4 hours for adults, half a tablet (200 mg) for children from 6 to 11, and no more than 6 doses in 24 hours. Another US label gives 200 to 400 mg a dose and no more than 2,400 mg in 24 hours. Heavy starts at half as much again as the largest single dose, which is past every label, not a dose anyone recommends. 10 mL of 新ブロン液エース has about 28 mg.',
    preMeasured: true,
    doseUnit: 'mg',
    doseRows: [rail({ light: [200, 200], common: [400, 400], strong: [400, 400], heavy: 600, source: 'FDA label' })],
    durationSources: 'US label',
    // Only its half-life is known: drawn as the level in the body falling.
    durationRows: [{ roa: 'Oral', halfLife: '1 h', source: { name: 'US label', url: GG_RX } }],
    subjectiveEffects: [{ name: 'Nausea' }, { name: 'Dizziness' }, { name: 'Headache' }],
    combinations: [],
    formula: 'C10H14O4',
    molarMass: 198.22,
    helpfulLinks: [
      { title: 'Guaifenesin 400 mg (NDC 24689-122)', description: 'FDA label', url: GG_LABEL },
      { title: 'Drugs.com: Guaifenesin 200 mg', description: 'US label', url: GG_RX },
      { title: 'MedlinePlus: Guaifenesin', description: 'Health service guide', url: GG_MEDLINE },
      { title: 'Wikipedia', description: 'Encyclopedia article', url: GG_WIKI },
      { title: 'PubChem', description: 'Chemistry, safety and literature', url: 'https://pubchem.ncbi.nlm.nih.gov/compound/3516' },
      { title: 'PMDA: 新ブロン液エース', description: 'Japanese label', url: BRON },
    ],
  },
];
