// Warnings that rest on a first-hand report told in full on the site
// (public/data/reports/<report>.json), set on the substance they're about
// by scripts/report-warnings.mjs. The Chinese for each line is in
// src/lib/zh-Hant-data.ts, under "The warnings a case report rests on".
//
// Keyed by substance id. Each warning links to its report with `report`.

export const REPORT_WARNINGS = {
  memantine: [
    {
      text: '120 mg put one person in hospital. By the next morning they couldn’t walk on their own, kept vomiting and could barely think, and it took about five days to wear off. Memantine’s half-life is 60 to 80 hours, so a dose stays for days: don’t take more, and don’t expect it to be gone by morning.',
      source: 'From @NanoCatfish’s own account on X.',
      url: 'https://x.com/NanoCatfish',
      report: 'memantine-120mg',
    },
  ],
  amantadine: [
    {
      text: 'About fifteen 100 mg tablets gave one person frightening hallucinations, a dry mouth and skin, a racing heart and a fever, vomiting in the night they can’t remember, and a day of nearly fainting whenever they stood up. As little as 1 g has killed. Don’t take baking soda or antacids with it: alkaline urine keeps it in the body longer.',
      source: 'From 星寻’s own account on X (@addict1526653).',
      url: 'https://x.com/addict1526653',
      report: 'amantadine-15-tablets',
    },
  ],
};
