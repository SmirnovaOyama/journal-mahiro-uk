import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { DoseRow } from '../lib/data';
import { Cite } from './Cite';
import LevelRail from './LevelRail';
import { Odometer } from './Odometer';
import Tick from './Tick';
import { fmt } from './SubstanceRow';
import { dataText, isZh, tr } from '../lib/i18n';
import type { Wording } from '../lib/wording';

type Band = 'below' | 'light' | 'common' | 'strong' | 'heavy';

const BANDS: Record<Band, { label: string; says: string;}> = {
  below: {
    label: 'Below threshold',
    says: 'Most people feel little or nothing at this amount.',
  },
  light: {
    label: 'Light',
    says: 'Noticeable but easy to manage. A good place to start, especially with a new batch.',
  },
  common: {
    label: 'Common',
    says: 'The full, typical effect for most people.',
  },
  strong: {
    label: 'Strong',
    says: 'Intense. Side effects become more likely and harder to handle.',
  },
  heavy: {
    label: 'Heavy',
    says: 'Overwhelming for most people, and the risk of serious harm climbs steeply.',
  },
};

/* What each band means for glucose, which isn't felt: how far it lifts
   blood sugar (lib/wording.ts). */
const SUGAR_SAYS: Record<Band, string> = {
    below: 'Too little to lift blood sugar much.',
    light: 'A small lift in blood sugar, as from a few sweets.',
    common: 'What a low blood sugar is treated with: 15 to 20 g, then check again after 15 minutes.',
    strong: 'More than a low needs: blood sugar rises higher, then falls back.',
    heavy: 'As much as a glucose tolerance test gives (75 g) or more: blood sugar climbs high, more so with diabetes.',
};

const ORDER: Exclude<Band, 'below'>[] = ['light', 'common', 'strong', 'heavy'];

/* Sources whose levels are what people take for the effects, not what a
   label gives: "Common" on zolpidem is 20 to 30 mg, its label's most 10. */
const RECREATIONAL = /PsychonautWiki|TripSit|FreeODwiki/;

function num(s?: string): number | null {
  const m = s?.match(/[\d.]+/);
  return m ? parseFloat(m[0]) : null;
}

