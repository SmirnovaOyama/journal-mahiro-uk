import type { DurationRow } from './data';
import { tr } from './i18n';

/** A span from the data, in minutes: "15–30 min", "3–5 h", "4–24+ h". */
export interface Span {
  min: number;
  max: number;
}

const UNIT_MINUTES: Record<string, number> = { s: 1 / 60, min: 1, h: 60, d: 1440 };

export function parseSpan(raw?: string): Span | null {
  if (!raw) return null;
  const clean = raw.replace(/\(.*?\)/g, ' ').replace(/\+/g, '').trim();
  const m = clean.match(/^([\d.]+)\s*(?:[–-]\s*([\d.]+))?\s*(s|min|h|d)$/);
  if (!m) return null;
  const k = UNIT_MINUTES[m[3]];
  const lo = parseFloat(m[1]) * k;
  const hi = (m[2] ? parseFloat(m[2]) : parseFloat(m[1])) * k;
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return null;
  return { min: lo, max: hi };
}

const mid = (s: Span) => (s.min + s.max) / 2;

export interface Course {
  /** Minutes after taking it, typical (midpoint) values. */
  firstEffects: number;
  peakStart: number;
  peakEnd: number;
  over: number;
  /** End of after-effects, when the data has them. */
  afterEnd: number | null;
  total: Span | null;
  /** The peak isn't documented and was worked out from the total
   *  (TripSit gives only an onset and a total): a shape to draw, not
   *  times to state. */
  guessed?: boolean;
  /** Worked out from the half-life alone: the level in the body, not how
   *  long it's felt. Always `guessed` too. */
  fromHalfLife?: boolean;
  /** Spans as the data gives them, for the words beside the drawing. */
  spans: Partial<Record<'onset' | 'comeup' | 'peak' | 'offset' | 'afterEffects', Span>>;
}

/** Lays the phases end to end. Needs a peak, an offset or a total to know
 *  when it's over; a missing onset counts as no time at all.
 *  With no offset, wearing off fills what's left of the total after the
 *  peak (the sources often give a total but no offset, as for gabapentin).
 *  Where the phases don't add up to a drawable course, the shape is worked
 *  out and the course marked `guessed`: with a total but no peak (all TripSit
 *  gives, as for paracetamol), the time after the onset is shared out, a
 *  fifth coming up, then a third of the rest at its peak; with a peak but no
 *  total or offset (as for carisoprodol), it wears off over as long as the
 *  peak lasted. Rows of `elapsed` windows (times since the dose, not lengths
 *  of phases) are read by `elapsedCourse`. */
export function courseOf(row: DurationRow | undefined): Course | null {
  if (!row) return null;
  if (row.halfLife) return halfLifeCourse(row);
  if (row.elapsed) return elapsedCourse(row);
  const onset = parseSpan(row.onset);
  const comeup = parseSpan(row.comeup);
  const peak = parseSpan(row.peak);
  const offset = parseSpan(row.offset);
  const after = parseSpan(row.afterEffects);
  const total = parseSpan(row.total);
  if (!peak && !total) return null;
  const spans: Course['spans'] = {
    ...(onset && { onset }),
    ...(comeup && { comeup }),
    ...(peak && { peak }),
    ...(offset && { offset }),
    ...(after && { afterEffects: after }),
  };
  const lay = (firstEffects: number, peakStart: number, peakEnd: number, wearOff: number, guessed: boolean): Course | null => {
    if (!(wearOff > 0) || peakEnd < peakStart || peakStart < firstEffects) return null;
    const over = peakEnd + wearOff;
    return {
      firstEffects,
      peakStart,
      peakEnd,
      over,
      afterEnd: after ? over + mid(after) : null,
      total,
      ...(guessed && { guessed: true }),
      spans: guessed ? { ...spans, peak: undefined } : spans,
    };
  };
  // With no come-up given, it comes up across the onset range instead of
  // jumping straight to the peak: felt from its early end, full by its late end.
  const firstEffects = onset ? (comeup ? mid(onset) : onset.min) : 0;
  const comeUpBy = comeup ? firstEffects + mid(comeup) : onset ? onset.max : 0;

  // As documented, phase after phase.
  if (peak && (onset || comeup)) {
    const peakEnd = comeUpBy + mid(peak);
    const wearOff = offset ? mid(offset) : total ? mid(total) - peakEnd : 0;
    const c = lay(firstEffects, comeUpBy, peakEnd, wearOff, false);
    if (c) return c;
  }
  // From the total alone.
  if (total) {
    const end = mid(total);
    // Coming up over at least a fifth of it, so it doesn't stand straight
    // up when the onset is one number ("60 min") or missing.
    const peakStart = Math.max(comeUpBy, firstEffects + (end - firstEffects) * 0.2);
    const rest = end - peakStart;
    const wearOff = offset && offset.max > 0 ? Math.min(mid(offset), rest * 0.8) : rest * (2 / 3);
    const c = lay(firstEffects, peakStart, end - wearOff, wearOff, true);
    if (c) return c;
  }
  // From the peak alone: it wears off over about as long as it peaked.
  if (peak && !total) {
    const peakStart = Math.max(comeUpBy, firstEffects + mid(peak) * 0.25);
    return lay(firstEffects, peakStart, peakStart + mid(peak), offset ? mid(offset) : mid(peak), true);
  }
  return null;
}

