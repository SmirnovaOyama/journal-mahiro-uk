// Extended-release forms of medicines whose entry comes from PsychonautWiki
// and TripSit, written by hand: a route of their own beside the sourced
// ones, with its dose and timing from the medicine's label.
//
// Methylphenidate's is Concerta (专注达 in mainland China, 專思達 in Taiwan),
// an OROS tablet: a coat of quick-release methylphenidate, about a fifth of
// the dose, that works within the hour, and a core that pushes the rest out
// through a laser-drilled hole over the day, so the level keeps rising to a
// top 6 to 10 hours in and the effect lasts about 12. From the FDA label
// (revised 2/2026), read on 2026-11-29. Generic 盐酸哌甲酯缓释片 is the same
// tablet. A dose row is one tablet, taken once in the morning: light is the
// starting dose, common the usual range, strong the top of the licensed one.
//
// Its words are translated in src/lib/zh-Hant-data.ts and zh-Hans-data.ts,
// under `passages`.

const CONCERTA_LABEL = 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/021121s34s40s45lbl.pdf';

const ER = 'Oral (extended release)';

export const EXTENDED_RELEASE = {
  methylphenidate: {
    aliases: ['concerta xl', 'methylphenidate er', 'methylphenidate extended release', 'oros methylphenidate'],
    source: 'FDA label',
    doseRow: {
      roa: ER,
      source: 'FDA label',
      unit: 'mg',
      note: 'Amounts are for one extended-release tablet (Concerta), taken once in the morning and swallowed whole: 18, 27, 36 or 54 mg. It starts at 18 mg, or 18 or 36 mg for adults, and goes up by 18 mg a week if needed, to at most 54 mg a day for children aged 6 to 12 and 72 mg for teenagers and adults. 18 mg is about the same as 5 mg of quick-release methylphenidate three times a day.',
      light: '18 mg',
      common: '27–54 mg',
      strong: '54–72 mg',
      heavy: '72 mg+',
      commonEstimate: 36,
      band: { low: 27, high: 54 },
      domain: [14.4, 118.8],
      segments: { light: [18, 27], common: [27, 54], strong: [54, 72], heavy: [72, 114.05] },
    },
    // The coat works within the hour, the level climbs for 6 to 10 hours,
    // and the effect lasts about 12: drawn as a long, flat top.
    durationRow: { roa: ER, onset: '30–60 min', comeup: '1–2 h', peak: '6–8 h', offset: '2–3 h', afterEffects: '—', total: '10–12 h' },
    warnings: [
      {
        text: 'The extended-release tablet (Concerta) is swallowed whole with water: don’t split, crush or chew it, which breaks the way it lets the medicine out. Its shell doesn’t dissolve, so an empty one can turn up in the stool; that’s normal. It keeps its shape all the way through the gut, so it isn’t given to someone whose oesophagus, stomach or bowel is narrowed.',
        source: 'From the FDA label.',
        url: CONCERTA_LABEL,
      },
      {
        text: 'One extended-release tablet works for about 12 hours, so it’s taken in the morning: taken later, it keeps you up at night. A second tablet, or quick-release methylphenidate on top, adds to the first, which is still working, and raises the heart rate and blood pressure further.',
        source: 'From the FDA label.',
        url: CONCERTA_LABEL,
      },
    ],
    link: { title: 'FDA: Concerta label', description: 'FDA label', url: CONCERTA_LABEL },
  },
};

/** A sourced entry with its extended-release form added, where it has one. */
export function withExtendedRelease(entry) {
  const er = EXTENDED_RELEASE[entry.id];
  if (!er) return entry;
  const sources = (s) => [...new Set([...(s ?? '').split(/\s*,\s*/).filter(Boolean), er.source])].join(', ');
  const aliases = [...new Set([...(entry.aliases ?? '').split(/\s*,\s*/).filter(Boolean), ...er.aliases])].join(', ');
  return {
    ...entry,
    aliases,
    doseRows: [...entry.doseRows.filter((r) => r.roa !== er.doseRow.roa), er.doseRow],
    durationRows: [...entry.durationRows.filter((r) => r.roa !== er.durationRow.roa), er.durationRow],
    durationSources: sources(entry.durationSources),
    warnings: [...(entry.warnings ?? []), ...er.warnings],
    helpfulLinks: [...(entry.helpfulLinks ?? []), er.link],
  };
}
