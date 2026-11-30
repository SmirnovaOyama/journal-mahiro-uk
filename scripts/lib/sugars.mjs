// Glucose, sugar and starch, written by hand: the sugar the blood carries,
// the white sugar in the kitchen, and the food most of it comes from, which
// nothing the sync reads covers.
// scripts/sync-substances.mjs adds them to the catalogue, beside water.
//
// Glucose is logged in grams, of glucose itself (tablets, gel, powder, a
// drink), and its curve is blood sugar's in someone without diabetes: up
// within minutes, highest in half an hour to an hour, back down in about
// two (lib/wording.ts speaks of it in those words). Sugar, white sugar
// (sucrose, 白砂糖), is logged the same way, in grams, with its own words for
// each band (`says`, in teaspoons and cans): half of it is fructose, which
// hardly moves blood sugar, so its curve is glucose's, lower and a little
// shorter. Starch is to read about
// (`learn`), as oxygen and air are: a meal's starch is weighed by nobody,
// and its curve is the meal's.
//
// Their words in Chinese are in src/lib/zh-Hant-data.ts and zh-Hans-data.ts,
// under `passages`. What glucose does with other things is AI's (the pairs
// below, only where it matters: it touches nothing, but treats the lows that
// alcohol and diabetes medicines bring), and says so.

const NHS_LOW = 'https://www.nhs.uk/conditions/low-blood-sugar-hypoglycaemia/';
const NHS_HIGH = 'https://www.nhs.uk/conditions/high-blood-sugar-hyperglycaemia/';
const NHS_SUGAR = 'https://www.nhs.uk/live-well/eat-well/food-types/how-does-sugar-in-our-diet-affect-our-health/';
const NHS_STARCH = 'https://www.nhs.uk/live-well/eat-well/food-types/starchy-foods-and-carbohydrates/';
const CDC_LOW = 'https://www.cdc.gov/diabetes/treatment/treatment-low-blood-sugar-hypoglycemia.html';
const FSA_ACRYLAMIDE = 'https://www.food.gov.uk/safety-hygiene/acrylamide';

/* ── what glucose does with other things, as lib/mix.ts works it out ──────
   AI's, the same words the mix checker gives, so the page can name them. */
const MIX = {
  metformin: 'Glucose doesn’t change how metformin works, and metformin on its own seldom drops blood sugar too low. With insulin or a sulfonylurea such as gliclazide, after hard exercise or after drinking without eating, it can: 15 to 20 g of glucose is what treats it.',
  alcohol: 'Alcohol stops the liver topping up blood sugar, so it can fall hours after drinking, overnight above all, and a low looks a lot like being drunk. Glucose lifts it for a while: then eat something starchy, and don’t go to sleep on an empty stomach.',
  energy: 'A 500 mL can of the original Monster already holds about 54 g of sugar, as much as 13 to 18 glucose tablets, so the sugar adds up. Ultra and Zero Sugar have none, and won’t treat a low.',
  sugarMetformin: 'Sugar doesn’t change how metformin works, and metformin on its own seldom drops blood sugar too low. With insulin or a sulfonylurea such as gliclazide it can, and 15 to 20 g of sugar in water treats it, as glucose does.',
  sugarAlcohol: 'Sweet mixers and cocktails hide a lot of sugar, and alcohol stops the liver topping up blood sugar, so it can fall hours later, overnight above all. Sugar lifts it for a while: then eat something starchy before sleeping.',
  sugarEnergy: 'A 500 mL can of the original Monster is sweetened with sugar and glucose, about 54 g in all, nearly two days of the NHS’s 30 g of free sugars, so a spoonful more adds to it. Ultra and Zero Sugar have none.',
  glp1: 'Liraglutide on its own seldom drops blood sugar too low, but with insulin or a sulfonylurea it can. It also slows the stomach, so glucose taken by mouth may take a little longer to work: check again after 15 minutes.',
};
const ai = (substance, status, note) => ({ substance, status, ai: true, note });