/** The level in the body from the half-life alone (t½), for a substance
 *  nothing else times. Highest at the Tmax where it's given, otherwise at
 *  half a half-life (an hour at most); held for a quarter of one; mostly
 *  cleared after four more (a sixteenth left). A shape to draw, marked
 *  guessed and `fromHalfLife`, never times stated as the effects'. */
export function halfLifeCourse(row: Omit<DurationRow, 'roa'>): Course | null {
  const half = parseSpan(row.halfLife);
  if (!half) return null;
  const t = mid(half);
  const tmax = parseSpan(row.peak);
  const peakStart = tmax ? mid(tmax) : Math.min(60, t / 2);
  const peakEnd = peakStart + t / 4;
  return {
    firstEffects: peakStart / 4,
    peakStart,
    peakEnd,
    over: peakStart + 4 * t,
    afterEnd: null,
    total: null,
    guessed: true,
    fromHalfLife: true,
    spans: {},
  };
}

/** A course from windows timed from the dose (the cannabinoid and
 *  research-chemical profiles give "peak 2–4 h" as when it peaks, not how
 *  long). First felt from the onset window's early end, strongest across the
 *  peak window, over at the middle of the total, or by the end of the
 *  fading window. Without a peak window the shape is guessed as for a
 *  phase row. */
export function elapsedCourse(row: Omit<DurationRow, 'roa'>): Course | null {
  const onset = parseSpan(row.onset);
  const peak = parseSpan(row.peak);
  const offset = parseSpan(row.offset);
  const after = parseSpan(row.afterEffects);
  const total = parseSpan(row.total);
  if (!peak) return courseOf({ roa: '', onset: row.onset, total: row.total });
  const firstEffects = Math.min(onset ? onset.min : 0, peak.min);
  const peakStart = Math.max(peak.min, firstEffects);
  const peakEnd = Math.max(peak.max, peakStart);
  const over = total ? Math.max(mid(total), peakEnd + 1) : offset ? Math.max(offset.max, peakEnd + 1) : NaN;
  if (!Number.isFinite(over)) return null;
  const afterEnd = after && after.max > over ? after.max : null;
  return {
    firstEffects,
    peakStart,
    peakEnd,
    over,
    afterEnd,
    total,
    spans: {
      ...(onset && { onset }),
      ...(afterEnd != null && { afterEffects: { min: afterEnd - over, max: afterEnd - over } }),
    },
  };
}

/** 90 → "1 h 30 min", 20 → "20 min", 2880 → "2 days". */
export function formatMinutes(m: number): string {
  if (m < 1) {
    const sec = Math.max(5, Math.round((m * 60) / 5) * 5);
    return tr('{0} seconds', { 0: sec });
  }
  if (m < 60) return tr('{0} min', { 0: Math.round(m) });
  if (m >= 2880) return tr('{0} days', { 0: Math.round(m / 1440) });
  const h = Math.floor(m / 60);
  const r = Math.round((m - h * 60) / 5) * 5;
  if (r === 0 || r === 60) {
    const hh = r === 60 ? h + 1 : h;
    return tr('{0} h', { 0: hh });
  }
  return tr('{0} h {1} min', { 0: h, 1: r });
}

