'use client';

import {
    Bar,
    BarChart,
    CartesianGrid,
    Legend,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis
} from 'recharts';
import { PCT_METRICS } from '../lib/metrics';
import type { Indicator } from '../lib/types';

const FILLS = ['#0E3B35', '#E3A41B', '#7DB8AC'];

function CompareChart({ data }: { data: Indicator[] }) {
    return (
        <div style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
                    <CartesianGrid vertical={false} stroke="#D3D9D2" />
                    <XAxis dataKey="state" tick={{ fontSize: 12 }} interval={0} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} unit="%" />
                    <Tooltip formatter={(v) => `${v}%`} />
                    <Legend wrapperStyle={{ fontSize: 13 }} />
                    {PCT_METRICS.map((m, i) => (
                        <Bar key={m.key} dataKey={m.key} name={m.label} fill={FILLS[i]} radius={[3, 3, 0, 0]} />
                    ))}
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}

export default CompareChart