function niceStep(span: number): number {
  // About 80 stops along the ruler: fine enough to land in any band, coarse
  // enough that the number doesn't churn through decimals while dragging.
  const raw = span / 80;
  const p = 10 ** Math.floor(Math.log10(raw));
  const n = raw / p;
  return (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * p;
}

/** How much, read the way hrt.mahiro.uk reads a level on its Overview: a
 *  label, the amount in large light numerals with its unit, and under it
 *  hrt's own LevelRail, the common band marked in the accent and the amount
 *  its one tall tick, the band's name flown above it. The rail can be
 *  dragged (an invisible slider lies over it); under it, the bands as rows
 *  like the Overview's plan rows, the one the amount is in ticked. */
export function DoseRuler({
  row,
  label,
  footer,
  onPick,
  aside,
  wording,
  reported = false,
}: {
  row: DoseRow;
  /** How its amounts are spoken of (lib/wording.ts): glucose's by blood sugar. */
  wording?: Wording;
  reported?: boolean;
  /** A line beside the amount, from it: the same dose per kilogram of the
   *  reader's weight, or a per-kilogram dose as an amount. */
  aside?: (value: number) => React.ReactNode;
  /** Told the amount whenever it changes, so the page can log it. */
  onPick?: (v: number) => void;
  /** The small label over the number, as "Estradiol" is on hrt's Overview. */
  label: string;
  /** What closes the block, as "Medication plan >" closes hrt's. */
  footer?: React.ReactNode;
}) {
  const name = (b: Band) => tr(BANDS[b].label);

  const model = useMemo(() => {
    const seg = row.segments ?? {};
    const threshold = num(row.threshold);
    const lo = row.domain?.[0] ?? Math.max(0, (seg.light?.[0] ?? 0) * 0.8);
    const hi = row.domain?.[1] ?? seg.heavy?.[1] ?? (seg.strong?.[1] ?? 1) * 1.3;
    const start = threshold ?? seg.light?.[0] ?? lo;
    const initial =
      row.commonEstimate ?? (seg.common ? (seg.common[0] + seg.common[1]) / 2 : (lo + hi) / 2);
    const step = niceStep(hi - lo);
    // The reels keep one layout for the whole ruler: as many decimals as the
    // step needs, and room for the largest amount.
    const decimals = step >= 1 ? 0 : step >= 0.1 ? 1 : 2;
    const places = Math.max(decimals + 1, String(Math.round(hi * 10 ** decimals)).length);
    // LevelRail spaces its ticks logarithmically, so both ends stay above zero.
    const domain: [number, number] = [Math.max(lo, hi / 400, 1e-6), hi];
    return { seg, threshold, lo, hi, start, initial, step, decimals, places, domain };
  }, [row]);

  const [value, setValue] = useState(model.initial);
  // While a finger drags along the rail the number is simply the value, every
  // frame; a press, a band picked or an arrow key rolls it (Odometer).
  const [follow, setFollow] = useState(false);
  const press = useRef<number | null>(null);
  // Another route is another ladder: move to its common dose, and let the
  // reels and the tick travel there rather than jump.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setValue(model.initial);
  }, [model]);
  const { seg, lo, hi, start, domain } = model;
  useEffect(() => {
    onPick?.(value);
  }, [value, onPick]);

  const inSegment = (band: Exclude<Band, 'below'>, value: number) => {
    const range = seg[band];
    return range && value >= range[0] &&
      (!reported || value <= range[1] || (band === 'heavy' && row.heavy?.endsWith('+') === true));
  };

  const bandOf = (v: number): Band => {
    if (v < start) return 'below';
    for (let i = ORDER.length - 1; i >= 0; i--) {
      if (inSegment(ORDER[i], v)) return ORDER[i];
    }
    return 'light';
  };
  const band = bandOf(value);
  const inReportedBand = !reported || (band !== 'below' && !!inSegment(band, value));
  const bandLabel = inReportedBand ? name(band) : tr('Outside reported bands');
  // The most the medicine's label gives (scripts/lib/prescribed.mjs): one
  // dose is held against the most at one time, or else the most in a day.
  const rx = reported ? undefined : row.prescribed;
  const most = rx ? rx.single ?? rx.daily : undefined;
  const above = (v: number) => most != null && v > most;
  const amount = (n: number) => `${fmt(n)} ${row.unit}`;
  // Chinese sentences follow one another with no space between.
  const gap = isZh() ? '' : ' ';
  const tone = {
    below: 'text-[var(--text-muted)]',
    light: 'text-[var(--status-info)]',
    common: 'text-[var(--accent-ink)]',
    strong: 'text-[var(--warning)]',
    heavy: 'text-[var(--danger)]',
  }[band];

  // The slider runs along the same log scale the rail is drawn on.
  const [llo, lhi] = [Math.log10(domain[0]), Math.log10(domain[1])];
  const at = (v: number) => Math.min(1, Math.max(0, (Math.log10(Math.max(v, domain[0])) - llo) / (lhi - llo)));
  const valueAt = (p: number) => {
    const raw = 10 ** (llo + p * (lhi - llo));
    return Math.min(hi, Math.max(lo, Math.round(raw / model.step) * model.step));
  };

  // The ticks run from 1px in at either end (LevelRail).
  const valueAtX = (el: HTMLElement, clientX: number) => {
    const r = el.getBoundingClientRect();
    return valueAt(Math.min(1, Math.max(0, (clientX - r.left - 1) / Math.max(1, r.width - 2))));
  };

  const rangeText = (b: Exclude<Band, 'below'>) =>
    ({ light: row.light, common: row.common, strong: row.strong, heavy: row.heavy })[b];
  const common = seg.common ? { low: seg.common[0], high: seg.common[1] } : { low: start, high: start };

  const muted = 'text-[var(--text-muted)]';
  const on = 'text-[var(--text)]';

  return (
    <div>
      <p className={`text-xs font-medium ${muted}`}>{label}</p>
      {/* A readout, not text: a drag along the rail that strays up over it,
          or a quick second press, must not leave the point and the unit
          highlighted (the digits are reels and never were selectable). */}
      <div className="mt-1.5 flex min-w-0 select-none flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-display inline-flex items-baseline gap-x-2 font-light leading-none tracking-[-0.035em] tabular-nums text-[length:var(--text-reading-sm-size)] sm:text-[length:var(--text-reading-md-size)] md:text-[length:var(--text-reading-size)]">
          <span className={on}>
            <Odometer value={value} decimals={model.decimals} places={model.places} instant={follow} />
          </span>
          <span className={`text-sm font-normal tracking-normal ${muted}`}>{row.unit}</span>
          <span className="sr-only">{bandLabel}</span>
        </span>
        {aside && <span className={`text-xs tabular-nums ${muted}`}>{aside(value)}</span>}
      </div>

      {/* The rail itself takes the finger, anywhere along it: a press moves
          the amount there, a drag carries it. Sideways only, so the page
          still scrolls under a vertical swipe. The range input is for
          keyboards and screen readers. */}
      <div
        className="relative mt-0.5 cursor-grab select-none rounded-[var(--radius-sm)] active:cursor-grabbing has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-[var(--accent-ink)]"
        style={{ touchAction: 'pan-y' }}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          // A press that began in a text field or on a line of prose may
          // still be holding a selection; a drag here would stretch it.
          window.getSelection()?.removeAllRanges();
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            /* a pointer the browser has already let go of */
          }
          press.current = e.pointerId;
          setFollow(false);
          setValue(valueAtX(e.currentTarget, e.clientX));
        }}
        onPointerMove={(e) => {
          if (press.current !== e.pointerId) return;
          setFollow(true);
          setValue(valueAtX(e.currentTarget, e.clientX));
        }}
        onPointerUp={() => {
          press.current = null;
          setFollow(false);
        }}
        onPointerCancel={() => {
          press.current = null;
          setFollow(false);
        }}
      >
        <LevelRail value={value} band={common} domain={domain} label={bandLabel} tone={inReportedBand ? tone : muted} />
        <input
          type="range"
          className="sr-only"
          min={0}
          max={1000}
          step={1}
          value={Math.round(at(value) * 1000)}
          aria-label={tr('Amount in {0}', { 0: row.unit })}
          aria-valuetext={`${fmt(value)} ${row.unit}, ${bandLabel}${above(value) ? `, ${tr(rx!.otc ? 'Above the label’s dose.' : 'Above the prescribed dose.')}` : ''}`}
          onChange={(e) => setValue(valueAt(parseFloat(e.target.value) / 1000))}
        />
      </div>

      {!reported && <p className={`mt-3 text-sm ${muted}`}>
        {/* Said first, in the text's own colour: "Common" isn't "what's prescribed". */}
        {above(value) && (
          <span className={`block ${on}`}>{tr(rx!.otc ? 'Above the label’s dose.' : 'Above the prescribed dose.')}</span>
        )}
        {row.says?.[band] ? dataText(row.says[band]!) : tr(wording === 'sugar' ? SUGAR_SAYS[band] : BANDS[band].says)}
      </p>}

      <div className="mt-2">
        {ORDER.map((b) => {
          const s = seg[b];
          const text = rangeText(b);
          if (!s || !text) return null;
          const target = b === 'heavy' ? s[0] : (s[0] + s[1]) / 2;
          const here = inReportedBand && band === b;
          return (
            <button
              type="button"
              key={b}
              onClick={() => setValue(target)}
              className="tap-target flex w-full items-center justify-between gap-3 py-1.5 text-start"
            >
              <span className="flex min-w-0 items-center gap-3">
                <span className="min-w-0">
                  <span className={`block text-sm ${here ? on : muted}`}>{name(b)}</span>
                  <span className={`block text-xs tabular-nums ${muted}`}>
                    {most != null && s[0] >= most
                      ? tr(rx!.otc ? '{0}, above the label’s dose' : '{0}, above the prescribed dose', { 0: text })
                      : text}
                  </span>
                </span>
              </span>
              <span className="px-2.5">
                <Tick on={here} size={18} />
              </span>
            </button>
          );
        })}
        {row.threshold && (
          <p className={`py-1.5 text-xs ${muted}`}>
            {reported ? tr('Reported threshold: {0}', { 0: row.threshold }) : tr('Threshold {0}: below it most people feel little.', { 0: row.threshold })}
          </p>
        )}
        {/* Whose levels these are, and beside them the label's own most. */}
        {!reported && RECREATIONAL.test(row.source ?? '') && (
          <div className={`py-1.5 text-xs ${muted}`}>
            <p>
              {tr('These levels are from {0}: amounts taken recreationally.', { 0: row.source ?? '' })}
              {rx && (
                <>
                  {gap}
                  {rx.single != null && rx.daily != null && rx.single !== rx.daily
                    ? tr('Its label gives at most {0} at a time and {1} a day.', { 0: amount(rx.single), 1: amount(rx.daily) })
                    : rx.daily != null
                      ? tr('Its label gives at most {0} a day.', { 0: amount(rx.daily) })
                      : tr('Its label gives at most {0} at a time.', { 0: amount(rx.single!) })}
                  {rx.note && gap + dataText(rx.note)}
                </>
              )}
            </p>
            {rx && <Cite className="!mt-1.5" items={[{ name: dataText(rx.source), url: rx.url }]} />}
          </div>
        )}
        {footer && <div className="pt-1.5">{footer}</div>}
      </div>
    </div>
  );
}
