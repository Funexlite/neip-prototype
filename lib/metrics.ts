import type { Metric } from './types';

export const METRICS: Metric[] = [
    { key: 'electricity_access_pct', label: 'Electricity access', unit: '%', min: 0, max: 100 },
    { key: 'grid_reliability_pct', label: 'Grid reliability', unit: '%', min: 0, max: 100 },
    { key: 'clean_cooking_pct', label: 'Clean cooking access', unit: '%', min: 0, max: 100 },
    { key: 'avg_tariff_ngn_kwh', label: 'Average tariff', unit: ' ₦/kWh', min: 50, max: 120 },
];

export const PCT_METRICS = METRICS.filter((m) => m.unit === '%');

// Sequential scale: pale sand -> amber -> teal -> deep green
const STOPS = ['#F4E4B5', '#E3A41B', '#2B8A7A', '#0E3B35'];

function hexToRgb(h: string): number[] {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function colorFor(value: number | null | undefined, metric: Metric): string {
    if (value === null || value === undefined) return '#C9CFC8';
    const t = Math.min(1, Math.max(0, (value - metric.min) / (metric.max - metric.min)));
    const seg = t * (STOPS.length - 1);
    const i = Math.min(Math.floor(seg), STOPS.length - 2);
    const f = seg - i;
    const a = hexToRgb(STOPS[i]);
    const b = hexToRgb(STOPS[i + 1]);
    const c = a.map((v, k) => Math.round(v + (b[k] - v) * f));
    return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

export const SCALE_GRADIENT = `linear-gradient(90deg, ${STOPS.join(', ')})`;

export function formatValue(value: number | null | undefined, metric: Metric): string {
    if (value === null || value === undefined) return '—';
    return `${Number(value).toLocaleString('en-NG', { maximumFractionDigits: 1 })}${metric.unit}`;
}