export function formatSpan(s: Span): string {
  if (s.max < 1) return tr('{0}–{1} seconds', { 0: Math.round(s.min * 60), 1: Math.round(s.max * 60) });
  if (s.min < 1) return tr('{0} seconds to {1}', { 0: Math.round(s.min * 60), 1: formatMinutes(s.max) });
  if (Math.abs(s.max - s.min) < 0.5) return formatMinutes(s.min);
  // Keep one unit across the range when both ends share it.
  if (s.max < 60) return tr('{0}–{1} min', { 0: Math.round(s.min), 1: Math.round(s.max) });
  if (s.min >= 60 && s.max < 2880 && s.min % 60 === 0 && s.max % 60 === 0)
    return tr('{0}–{1} h', { 0: s.min / 60, 1: s.max / 60 });
  return tr('{0} to {1}', { 0: formatMinutes(s.min), 1: formatMinutes(s.max) });
}

/** Minutes since midnight plus an offset, as a clock time with the day it lands on. */
export function clockAt(startMinutes: number, add: number): { time: string; dayOffset: number } {
  const total = Math.round((startMinutes + add) / 5) * 5;
  const dayOffset = Math.floor(total / 1440);
  const inDay = ((total % 1440) + 1440) % 1440;
  const hh = String(Math.floor(inDay / 60)).padStart(2, '0');
  const mm = String(inDay % 60).padStart(2, '0');
  return { time: `${hh}:${mm}`, dayOffset };
}

export function dayWord(offset: number): string {
  if (offset <= 0) return '';
  if (offset === 1) return tr('tomorrow');
  return tr('in {0} days', { 0: offset });
}

export function nowRounded(): number {
  const d = new Date();
  return Math.round((d.getHours() * 60 + d.getMinutes()) / 15) * 15;
}

/** How long a dose taken by `route` lasts. By its own route when that's
 *  documented (`exact`). When it isn't, the longest any route lasts: a
 *  warning built on it errs on the side of "still working", never the
 *  other way, and says it isn't this route's own. */
export function courseFor(rows: DurationRow[] | undefined, route: string): { course: Course; exact: boolean } | null {
  const own = courseOf(rows?.find(r => r.roa === route));
  if (own) return { course: own, exact: true };
  const all = (rows ?? []).map(r => courseOf(r)).filter((c): c is Course => !!c);
  if (!all.length) return null;
  return { course: all.reduce((a, b) => (b.over > a.over ? b : a)), exact: false };
}

/** How much later a swallowed dose starts on a stomach this full, in
 *  minutes: food holds it back in the stomach before it reaches the gut,
 *  where most of it is absorbed. The hours PsychonautWiki Journal uses
 *  (0, 0.75, 1.5, 3, 4), a rule of thumb, not a measurement. */
export const STOMACH_DELAY: Record<string, number> = { empty: 0, quarter: 45, half: 90, full: 180, very: 240 };

const SWALLOWED = /^oral$/i;

/** A dose's own course, from its substance's: later on a full stomach, and,
 *  for one taken over a while (`end`), still coming up until the last of
 *  it, so its peak runs on until about a peak's rise after the end. */
export function doseCourse(course: Course, d: { route: string; time: number; end?: number; stomach?: string }): Course {
  const delay = SWALLOWED.test(d.route) && d.stomach ? (STOMACH_DELAY[d.stomach] ?? 0) : 0;
  const spread = d.end && d.end > d.time ? Math.min((d.end - d.time) / 60_000, 24 * 60) : 0;
  if (!delay && !spread) return course;
  return {
    ...course,
    firstEffects: course.firstEffects + delay,
    peakStart: course.peakStart + delay + spread,
    peakEnd: course.peakEnd + delay + spread,
    over: course.over + delay + spread,
    afterEnd: course.afterEnd != null ? course.afterEnd + delay + spread : null,
  };
}

/** courseFor, for one logged dose: its route's course, made its own by doseCourse. */
export function courseForDose(rows: DurationRow[] | undefined, d: { route: string; time: number; end?: number; stomach?: string }): { course: Course; exact: boolean } | null {
  const c = courseFor(rows, d.route);
  return c ? { ...c, course: doseCourse(c.course, d) } : null;
}
