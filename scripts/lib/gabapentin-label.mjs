// Gabapentin's warnings, from its Chinese label: the leaflet in a box of
// gabapentin capsules (加巴喷丁胶囊说明书, Zhejiang Yongtai, revised
// 2026-09-14, approval numbers 国药准字H20223320 to H20223322), read from
// photographs 寻寻 sent on 2026-12-09. Most of it follows the US Neurontin
// label; the blood sugar warning is its own.
//
// The leaflet has no page online to link, so each warning names it and
// carries no url. scripts/sync-substances.mjs sets these on the entry as
// `labelWarnings`, shown in their own section near the end of the page, so
// a data refresh keeps them. Their words in 正體中文 and 简体中文 are in
// src/lib/zh-Hant-data.ts and zh-Hans-data.ts, under "Gabapentin's label".

const SOURCE = 'From the Chinese gabapentin capsule label.';
const w = (text) => ({ text, source: SOURCE });

export const GABAPENTIN_LABEL_WARNINGS = [
  w('With an opioid it is more than the two added together. Taken with morphine, gabapentin itself rises in the blood, and its label says to watch closely for sleepiness, sedation and slowed breathing and to lower the dose. With hydrocodone it works the other way: hydrocodone falls while gabapentin is taken, and rises again when gabapentin is stopped. Any other sedating medicine adds to it too.'),
  w('Antacids made with aluminium or magnesium hydroxide cut how much gabapentin gets into the blood by about a fifth. Its label says to take gabapentin at least 2 hours after one.'),
  w('Sleepiness, dizziness and unsteadiness are its most common effects and grow with the dose: at 3600 mg a day, 28% of people in its trials were dizzy and 21% sleepy, against 8% and 5% on placebo. Its label says not to drive or use heavy machinery until you know how it affects you, that people taking it often can’t judge how impaired they are, and that nobody knows how long the impairment lasts.'),
  w('Stop it gradually, over at least a week. Stopping suddenly has brought anxiety, sleeplessness, nausea, pain and sweating, and in epilepsy it can bring seizures back, even ones that don’t stop (status epilepticus). People who had taken more than prescribed and stopped at once have had agitation, disorientation and confusion that eased when they took it again.'),
  w('It leaves only through the kidneys, unchanged, so how long it stays depends on them. Its half-life is 5 to 7 hours with healthy kidneys and as long as 52 hours when they clear under 30 mL a minute, and older people clear it more slowly too. Its label lowers the daily amount to 600 mg at 30 to 60 mL a minute, 300 mg at 15 to 30, and 150 mg below 15.'),
  w('Overdoses of up to 49 g have been reported. People had double vision, slurred speech, drowsiness, lethargy and diarrhoea, and all recovered with supportive care. People with failing kidneys have fallen into a coma while taking it and come round after dialysis, which removes it from the blood.'),
  w('Rarely it sets off a serious whole-body allergic reaction. DRESS starts with fever, a rash or swollen lymph nodes and can go on to the liver, kidneys, blood or heart, and has killed; fever or swollen glands can come before any rash. Anaphylaxis and angioedema, with trouble breathing, swollen lips, throat or tongue and low blood pressure, can come with the first dose or at any time. With any of these, stop it and get medical help at once.'),
  w('Like every epilepsy medicine, it about doubles the chance of suicidal thoughts or behaviour: in pooled trials of 11 such medicines, 0.43% of people on them against 0.24% on placebo, about one more person in every 530, from as early as the first week. Its label asks people taking it, and those around them, to watch for new or worsening low mood, sudden changes in mood or behaviour, or thoughts of self-harm, and to tell a doctor straight away.'),
  w('In its controlled trials, 16% of people had blood sugar swings that may matter, below 3.3 or at 7.8 mmol/L and above. Its label tells people with diabetes to check their blood sugar often and adjust their diabetes medicine if needed.'),
];