export const SUGARS = [
  {
    id: 'glucose',
    name: 'Glucose',
    aliases: 'dextrose, D-glucose, blood sugar, grape sugar, glucose tablets, glucose gel, GlucoGel, Dextro Energy, glucose powder, glucose drink, corn sugar',
    category: 'Other',
    form: 'tablet',
    status: 'Documented',
    summarySources: 'NHS, Wikipedia',
    summary:
      'Glucose, also sold as dextrose, is the sugar the blood carries and the body’s main fuel: the brain alone burns about 120 g a day. Starch and most other sugars are broken down into it, and between meals the liver keeps the blood topped up from its stores. Taken on its own, as tablets, gel, powder or a drink, it needs no digesting and raises blood sugar within minutes, which is why it’s what treats a low (hypoglycaemia). Blood sugar is usually about 4 to 6 mmol/L (72 to 108 mg/dL) before eating, and under about 7.8 mmol/L (140 mg/dL) two hours after.',
    pharmacology: {
      text: 'Swallowed glucose is taken up whole by the small intestine, through the transporters SGLT1 and GLUT2, into the blood. As blood sugar rises the pancreas releases insulin, which lets muscle, fat and the liver take glucose in, so in someone without diabetes it’s highest within half an hour to an hour and back near where it started in about two. Cells burn it for energy, giving off carbon dioxide and water, and what isn’t needed is stored as glycogen in the liver and muscles, and past that as fat. In diabetes there’s too little insulin, or the body answers it poorly, so the same glucose rises higher and falls more slowly.',
      source: 'Wikipedia, NHS',
      kind: 'Simple sugar',
      body: [
        { what: 'absorbed', says: 'Nearly all of it, in the small intestine' },
        { what: 'brokenDown', says: 'Burnt by every cell for energy, or stored as glycogen and fat' },
        { what: 'leaves', says: 'As carbon dioxide and water; in urine only when blood sugar is very high' },
      ],
    },
    uses: {
      text: 'To treat a low blood sugar, above all in people on insulin or some diabetes tablets: glucose tablets, gel or a sugary drink work fastest. In an oral glucose tolerance test, 75 g dissolved in water is drunk after a night without food and blood sugar is measured two hours later, to test for diabetes, in pregnancy too. Glucose drinks and gels are used in endurance sport, glucose drips in hospital, and it’s in sweets, sports drinks and a lot of processed food.',
      source: 'NHS, Wikipedia',
      routes: 'Oral',
    },
    sideEffects: {
      text: 'An ordinary amount does nothing you’d notice in a healthy person. A lot at once on an empty stomach can make you feel sick or bloated, and in some people blood sugar dips a little low a couple of hours later, leaving them shaky and hungry. With diabetes, too much pushes blood sugar high (hyperglycaemia): thirst, passing a lot of urine and tiredness. Over years, a diet high in free sugars adds to weight gain and tooth decay.',
      source: 'NHS',
    },
    advisory:
      'A low blood sugar, under 4 mmol/L (70 mg/dL), shows as shaking, sweating, hunger, a fast heartbeat, tingling lips, and feeling irritable or confused. Take 15 to 20 g of fast sugar: 4 to 5 glucose tablets, a tube of glucose gel, or about 150 to 200 mL of fruit juice or a sugary drink, not a diet one. Check again after 15 minutes and take the same again if it’s still low, then eat something starchy. Someone too drowsy to swallow safely, passed out or fitting mustn’t be given anything by mouth: put them on their side and call an ambulance, and use their glucagon if they carry it.',
    warnings: [
      {
        text: 'The rule of 15: take 15 g, wait 15 minutes, check, and take 15 g more if blood sugar is still under 70 mg/dL (3.9 mmol/L). Chocolate, biscuits and other fatty sweets raise it more slowly, because the fat holds the sugar back: keep them for after.',
        source: 'From the CDC.',
        url: CDC_LOW,
      },
      {
        text: 'Alcohol stops the liver releasing glucose, so blood sugar can fall hours after drinking, overnight or the next morning, more so on an empty stomach, after dancing, or on insulin or a sulfonylurea. A low looks a lot like being drunk, so friends may not notice. Eat while drinking and before bed, and treat shaking, sweating or confusion with sugar first.',
        source: 'From the NHS.',
        url: NHS_LOW,
      },
      {
        text: 'On insulin or a sulfonylurea such as gliclazide, carry glucose tablets or gel, and take them at the first sign of a low. Metformin on its own seldom causes one, and nor, unless taken with insulin or a sulfonylurea, do GLP-1 medicines such as liraglutide and semaglutide, or SGLT2 medicines such as dapagliflozin.',
        source: 'From the NHS.',
        url: NHS_LOW,
      },
      {
        text: 'Sugar in drinks counts too: a 500 mL can of the original Monster holds about 54 g of sugar, and a 330 mL can of cola about 35 g. The NHS says adults should have no more than 30 g of free sugars a day. For a low, a sugary drink works; Ultra, Zero Sugar and diet drinks don’t.',
        source: 'From the NHS.',
        url: NHS_SUGAR,
      },
      {
        text: 'With diabetes, very high blood sugar with thirst, passing a lot of urine and blurred vision, and then vomiting, stomach pain, fast deep breathing or a fruity smell on the breath, can be diabetic ketoacidosis, which needs a hospital the same day. More sugar isn’t the answer to feeling unwell when blood sugar is already high: check it first if you can.',
        source: 'From the NHS.',
        url: NHS_HIGH,
      },
    ],
    doseBasis:
      'Amounts are for one sitting, in grams of glucose itself, from tablets, gel, powder or a drink. A glucose tablet holds 3 to 4 g, a low is treated with 15 to 20 g, and 75 g is what a glucose tolerance test gives. The curve is blood sugar’s in someone without diabetes, and rough: with diabetes it rises higher and takes longer to come down.',
    doseMaxTick: 100,
    doseUnit: 'g',
    doseRows: [
      {
        roa: 'Oral',
        source: 'NHS, CDC',
        unit: 'g',
        light: '5–15 g',
        common: '15–25 g',
        strong: '25–50 g',
        heavy: '50 g+',
        commonEstimate: 20,
        band: { low: 15, high: 25 },
        domain: [4, 80],
        segments: { light: [5, 15], common: [15, 25], strong: [25, 50], heavy: [50, 77] },
      },
    ],
    // Blood sugar, in someone without diabetes: rising within minutes,
    // highest at half an hour to an hour, back near where it was in two or
    // three, as a glucose tolerance test reads it.
    durationSources: 'Wikipedia',
    durationRows: [
      { roa: 'Oral', onset: '5–15 min', comeup: '15–30 min', peak: '30–60 min', offset: '1–2 h', afterEffects: '—', total: '2–3 h' },
    ],
    subjectiveEffects: [],
    combinations: [
      ai('Metformin', 'Low risk', MIX.metformin),
      ai('Liraglutide', 'Low risk', MIX.glp1),
      ai('Alcohol', 'Low risk', MIX.alcohol),
      ai('Monster Energy', 'Low risk', MIX.energy),
    ],
    formula: 'C6H12O6',
    molarMass: 180.16,
    helpfulLinks: [
      { title: 'Wikipedia', description: 'Encyclopedia article', url: 'https://en.wikipedia.org/wiki/Glucose' },
      { title: 'NHS: Low blood sugar', description: 'Health service guide', url: NHS_LOW },
      { title: 'CDC: Treating low blood sugar', description: 'Public health agency', url: CDC_LOW },
      { title: 'Wikipedia: Glucose tolerance test', description: 'Encyclopedia article', url: 'https://en.wikipedia.org/wiki/Glucose_tolerance_test' },
      { title: '維基百科', description: 'zh:Encyclopedia article', url: 'https://zh.wikipedia.org/zh-tw/葡萄糖' },
      { title: '维基百科', description: 'zh:Encyclopedia article', url: 'https://zh.wikipedia.org/zh-cn/葡萄糖' },
    ],
  },
  {
    id: 'sugar',
    name: 'Sugar',
    aliases: 'sucrose, table sugar, white sugar, granulated sugar, caster sugar, icing sugar, powdered sugar, sugar cubes, cane sugar, beet sugar, brown sugar, rock sugar, saccharose',
    category: 'Other',
    form: 'tablet',
    status: 'Documented',
    summarySources: 'NHS, Wikipedia',
    summary:
      'Sugar, the white kind in a bag or a cube, is sucrose: one glucose and one fructose joined together, refined from sugar cane or sugar beet until it’s more than 99.7% pure. Brown sugar is the same with a little molasses left in, and rock sugar, icing sugar and caster sugar differ only in the size of the crystal. The gut splits it in two within minutes, so it raises blood sugar nearly as fast as glucose, though less for each gram, since the fructose half hardly moves it. It treats a low blood sugar about as well as glucose tablets do. A level teaspoon holds about 4 g, and the NHS says adults should have no more than 30 g of free sugars a day.',
    pharmacology: {
      text: 'Sucrose can’t be absorbed whole. Sucrase, an enzyme on the lining of the small intestine, splits it into glucose and fructose, quickly enough that it reaches the blood almost as fast as glucose on its own. The glucose is taken up through SGLT1 and goes on to the body as glucose does; the fructose is taken up through GLUT5 and goes mostly to the liver, which turns it into glucose, glycogen, lactate or, in large amounts, fat. So blood sugar rises less than after the same weight of glucose: sucrose’s glycaemic index is about 65, against glucose’s 100. In someone without diabetes it’s highest within half an hour or so and back near where it started in about two hours.',
      source: 'Wikipedia',
      kind: 'Double sugar (glucose and fructose)',
      body: [
        { what: 'brokenDown', says: 'Split by sucrase in the small intestine, into glucose and fructose' },
        { what: 'absorbed', says: 'Nearly all of it, as glucose and fructose' },
        { what: 'leaves', says: 'Burnt for energy as carbon dioxide and water, or stored as glycogen and fat' },
      ],
    },
    uses: {
      text: 'To sweeten food and drink, and to make jam, cakes, sweets and soft drinks, where it also keeps food moist and stops microbes growing. For a low blood sugar, 15 to 20 g of it, about a tablespoon or 4 to 5 cubes, dissolved in water, works as well as glucose for most people. Sugar is also what syrups for medicines are made of, and on a long night it’s fuel: a sweet drink or a few sweets when you haven’t eaten.',
      source: 'NHS, CDC, Wikipedia',
      routes: 'Oral',
    },
    sideEffects: {
      text: 'An ordinary amount does nothing you’d notice in a healthy person. A lot at once, in sweet drinks above all, can leave some people shaky and hungry a couple of hours later as blood sugar dips back. Over years, a diet high in free sugars adds to weight gain, type 2 diabetes and tooth decay: sucrose is the sugar the bacteria in plaque use best, and how often it touches the teeth matters more than how much.',
      source: 'NHS',
    },
    advisory:
      'For a low blood sugar, under 4 mmol/L (70 mg/dL), with shaking, sweating, hunger or confusion, take 15 to 20 g of sugar: a tablespoon, or 4 to 5 cubes, stirred into water, or 150 to 200 mL of a sugary drink, not a diet one. Check again after 15 minutes, take the same again if it’s still low, then eat something starchy. On acarbose, sugar doesn’t work for this: take glucose. Someone too drowsy to swallow safely, passed out or fitting mustn’t be given anything by mouth: put them on their side and call an ambulance.',
    warnings: [
      {
        text: 'A tablespoon of sugar, honey or syrup counts as about 15 g of fast carbohydrate, enough for one round of the rule of 15. Chocolate, biscuits and other fatty sweets raise blood sugar more slowly, because the fat holds it back: keep them for after.',
        source: 'From the CDC.',
        url: CDC_LOW,
      },
      {
        text: 'Acarbose, a diabetes medicine, blocks the enzyme that splits sucrose, so sugar works slowly or not at all for a low in someone who takes it. With acarbose, treat a low with glucose tablets, gel or a glucose drink.',
        source: 'From Wikipedia.',
        url: 'https://en.wikipedia.org/wiki/Acarbose',
      },
      {
        text: 'The NHS says adults should have no more than 30 g of free sugars a day, about 7 cubes. A 330 mL can of cola holds about 35 g, and a 500 mL can of the original Monster about 54 g: sugar in drinks is the easiest to go over with. Sugar in milk, and in whole fruit and vegetables, doesn’t count towards it.',
        source: 'From the NHS.',
        url: NHS_SUGAR,
      },
      {
        text: 'Hereditary fructose intolerance, a rare inherited condition, turns the fructose half of sugar into a poison for the liver and kidneys: vomiting and low blood sugar after eating it. Anyone who has it lives without sugar, honey and most fruit, and medicines sweetened with sucrose count too.',
        source: 'From Wikipedia.',
        url: 'https://en.wikipedia.org/wiki/Hereditary_fructose_intolerance',
      },
    ],
    doseBasis:
      'Amounts are for one sitting, in grams of sugar itself: spooned into a drink, in cubes, or what a label lists as sugars. A level teaspoon holds about 4 g, a cube 3 to 5 g, a tablespoon about 12 g. The curve is blood sugar’s in someone without diabetes, and rough: it rises less than after the same weight of glucose, and with diabetes higher and for longer.',
    // Spooned, in cubes or read off a label: nothing about weighing a powder
    // on a milligram scale is said of it.
    preMeasured: true,
    doseMaxTick: 100,
    doseUnit: 'g',
    doseRows: [
      {
        roa: 'Oral',
        source: 'NHS, CDC',
        unit: 'g',
        light: '4–10 g',
        common: '10–25 g',
        strong: '25–50 g',
        heavy: '50 g+',
        commonEstimate: 15,
        band: { low: 10, high: 25 },
        domain: [2, 80],
        segments: { light: [4, 10], common: [10, 25], strong: [25, 50], heavy: [50, 77] },
        says: {
          below: 'Less than a teaspoon: too little to lift blood sugar much.',
          light: 'A teaspoon or two, as in a cup of tea or coffee: a small lift in blood sugar.',
          common: 'About a tablespoon, or 4 to 5 cubes: what treats a low blood sugar, with a check again after 15 minutes.',
          strong: 'As much as a can of cola holds, about 35 g: past the NHS’s 30 g of free sugars for a day, in one go.',
          heavy: 'As much as a 500 mL can of the original Monster or more: blood sugar climbs high, more so with diabetes.',
        },
      },
    ],
    // Blood sugar, in someone without diabetes, after sucrose in water:
    // glucose's course, lower and a little shorter, since half of it is
    // fructose.
    durationSources: 'Wikipedia',
    durationRows: [
      { roa: 'Oral', onset: '5–15 min', comeup: '15–30 min', peak: '15–30 min', offset: '1–1.5 h', afterEffects: '—', total: '1.5–2.5 h' },
    ],
    subjectiveEffects: [],
    combinations: [
      ai('Metformin', 'Low risk', MIX.sugarMetformin),
      ai('Alcohol', 'Low risk', MIX.sugarAlcohol),
      ai('Monster Energy', 'Low risk', MIX.sugarEnergy),
    ],
    formula: 'C12H22O11',
    molarMass: 342.3,
    helpfulLinks: [
      { title: 'Wikipedia', description: 'Encyclopedia article', url: 'https://en.wikipedia.org/wiki/Sucrose' },
      { title: 'NHS: Sugar in our diet', description: 'Health service guide', url: NHS_SUGAR },
      { title: 'CDC: Treating low blood sugar', description: 'Public health agency', url: CDC_LOW },
      { title: 'Wikipedia: Glycemic index', description: 'Encyclopedia article', url: 'https://en.wikipedia.org/wiki/Glycemic_index' },
      { title: '維基百科', description: 'zh:Encyclopedia article', url: 'https://zh.wikipedia.org/zh-tw/蔗糖' },
      { title: '维基百科', description: 'zh:Encyclopedia article', url: 'https://zh.wikipedia.org/zh-cn/蔗糖' },
    ],
  },
  {
    id: 'starch',
    name: 'Starch',
    aliases: 'amylum, amylose, amylopectin, cornflour, cornstarch, potato starch, tapioca starch, resistant starch, carbohydrates, carbs',
    category: 'Other',
    form: 'capsule',
    status: 'Documented',
    learn: true,
    summarySources: 'NHS, Wikipedia',
    summary:
      'Starch is how plants store the sugar they make: long chains of glucose, packed into grains, in rice, wheat, maize, potatoes, beans and the like. It’s the biggest source of energy in most people’s food. Its chains are of two kinds: amylose, straight, about a quarter of it, and amylopectin, branched, the rest. Pure starch is a white powder, cornflour and potato starch among them, that thickens a sauce when heated in water. All of it that’s digested reaches the blood as glucose.',
    // A chain of glucose with no one length: what it's made of, by weight,
    // as in most plants (waxy rice and maize are nearly all amylopectin).
    parts: [
      { name: 'Amylose', zh: '直鏈澱粉', zhHans: '直链淀粉', formula: '(C6H10O5)n', share: 25 },
      { name: 'Amylopectin', zh: '支鏈澱粉', zhHans: '支链淀粉', formula: '(C6H10O5)n', share: 75 },
    ],
    partsBasis: 'By weight, in most plants’ starch.',
    pharmacology: {
      text: 'Starch is digested to glucose. Amylase in saliva starts on it, and the pancreas’s amylase does most of the work in the small intestine, cutting the chains into maltose and short pieces that enzymes on the gut wall split into glucose to be absorbed. How fast this goes is its glycaemic index (GI), against glucose’s 100: white bread, sticky rice and mashed potato are high, close to glucose, while pasta, basmati rice, oats, beans and lentils are lower, because their starch is tightly packed, wrapped in fibre or richer in amylose. Starchy food cooked and then cooled, such as cold rice or potato salad, turns partly into resistant starch, which isn’t digested and feeds the gut’s bacteria instead.',
      source: 'Wikipedia',
      kind: 'Complex carbohydrate',
      body: [
        { what: 'brokenDown', says: 'By amylase, in the mouth and the small intestine, into glucose' },
        { what: 'absorbed', says: 'As glucose, once digested' },
        { what: 'leaves', says: 'Burnt as glucose; resistant starch reaches the large intestine' },
      ],
    },
    uses: {
      text: 'Eaten, cooked, in bread, rice, noodles, potatoes and cereals: the NHS suggests starchy foods make up just over a third of what you eat, wholegrain where you can. Cooking in water swells and softens its grains so the gut can digest them. As a powder it thickens sauces and soups, it’s used to make paper, textiles and glue, and it’s a filler in tablets: most pills hold some.',
      source: 'NHS, Wikipedia',
    },
    advisory:
      'With diabetes, starch counts as carbohydrate just as sugar does: a bowl of rice raises blood sugar about as much as a sugary drink with the same carbohydrate, only a little more slowly. To treat a low, starch is too slow: take glucose or a sugary drink first, then something starchy, such as a slice of bread or a few biscuits, to keep it from falling again.',
    warnings: [
      {
        text: 'Cooked rice, pasta and other starchy foods left warm can grow Bacillus cereus, whose toxin isn’t destroyed by reheating and brings on vomiting within hours. Cool leftovers within an hour or two, keep them in the fridge, eat them within a day, and reheat them once, until steaming hot.',
        source: 'From Wikipedia.',
        url: 'https://en.wikipedia.org/wiki/Bacillus_cereus',
      },
      {
        text: 'Starchy foods fried, roasted or toasted at high heat, such as chips, crisps and toast, form acrylamide, which may raise the risk of cancer. The Food Standards Agency suggests cooking them to golden yellow, not brown.',
        source: 'From the Food Standards Agency.',
        url: FSA_ACRYLAMIDE,
      },
    ],
    doseUnit: '',
    doseRows: [],
    durationRows: [],
    combinations: [],
    helpfulLinks: [
      { title: 'Wikipedia', description: 'Encyclopedia article', url: 'https://en.wikipedia.org/wiki/Starch' },
      { title: 'Wikipedia: Glycemic index', description: 'Encyclopedia article', url: 'https://en.wikipedia.org/wiki/Glycemic_index' },
      { title: 'NHS: Starchy foods and carbohydrates', description: 'Health service guide', url: NHS_STARCH },
      { title: '維基百科', description: 'zh:Encyclopedia article', url: 'https://zh.wikipedia.org/zh-tw/澱粉' },
      { title: '维基百科', description: 'zh:Encyclopedia article', url: 'https://zh.wikipedia.org/zh-cn/淀粉' },
    ],
  },
];
