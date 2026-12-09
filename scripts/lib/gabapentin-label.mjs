// Gabapentin's warnings, from its Chinese label: the leaflet in a box of
// gabapentin capsules (加巴喷丁胶囊说明书, Zhejiang Yongtai, revised
// 2026-09-14, approval numbers 国药准字H20223320 to H20223322), read from
// photographs 寻寻 sent on 2026-12-09. Most of it follows the US Neurontin
// label; the blood sugar warning is its own.
//
// Each line keeps the leaflet's own wording and terms (its 简体 is the
// leaflet's text, lightly cut), not a retelling.
//
// The leaflet has no page online to link, so each warning names it and
// carries no url. scripts/sync-substances.mjs sets these on the entry as
// `labelWarnings`, shown in their own section near the end of the page, so
// a data refresh keeps them. Their words in 正體中文 and 简体中文 are in
// src/lib/zh-Hant-data.ts and zh-Hans-data.ts, under "Gabapentin's label".

const SOURCE = 'From the Chinese gabapentin capsule label.';
const w = (text) => ({ text, source: SOURCE });

export const GABAPENTIN_LABEL_WARNINGS = [
  w('With morphine, watch closely for signs of central nervous system depression such as sleepiness, sedation or respiratory depression; gabapentin concentrations may rise and the dose may need adjusting. Hydrocodone exposure is lower with gabapentin; consider the change when gabapentin is started or stopped. Other sedating drugs may have an additive effect.'),
  w('Antacids containing aluminium and magnesium hydroxide lower the mean bioavailability of gabapentin by about 20%. Take gabapentin at least 2 hours after the antacid.'),
  w('Somnolence, dizziness and ataxia increase with dose. In postherpetic neuralgia trials at 3600 mg a day, dizziness occurred in 28% and somnolence in 21%, against 8% and 5% on placebo. Do not drive or operate complex machinery until it is known whether gabapentin impairs these abilities. Patients may not be able to judge their own impairment, and how long it lasts is unknown.'),
  w('Discontinue gradually, over at least one week. Reported after abrupt discontinuation: anxiety, insomnia, nausea, pain and sweating. Antiepileptic drugs should not be stopped abruptly because of the risk of more frequent seizures, including status epilepticus. After stopping doses above those recommended, agitation, disorientation and confusion have been reported, resolving when gabapentin was restarted.'),
  w('Gabapentin is excreted unchanged by the kidneys. Its elimination half-life is 5 to 7 hours with normal renal function and up to 52 hours with creatinine clearance below 30 mL/min; clearance also falls with age. Daily dose by creatinine clearance: 0.6 g at 30 to 60 mL/min, 0.3 g at 15 to 30 mL/min, 0.15 g below 15 mL/min.'),
  w('Overdoses of up to 49 g have been reported, with double vision, slurred speech, drowsiness, lethargy and diarrhoea; all patients recovered with supportive care. Coma has been reported in patients with chronic renal failure, resolved by dialysis. Gabapentin can be removed by haemodialysis.'),
  w('Drug reaction with eosinophilia and systemic symptoms (DRESS), some fatal or life-threatening, has been reported: fever, rash and/or lymphadenopathy with hepatitis, nephritis, haematological abnormalities, myocarditis or myositis. Hypersensitivity may appear before any rash. Anaphylaxis and angioedema can occur with the first dose or at any time: difficulty breathing, swelling of the lips, throat and tongue, and hypotension requiring emergency treatment. Stop gabapentin and seek medical care at once if these appear.'),
  w('Antiepileptic drugs, gabapentin included, increase the risk of suicidal thoughts or behaviour. In a pooled analysis of 11 antiepileptic drugs the rate was 0.43% on drug against 0.24% on placebo, about one extra case per 530 patients, starting within the first week. Watch for new or worsening depression, unusual changes in mood or behaviour, and thoughts of suicide or self-harm, and report them to a doctor at once.'),
  w('In controlled studies, 16% of patients had blood glucose fluctuations of possible clinical significance (below 3.3 mmol/L, or 7.8 mmol/L and above). Patients with diabetes should monitor blood glucose often and adjust antidiabetic doses if needed.'),
];
