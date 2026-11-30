// Six herbs and mushrooms sold as supplements, written by hand: ginkgo,
// Asian ginseng, rhodiola, reishi (lingzhi), lion's mane and holy basil.
//
// Nothing the sync reads covers them, so each is written here, the way the
// vitamins are in scripts/lib/vitamins.mjs, and scripts/sync-substances.mjs
// adds them to the catalogue.
//
// What's said of each is what these pages say, read on 2026-11-30: the US
// National Center for Complementary and Integrative Health (NCCIH), Memorial
// Sloan Kettering Cancer Center's "About Herbs" (MSK), the European Medicines
// Agency's herbal summaries (EMA), a Cochrane review, and for holy basil,
// which those don't cover, Drugs.com and WebMD.
//
// None has a dose row. NCCIH, MSK and the EMA's summaries give no dose for
// any of them, products differ in what they hold, and the levels of a dose
// rail (light, common, strong, heavy) would claim more than anyone knows.
// Where a source names the amounts trials used, the page says so in words.
//
// Their 正體中文 is in src/lib/zh-Hant-data.ts, under `passages`, and the
// 简体中文 beside it. What each one does with other things is AI's, from the
// interactions those pages list, and the pairs below say so.

const NCCIH = (slug) => `https://www.nccih.nih.gov/health/${slug}`;
const MSK = (slug) => `https://www.mskcc.org/cancer-care/integrative-medicine/herbs/${slug}`;
const EMA = (slug) => `https://www.ema.europa.eu/en/medicines/herbal/${slug}`;
const COCHRANE_REISHI = 'https://pubmed.ncbi.nlm.nih.gov/25686270/';
const DRUGS_HOLY_BASIL = 'https://www.drugs.com/npp/holy-basil.html';
const WEBMD_HOLY_BASIL = 'https://www.webmd.com/diet/holy-basil-tea-health-benefits';
const WIKI = (title) => `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`;
const ZH = (title) => `https://zh.wikipedia.org/zh-tw/${encodeURIComponent(title)}`;
const ZH_HANS = (title) => `https://zh.wikipedia.org/zh-cn/${encodeURIComponent(title)}`;

const ai = (substance, status, note) => ({ substance, status, ai: true, note });
const from = (name, url, text) => ({ text, source: `From ${name}.`, url });

/** A herb's shape, filled in by each one below. */
function herb(h) {
  return {
    id: h.id,
    name: h.name,
    aliases: h.aliases,
    category: h.category ?? 'Other',
    form: 'capsule',
    status: 'Documented',
    psychoactiveClass: 'Herbal supplement',
    summarySources: h.summarySources,
    summary: h.summary,
    pharmacology: { ...h.pharmacology, kind: h.kind },
    uses: { ...h.uses, routes: 'Oral' },
    sideEffects: h.sideEffects,
    advisory: h.advisory,
    warnings: h.warnings,
    doseUnit: '',
    doseRows: [],
    durationRows: [],
    subjectiveEffects: [],
    combinations: h.combinations ?? [],
    helpfulLinks: h.helpfulLinks,
  };
}

