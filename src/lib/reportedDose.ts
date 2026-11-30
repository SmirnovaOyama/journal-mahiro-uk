import type { DoseRow, ReportedDose } from './data';

export const DOSE_BANDS = [
    ['threshold', 'Reported threshold'],
    ['light', 'Light'],
    ['common', 'Common'],
    ['strong', 'Strong'],
    ['heavy', 'Heavy'],
] as const;

type Bounds = [number, number];

function bounds(label: string | undefined, unit: string): Bounds | null {
    if (!label) return null;
    const parts = label.replace(/\+$/, '').trim().split(/\s+/);
    if (parts.length !== 2 || parts[1] !== unit || !/^\d+(?:\.\d+)?(?:–\d+(?:\.\d+)?)?$/.test(parts[0])) return null;
    const [low, high = low] = parts[0].split('–').map(Number);
    return low > 0 && high >= low ? [low, high] : null;
}

/** Only draw a rail where the source supplies compatible dose bands. Its
 *  labels remain the published ones, including a bounded heavy band. */
export function reportedRuler(roa: string, report: ReportedDose): DoseRow | null {
    const threshold = bounds(report.threshold, report.unit);
    const light = bounds(report.light, report.unit);
    const common = bounds(report.common, report.unit);
    const strong = bounds(report.strong, report.unit);
    const heavy = bounds(report.heavy, report.unit);
    if (!light || !common || !heavy || (report.threshold && !threshold) || (report.strong && !strong)) return null;
    const ordered = [threshold, light, common, strong, heavy].filter((range): range is Bounds => !!range);
    if (ordered.some((range, i) => i > 0 && range[0] < ordered[i - 1][1])) return null;
    if ([light, common, strong].some(range => range && range[0] === range[1])) return null;
    const max = Math.max(heavy[1] * 1.12, heavy[0] * 1.3);
    return {
        roa,
        ...report,
        domain: [(threshold?.[0] ?? light[0]) * 0.8, max],
        band: { low: common[0], high: common[1] },
        segments: {
            light,
            common,
            ...(strong && { strong }),
            heavy: report.heavy?.endsWith('+') ? [heavy[0], max * 0.96] : heavy,
        },
    };
}
