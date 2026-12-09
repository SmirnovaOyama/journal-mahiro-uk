// Gabapentin's warnings, from its Chinese label: the leaflet in a box of
// gabapentin capsules (加巴喷丁胶囊说明书, Zhejiang Yongtai, revised
// 2026-09-14, approval numbers 国药准字H20223320 to H20223322), read from
// photographs 寻寻 sent on 2026-12-09. Most of it follows the US Neurontin
// label; the blood sugar warning is its own.
//
// The leaflet has no page online to link, so each warning names it and
// carries no url. scripts/sync-substances.mjs sets these on the entry, so
// a data refresh keeps them. Their words in 正體中文 and 简体中文 are in
// src/lib/zh-Hant-data.ts and zh-Hans-data.ts, under "Gabapentin's label".

const SOURCE = 'From the Chinese gabapentin capsule label.';
const w = (text) => ({ text, source: SOURCE, url: '' });

export const GABAPENTIN_LABEL_WARNINGS = [
  w('Morphine raises gabapentin in the blood: watch for sleepiness and slowed breathing. With hydrocodone it is hydrocodone that falls. Other sedatives add to it.'),
  w('Antacids with aluminium or magnesium hydroxide cut how much is absorbed by about a fifth: take it at least 2 hours after one.'),
  w('Dizziness and sleepiness grow with the dose, 28% and 21% at 3600 mg a day. Don’t drive until you know how it affects you: people on it often can’t tell how impaired they are.'),
  w('Taper over at least a week. Stopping suddenly can bring anxiety, sleeplessness, nausea, pain and sweating, and in epilepsy, seizures.'),
  w('Only the kidneys clear it: its half-life of 5 to 7 hours stretches to 52 hours when they clear under 30 mL a minute.'),
  w('Overdoses of up to 49 g brought double vision, slurred speech, drowsiness and diarrhoea, and all recovered. Dialysis removes it.'),
  w('With fever, a rash or swollen glands, or swollen lips, throat or tongue and trouble breathing, stop it and get help at once (DRESS, angioedema).'),
  w('Like every epilepsy medicine, it about doubles the risk of suicidal thoughts, 0.43% against 0.24%, from the first week. Tell a doctor about new low mood.'),
  w('In trials 16% of people had blood sugar outside 3.3 to 7.8 mmol/L: with diabetes, check it often.'),
];