export const HERBS = [
  /* ── Ginkgo ────────────────────────────────────────────────────────── */
  herb({
    id: 'ginkgo',
    name: 'Ginkgo',
    aliases: 'Ginkgo biloba, maidenhair tree, ginkgo leaf extract, EGb 761, Tebonin, Tanakan, ginkgo nut',
    category: 'Nootropic',
    kind: 'Leaf extract',
    summarySources: 'NCCIH, EMA',
    summary:
      'Ginkgo is one of the oldest kinds of tree alive, often called a living fossil, and an extract of its leaves is among the best-selling herbal supplements, taken for memory and for circulation. The large trials are clear on the main hope: it does not prevent dementia or slow it. In the EU a dry leaf extract is accepted for easing age-related mental decline in adults with mild dementia. Its main risk is bleeding, above all alongside blood thinners, and its seeds, eaten as ginkgo nuts, are poisonous raw.',
    pharmacology: {
      text: 'The leaf extract holds flavonoids and terpene lactones, the ginkgolides and bilobalide. Ginkgolides block platelet-activating factor, one of the signals that make platelets clump, which is the likely reason for the bleeding seen with it. It also acts on several of the liver enzymes that clear medicines, which is how it can change the levels of some of them. The seeds hold ginkgotoxin, which works against vitamin B6 and can cause seizures.',
      source: 'MSK, Wikipedia',
    },
    uses: {
      text: 'There is no conclusive evidence that ginkgo helps any condition, NCCIH says. In the GEM study, more than 3,000 people aged 75 and over took ginkgo or a dummy pill for a median of six years, and dementia came just as often in both groups. It may ease the symptoms of dementia a little at higher doses, but the results don’t agree. It hasn’t been shown to help high blood pressure, tinnitus, multiple sclerosis or heart disease. In the EU, the dry leaf extract is accepted for age-related mental decline and quality of life in adults with mild dementia, and the powdered leaf as a traditional remedy for heavy legs and cold hands and feet, once a doctor has ruled out anything serious. None of these sources gives a dose.',
      source: 'NCCIH, EMA',
    },
    sideEffects: {
      text: 'Headache is the most common, in more than 1 in 10 of those taking it for dementia, along with dizziness, an upset stomach and allergic skin reactions. Bleeding has been reported, from the nose, in the eye, in the gut and in the brain. Low sodium in the blood has been reported too.',
      source: 'NCCIH, EMA, MSK',
    },
    advisory:
      'Anyone who bleeds easily, or takes warfarin, aspirin, clopidogrel or another blood thinner, should ask a doctor before taking ginkgo, and so should anyone who has had seizures. It may be unsafe in pregnancy. If it’s taken for memory and nothing has improved in three months, or things are getting worse, see a doctor. Never eat ginkgo seeds raw, and only a few cooked.',
    warnings: [
      from('Memorial Sloan Kettering', MSK('ginkgo'), 'Ginkgo can add to the bleeding risk of warfarin, of antiplatelet medicines such as clopidogrel, and of anti-inflammatory painkillers such as ibuprofen. There are case reports of bleeding with no injury, including bleeding in and around the brain and inside the eye.'),
      from('NCCIH', NCCIH('ginkgo'), 'Fresh, raw ginkgo seeds are poisonous, and serious harm has also followed eating roasted seeds or the unprocessed plant. The leaf extract is a different thing.'),
      from('Memorial Sloan Kettering', MSK('ginkgo'), 'Seizures have been reported in people already prone to them, and in people taking medicines that make a seizure more likely, some antipsychotics among them. Anyone with a history of seizures should avoid it.'),
      from('NCCIH', NCCIH('ginkgo'), 'It may be unsafe in pregnancy: it might bring on early labour or cause extra bleeding at delivery. Whether it’s safe while breastfeeding isn’t known.'),
      from('Memorial Sloan Kettering', MSK('ginkgo'), 'One person with Alzheimer’s fell into a coma while taking ginkgo with trazodone. Ginkgo may also weaken the HIV medicine efavirenz, lower the level of midazolam, and change blood sugar in people on insulin.'),
      from('NCCIH', NCCIH('ginkgo'), 'The leaf extract is likely to be safe by mouth in moderate amounts for most adults, and has been taken in trials lasting up to six years.'),
    ],
    combinations: [
      ai('Warfarin', 'Caution', 'Ginkgo makes platelets less sticky and warfarin thins the blood, so together bleeding is more likely, including into the brain. Don’t add ginkgo to warfarin without telling the clinic that checks your INR.'),
      ai('Aspirin', 'Caution', 'Both make platelets less sticky, so bruising, nosebleeds and stomach bleeding are more likely together. Daily aspirin and ginkgo is a pairing to ask a doctor about first.'),
      ai('Ibuprofen', 'Caution', 'Ibuprofen and the other anti-inflammatory painkillers irritate the stomach and slow platelets, and ginkgo adds to the bleeding side. Watch for black stools or bruising that comes from nothing.'),
      ai('Trazodone', 'Caution', 'One person with Alzheimer’s fell into a coma while taking the two together. It’s a single case report, but reason enough not to combine them without a doctor’s say.'),
      ai('Efavirenz', 'Caution', 'Ginkgo may speed how the liver clears efavirenz and weaken it, which risks the HIV treatment failing. Anyone on HIV medicines should check with their clinic before taking a herbal supplement.'),
      ai('Midazolam', 'Low risk', 'Ginkgo may lower the level of midazolam a little by speeding its clearance, so a dose could wear off sooner. It doesn’t add to its sedation.'),
    ],
    helpfulLinks: [
      { title: 'NCCIH: Ginkgo', description: 'Government fact sheet', url: NCCIH('ginkgo') },
      { title: 'MSK: Ginkgo', description: 'Cancer centre’s herb guide', url: MSK('ginkgo') },
      { title: 'EMA: Ginkgo leaf', description: 'Medicines regulator', url: EMA('ginkgo-folium') },
      { title: 'Wikipedia', description: 'Encyclopedia article', url: WIKI('Ginkgo biloba') },
      { title: '維基百科', description: 'zh:Encyclopedia article', url: ZH('銀杏') },
      { title: '维基百科', description: 'zh:Encyclopedia article', url: ZH_HANS('银杏') },
    ],
  }),

  /* ── Asian ginseng ─────────────────────────────────────────────────── */
  herb({
    id: 'ginseng',
    name: 'Ginseng',
    aliases: 'Asian ginseng, Panax ginseng, Korean ginseng, red ginseng, white ginseng, Chinese ginseng, renshen, G115, Ginsana',
    category: 'Nootropic',
    kind: 'Root',
    summarySources: 'NCCIH, EMA',
    summary:
      'Ginseng here is Asian ginseng, the root of Panax ginseng, used in Chinese medicine for a very long time and sold as white ginseng, dried, or red ginseng, steamed first. Its active compounds are the ginsenosides. It’s taken for tiredness, and that is the one use with some support: a small benefit for general fatigue. Most trials are small and short. The commonest side effect is trouble sleeping, and it can lower blood sugar and interfere with blood clotting. American ginseng and Siberian ginseng are different plants.',
    pharmacology: {
      text: 'The ginsenosides are saponins, soap-like plant compounds, of which dozens are known, and they act on the brain, the heart and blood vessels, and the immune system. Ginseng can lower blood sugar. In cell studies it switches on oestrogen receptors, though whether that matters in people isn’t known, and it may speed the liver’s clearing of some medicines.',
      source: 'MSK, NCCIH',
    },
    uses: {
      text: 'Most trials have been small, under 200 people, and shorter than three months. A 2023 review of 19 studies with 2,413 people found a small benefit for general fatigue. A 2022 review of 20 studies with 1,295 people found better heart and metabolic measures in people with diabetes or prediabetes, but nothing settled about blood sugar control. There’s some evidence for erectile dysfunction, though a Cochrane review rated it low quality and the effect may be trivial. Most studies find it does nothing for athletic performance. In the EU it’s accepted only as a traditional remedy for tiredness and weakness, in adults. None of these sources gives a dose.',
      source: 'NCCIH, MSK, EMA',
    },
    sideEffects: {
      text: 'Trouble sleeping is the most common. Others are nervousness, a fast heartbeat, a dry mouth, feeling or being sick, diarrhoea or constipation, and itchy skin. Uncommonly it has caused a severe rash, liver damage or a severe allergic reaction.',
      source: 'NCCIH, MSK, EMA',
    },
    advisory:
      'Short-term use, up to six months, appears safe for most people; beyond that its safety is in question. Don’t take it in pregnancy or while breastfeeding, and it isn’t for under-18s. With diabetes it can push blood sugar too low on top of insulin or other medicines, so ask first. Stop it at least a week before surgery. If tiredness lasts more than two weeks, see a doctor rather than taking more.',
    warnings: [
      from('Memorial Sloan Kettering', MSK('ginseng-asian'), 'Ginseng can add to the blood-sugar-lowering effect of insulin and of sulfonylureas such as gliclazide, so blood sugar can fall too low. Anyone with diabetes should talk to their doctor before taking it.'),
      from('Memorial Sloan Kettering', MSK('ginseng-asian'), 'It may raise the risk of bleeding with warfarin, though the studies in people don’t agree, and there’s a report of bleeding around an operation after heavy use beforehand. Stop taking it at least a week before surgery.'),
      from('Memorial Sloan Kettering', MSK('ginseng-asian'), 'With MAOI antidepressants it may bring on manic-like symptoms, and there are case reports of mania in people taking ginseng, one of them on 250 mg capsules three times a day.'),
      from('NCCIH', NCCIH('asian-ginseng'), 'Some studies suggest it may be unsafe by mouth in pregnancy, and one of its compounds caused birth defects in animals. Some experts advise against it for infants, children, and anyone pregnant or breastfeeding.'),
      from('NCCIH', NCCIH('asian-ginseng'), 'Taken by mouth in recommended amounts for up to six months it appears safe for most people; the safety of longer use has been questioned. It may make autoimmune disorders worse and interfere with blood clotting.'),
      from('Memorial Sloan Kettering', MSK('ginseng-asian'), 'There are case reports of liver injury in someone taking it with the cancer medicine imatinib, and of raised liver enzymes with the HIV medicine raltegravir. Products that aren’t standardised are best avoided, above all alongside other medicines.'),
    ],
    combinations: [
      ai('Insulin', 'Caution', 'Ginseng lowers blood sugar a little on its own, and on top of insulin it can drop too low: shaking, sweating, hunger, confusion. Check blood sugar more often when starting or stopping it, and tell whoever manages the diabetes.'),
      ai('Warfarin', 'Caution', 'Ginseng interferes with clotting and may change how well warfarin works; the studies disagree on which way. Don’t start or stop it on warfarin without telling the clinic that checks your INR.'),
      ai('Phenelzine', 'Caution', 'With MAOI antidepressants such as phenelzine, ginseng has been linked to manic-like symptoms, headache and sleeplessness. They’re best not combined.'),
      ai('Metformin', 'Low risk', 'Both lower blood sugar, but metformin on its own seldom drops it too low, and ginseng’s effect is small. With insulin or a sulfonylurea as well, a low is more likely: check more often.'),
      ai('Caffeine', 'Low risk', 'Both are stimulating, and ginseng’s commonest side effect is trouble sleeping, so together they can leave you jittery, with a racing heart and a bad night. Take ginseng in the morning and go easy on coffee.'),
    ],
    helpfulLinks: [
      { title: 'NCCIH: Asian ginseng', description: 'Government fact sheet', url: NCCIH('asian-ginseng') },
      { title: 'MSK: Ginseng (Asian)', description: 'Cancer centre’s herb guide', url: MSK('ginseng-asian') },
      { title: 'EMA: Ginseng root', description: 'Medicines regulator', url: EMA('ginseng-radix') },
      { title: 'Wikipedia', description: 'Encyclopedia article', url: WIKI('Panax ginseng') },
      { title: '維基百科', description: 'zh:Encyclopedia article', url: ZH('人參') },
      { title: '维基百科', description: 'zh:Encyclopedia article', url: ZH_HANS('人参') },
    ],
  }),

  /* ── Rhodiola ──────────────────────────────────────────────────────── */
  herb({
    id: 'rhodiola',
    name: 'Rhodiola',
    aliases: 'Rhodiola rosea, golden root, roseroot, arctic root, rose root, SHR-5, hong jing tian',
    category: 'Nootropic',
    kind: 'Root extract',
    summarySources: 'NCCIH, EMA',
    summary:
      'Rhodiola is the root of Rhodiola rosea, a plant of cold mountains and the Arctic, also called golden root, roseroot or arctic root. It’s sold as an “adaptogen” for stress and tiredness. There isn’t enough reliable evidence that it helps any health condition, and in the EU it’s accepted only as a traditional remedy for the passing tiredness and weakness of stress. What’s sold in China as 红景天 for altitude sickness is usually a different species, Rhodiola crenulata.',
    pharmacology: {
      text: 'Its best-studied compound is salidroside, alongside the rosavins, and most trials used one extract, SHR-5. In laboratory studies it slows monoamine oxidase, the enzyme that clears serotonin, dopamine and noradrenaline, and acts on the liver enzymes and transporters that handle many medicines. Whether either matters at the amounts people take isn’t settled.',
      source: 'MSK, Wikipedia',
    },
    uses: {
      text: 'Most of the research in people is of low to moderate quality, NCCIH says. Early trials looked at endurance, at mental performance and stress-related tiredness in doctors on night duty and in students, at anxiety, and at mild to moderate depression, where it worked less well than sertraline but was better tolerated. The European regulator noted small trials with a possible effect but several weaknesses, and rests its approval on long use instead. None of these sources gives a dose.',
      source: 'NCCIH, MSK, EMA',
    },
    sideEffects: {
      text: 'Dizziness, headache, trouble sleeping, and either a dry mouth or too much saliva. It’s generally well tolerated.',
      source: 'NCCIH, EMA',
    },
    advisory:
      'It’s possibly safe for up to 12 weeks, and the European regulator says not to take it for more than two weeks without medical advice; it’s for adults only. If the tiredness might be depression, see someone about that rather than treating it with a herb. Don’t add it to an antidepressant on your own. Little is known about it in pregnancy or breastfeeding.',
    warnings: [
      from('Memorial Sloan Kettering', MSK('rhodiola'), 'A 26-year-old woman developed a fast, irregular heartbeat three days after adding rhodiola to her antidepressant. Because rhodiola may slow monoamine oxidase, it could add to the serotonin effects of antidepressants.'),
      from('Memorial Sloan Kettering', MSK('rhodiola'), 'It may change how warfarin works, increase the side effects of the anti-seizure medicine phenytoin, lower blood pressure further on blood pressure medicines, and add to the rise in blood pressure from stimulants.'),
      from('NCCIH', NCCIH('rhodiola'), 'It’s possibly safe taken for up to 12 weeks. An interaction with the blood pressure medicine losartan has been reported, and little is known about whether it’s safe in pregnancy or while breastfeeding.'),
      from('the European Medicines Agency', EMA('rhodiolae-roseae-rhizoma-et-radix'), 'It’s for adults over 18, for the temporary relief of stress symptoms such as tiredness and weakness, and shouldn’t be taken for more than two weeks without medical advice.'),
    ],
    combinations: [
      ai('Sertraline', 'Caution', 'Rhodiola may slow the enzyme that clears serotonin, so on top of an SSRI such as sertraline it could push serotonin effects up, and one woman had a fast, irregular heartbeat days after combining it with her antidepressant. Don’t add it without asking the prescriber.'),
      ai('Phenelzine', 'Caution', 'Phenelzine blocks monoamine oxidase and rhodiola may slow it too, so the two could add up: a pounding heart, high blood pressure, agitation. They’re best not combined.'),
      ai('Amphetamine', 'Caution', 'Rhodiola may add to the rise in blood pressure that stimulants bring. Together, expect more of the racing heart and the sleepless night, and skip it if blood pressure is already a concern.'),
      ai('Losartan', 'Caution', 'An interaction with losartan has been reported, and rhodiola may lower blood pressure further on blood pressure medicines. Check with a pharmacist before combining them, and watch for dizziness on standing.'),
      ai('Phenytoin', 'Caution', 'Rhodiola may slow the liver enzyme that clears phenytoin, raising its level and its side effects: unsteadiness, double vision, drowsiness. Ask before combining them.'),
      ai('Warfarin', 'Caution', 'Rhodiola may change how the liver handles warfarin, and so how thin the blood is. Don’t start or stop it on warfarin without telling the clinic that checks your INR.'),
    ],
    helpfulLinks: [
      { title: 'NCCIH: Rhodiola', description: 'Government fact sheet', url: NCCIH('rhodiola') },
      { title: 'MSK: Rhodiola', description: 'Cancer centre’s herb guide', url: MSK('rhodiola') },
      { title: 'EMA: Arctic root', description: 'Medicines regulator', url: EMA('rhodiolae-roseae-rhizoma-et-radix') },
      { title: 'Wikipedia', description: 'Encyclopedia article', url: WIKI('Rhodiola rosea') },
      { title: '維基百科', description: 'zh:Encyclopedia article', url: ZH('紅景天') },
      { title: '维基百科', description: 'zh:Encyclopedia article', url: ZH_HANS('红景天') },
    ],
  }),

  /* ── Reishi ────────────────────────────────────────────────────────── */
  herb({
    id: 'reishi',
    name: 'Reishi',
    aliases: 'lingzhi, Ganoderma lucidum, ling zhi, reishi mushroom, ganoderma, spore powder, mannentake',
    kind: 'Mushroom',
    summarySources: 'MSK, Cochrane',
    summary:
      'Reishi, or lingzhi, is Ganoderma lucidum, a hard, glossy bracket fungus used in East Asian medicine for a very long time. It’s too woody to eat, so it’s taken as capsules, powder, extract, tea or spore powder. Its active compounds are beta-glucan polysaccharides and triterpenes. It’s sold for immunity and alongside cancer treatment, where more research is needed on whether it’s safe or works, and a Cochrane review found it doesn’t improve blood sugar, cholesterol or blood pressure. It can add to bleeding and work against immune-suppressing medicines, and powdered reishi has caused liver injury.',
    pharmacology: {
      text: 'Its polysaccharides, mostly beta-glucans, stimulate immune cells, and its triterpenes, the ganoderic acids, give it its bitterness. Extracts can lengthen the time blood takes to clot. In laboratory studies it acts on some of the liver enzymes that clear medicines, though whether that matters in people isn’t known.',
      source: 'MSK, Wikipedia',
    },
    uses: {
      text: 'A Cochrane review of five trials with 398 people, three of them comparing 1.4 to 3 g a day with a dummy pill for 12 to 16 weeks in adults with type 2 diabetes, found no meaningful effect on HbA1c, cholesterol, body weight or blood pressure. One trial found it eased urinary symptoms in men, and one found no benefit in fibromyalgia. Spore powder did not help in a small Alzheimer’s study. In cancer, small studies have found changes in immune measures alongside treatment, but more research is needed on whether it’s safe and effective, and it is not a treatment in itself.',
      source: 'Cochrane, MSK',
    },
    sideEffects: {
      text: 'Feeling sick, trouble sleeping, a dry mouth, constipation, itching and dizziness. In the Cochrane review, people taking it were more likely to report side effects than those on a dummy pill, none of them serious. Liver injury has been reported with the powdered form.',
      source: 'MSK, Cochrane',
    },
    advisory:
      'Don’t take reishi in place of cancer treatment, and tell your cancer team if you take it alongside: it could work against some chemotherapy, and spore powder can raise a tumour marker, CA72-4, and confuse the test results. Avoid it with warfarin and other blood thinners and with immune-suppressing medicines. Stop and see a doctor if your skin or eyes turn yellow or your urine goes dark.',
    warnings: [
      from('Memorial Sloan Kettering', MSK('reishi-mushroom'), 'Liver injury has been reported in people taking powdered reishi, and one person died. Yellow skin or eyes, dark urine, feeling sick or pain under the right ribs means stopping it and seeing a doctor.'),
      from('Memorial Sloan Kettering', MSK('reishi-mushroom'), 'Reishi may raise the risk of bleeding with warfarin and other anticoagulant and antiplatelet medicines: its extracts can lengthen clotting times, the INR among them.'),
      from('Memorial Sloan Kettering', MSK('reishi-mushroom'), 'It stimulates the immune system, so it may not be safe for people on immune-suppressing medicines, after a transplant for example.'),
      from('Memorial Sloan Kettering', MSK('reishi-mushroom'), 'Reishi spore powder can raise the blood level of CA72-4, a marker used to follow some cancers, so a result can look worse than it is. Its antioxidant effect could also, in theory, work against some chemotherapy. Tell the cancer team.'),
      from('Cochrane', COCHRANE_REISHI, 'Trials don’t support reishi for blood sugar, cholesterol or blood pressure in type 2 diabetes. After four months, people taking it were 1.67 times as likely to report a side effect as those on a dummy pill, though none was serious.'),
    ],
    combinations: [
      ai('Warfarin', 'Caution', 'Reishi extracts lengthen clotting times and can push the INR up, so with warfarin bleeding is more likely. Don’t add it without telling the clinic that checks your INR.'),
      ai('Aspirin', 'Caution', 'Aspirin stops platelets clumping and reishi lengthens clotting times, so together bruising, nosebleeds and stomach bleeding are more likely.'),
      ai('Ibuprofen', 'Caution', 'Ibuprofen irritates the stomach and slows platelets, and reishi adds to the bleeding side. Watch for black stools or bruising that comes from nothing.'),
    ],
    helpfulLinks: [
      { title: 'MSK: Reishi mushroom', description: 'Cancer centre’s herb guide', url: MSK('reishi-mushroom') },
      { title: 'Cochrane: Reishi for cardiovascular risk factors', description: 'Systematic review', url: COCHRANE_REISHI },
      { title: 'Wikipedia', description: 'Encyclopedia article', url: WIKI('Lingzhi (mushroom)') },
      { title: '維基百科', description: 'zh:Encyclopedia article', url: ZH('靈芝') },
      { title: '维基百科', description: 'zh:Encyclopedia article', url: ZH_HANS('灵芝') },
    ],
  }),

  /* ── Lion's mane ───────────────────────────────────────────────────── */
  herb({
    id: 'lions-mane',
    name: 'Lion’s mane',
    aliases: 'Hericium erinaceus, lions mane, lion\'s mane mushroom, yamabushitake, monkey head mushroom, hou tou gu, hericium',
    category: 'Nootropic',
    kind: 'Mushroom',
    summarySources: 'MSK',
    summary:
      'Lion’s mane is Hericium erinaceus, a white mushroom that grows in a shaggy ball of hanging spines. It’s eaten as food across East Asia, fresh, dried or cooked, and sold as a supplement for memory and mood. The compounds studied are the hericenones and erinacines. The evidence in people is limited to a handful of small trials, and it’s generally safe as food and tea.',
    pharmacology: {
      text: 'Its hericenones, from the mushroom itself, and erinacines, from the mycelium it grows from, are the compounds studied, alongside polysaccharides and sterols. In laboratory and animal studies they raise the making of nerve growth factor, which is the idea behind taking it for memory. Whether enough of them reaches the brain in people to do the same isn’t known.',
      source: 'MSK, Wikipedia',
    },
    uses: {
      text: 'Clinical data are limited. Small trials suggest a benefit for memory or mood in overweight adults, in older adults with mild cognitive impairment, in early Alzheimer’s, and for mood in women around the menopause over four weeks. In young adults, stress felt lower in one study, but a four-week study found no effect on thinking. No study in people shows an effect against cancer: that evidence is all from the laboratory. Supplements differ in whether they’re made from the mushroom or from mycelium grown on grain, and no dose is established.',
      source: 'MSK',
    },
    sideEffects: {
      text: 'Stomach discomfort, feeling sick and a skin rash, reported in one clinical study.',
      source: 'MSK',
    },
    advisory:
      'As a food it’s as safe as any edible mushroom. As a supplement, it has been studied in few people and for weeks, not years, so nothing is known about long use, pregnancy or how it sits with medicines. Anyone allergic to mushrooms should avoid it, and a rash or trouble breathing after taking it means stopping.',
    warnings: [
      from('Memorial Sloan Kettering', MSK('lions-mane-mushroom'), 'Clinical data on lion’s mane are limited, and no interactions with medicines are listed. That reflects how little it has been studied in people, not proof that there are none.'),
      from('Memorial Sloan Kettering', MSK('lions-mane-mushroom'), 'No study in people shows that lion’s mane treats or prevents cancer. Don’t use it in place of treatment.'),
    ],
    combinations: [],
    helpfulLinks: [
      { title: 'MSK: Lion’s mane mushroom', description: 'Cancer centre’s herb guide', url: MSK('lions-mane-mushroom') },
      { title: 'Wikipedia', description: 'Encyclopedia article', url: WIKI('Hericium erinaceus') },
      { title: '維基百科', description: 'zh:Encyclopedia article', url: ZH('猴頭菇') },
      { title: '维基百科', description: 'zh:Encyclopedia article', url: ZH_HANS('猴头菇') },
    ],
  }),

  /* ── Holy basil ────────────────────────────────────────────────────── */
  herb({
    id: 'holy-basil',
    name: 'Holy basil',
    aliases: 'tulsi, tulasi, Ocimum tenuiflorum, Ocimum sanctum, sacred basil, Thai holy basil, kaphrao, tulsi tea',
    kind: 'Leaf',
    summarySources: 'Drugs.com, WebMD',
    summary:
      'Holy basil, or tulsi, is Ocimum tenuiflorum, a peppery, clove-scented basil that is sacred in Hinduism and a staple of Ayurvedic medicine, drunk as a tea or taken as a leaf extract. It’s the same plant Thai cooking calls kaphrao. It’s sold as an “adaptogen” for stress, and for blood sugar. The trials in people are few and small, too few for anyone to recommend a dose. It should be avoided in pregnancy and before surgery.',
    pharmacology: {
      text: 'Its leaves hold eugenol, the compound that gives cloves their smell, along with ursolic acid and rosmarinic acid. In rats it lengthens the sleep that barbiturates bring. Eugenol in large amounts damaged the liver of mice whose defences against it had been run down, which is the reason given for care with paracetamol.',
      source: 'Drugs.com, Wikipedia',
    },
    uses: {
      text: 'There are too few trials for a dose to be recommended. Those there are used 300 mg a day of a leaf extract for 30 days, for thinking in healthy adults; 1,000 mg a day for eight weeks or 1,200 mg a day for six, for stress; and 250 mg twice a day for eight weeks, for metabolic measures in overweight young adults. Few side effects were reported in them.',
      source: 'Drugs.com',
    },
    sideEffects: {
      text: 'Few have been reported in clinical studies, and information is lacking. It may slow blood clotting, with bruising or bleeding more likely on blood thinners.',
      source: 'Drugs.com, WebMD',
    },
    advisory:
      'Don’t take holy basil in any form if you’re pregnant or breastfeeding, and avoid it if you’re trying to conceive. Avoid it with warfarin, heparin, aspirin and other blood thinners, and before surgery, because it may slow clotting. Leaves in cooking and the odd cup of tea are a different matter from a daily extract.',
    warnings: [
      from('Drugs.com', DRUGS_HOLY_BASIL, 'Avoid it in pregnancy and while breastfeeding: there’s too little safety information, and the studies of harm to the embryo disagree. In rodents, high doses lowered sperm count and movement, which recovered after stopping.'),
      from('WebMD', WEBMD_HOLY_BASIL, 'Don’t take it in any form if you’re pregnant or nursing, and avoid it if you’re trying to conceive. Avoid it with blood thinners such as aspirin, heparin and warfarin, since it may cause bruising or bleeding, and before surgery, because it may slow clotting.'),
      from('Drugs.com', DRUGS_HOLY_BASIL, 'No interaction with a medicine is well documented. Care is advised with paracetamol, because eugenol harmed the liver in mice whose stores of glutathione were low, and it deepened barbiturate sedation in rats.'),
    ],
    combinations: [
      ai('Warfarin', 'Caution', 'Holy basil may slow clotting, so with warfarin bruising and bleeding are more likely. Don’t add a daily extract without telling the clinic that checks your INR.'),
      ai('Aspirin', 'Caution', 'Aspirin stops platelets clumping and holy basil may slow clotting too, so together bruising, nosebleeds and stomach bleeding are more likely.'),
      ai('Paracetamol', 'Caution', 'Eugenol, in holy basil, harmed the liver of mice whose glutathione was low, and glutathione is what the liver uses up clearing paracetamol. It’s a caution from animal studies: keep paracetamol within the dose on the packet, and skip the extract after a heavy night or a large dose.'),
    ],
    helpfulLinks: [
      { title: 'Drugs.com: Holy basil', description: 'Professional monograph', url: DRUGS_HOLY_BASIL },
      { title: 'WebMD: Holy basil tea', description: 'Health guide', url: WEBMD_HOLY_BASIL },
      { title: 'Wikipedia', description: 'Encyclopedia article', url: WIKI('Ocimum tenuiflorum') },
      { title: '維基百科', description: 'zh:Encyclopedia article', url: ZH('聖羅勒') },
      { title: '维基百科', description: 'zh:Encyclopedia article', url: ZH_HANS('圣罗勒') },
    ],
  }),
];
