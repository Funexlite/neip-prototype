'use client';

import { Bar, BarChart, Rectangle, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { colorFor, formatValue } from '../lib/metrics';
import type { Indicator, Metric } from '../lib/types';

interface RankingChartProps {
    data: Indicator[];
    metric: Metric;
    selected: string[];
    onToggle: (stateCode: string) => void;
}

export default function RankingChart({ data, metric, selected, onToggle }: RankingChartProps) {
    const sorted = [...data]
        .filter((d) => d[metric.key] !== null)
        .sort((a, b) => b[metric.key] - a[metric.key]);
    const height = sorted.length * 22 + 30;

    return (
        <div className="chart-scroll" tabIndex={0} aria-label={`Ranking of states by ${metric.label}`}>
            <div style={{ height, minWidth: 280 }}>
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={sorted} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }}
                        barCategoryGap={3}>
                        <XAxis type="number" domain={[metric.min, metric.max]} tick={{ fontSize: 12 }} />
                        <YAxis type="category" dataKey="state" width={92} tick={{ fontSize: 12 }} interval={0} />
                        <Tooltip
                            cursor={{ fill: 'rgba(21,35,31,0.06)' }}
                            formatter={(v) => [formatValue(Number(v), metric), metric.label]}
                        />
                        <Bar
                            dataKey={metric.key}
                            onClick={(d: { payload?: Indicator; state_code?: string }) =>
                                onToggle(d.payload?.state_code ?? d.state_code ?? '')}
                            cursor="pointer"
                            radius={[0, 3, 3, 0]}
                            shape={(props) => {
                                const indicator = props.payload as Indicator;
                                const isSelected = selected.includes(indicator.state_code);

                                return (
                                    <Rectangle
                                        {...props}
                                        fill={colorFor(indicator[metric.key], metric)}
                                        stroke={isSelected ? '#15231F' : 'none'}
                                        strokeWidth={isSelected ? 2 : 0}
                                    />
                                );
                            }}
                        />
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}
