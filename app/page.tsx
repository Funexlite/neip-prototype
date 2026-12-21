'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';
import { getJson } from '../lib/api';
import { METRICS, colorFor, formatValue } from '../lib/metrics';
import type { Indicator, IndicatorsResponse, MetricKey, ProjectCollection, Summary } from '../lib/types';
import RankingChart from '../components/RankingChart';
import CompareChart from '../components/CompareChart';

// Leaflet touches `window`, so the map is client-only.
const StateMap = dynamic(() => import('../components/StateMap'), {
  ssr: false,
  loading: () => <div className="map-shell map-loading">Loading map…</div>,
});

type SortKey = 'state' | 'electricity_access_pct' | 'grid_reliability_pct' | 'clean_cooking_pct' |
  'avg_tariff_ngn_kwh' | 'mini_grid_sites' | 'population_millions';

const COLUMNS: [SortKey, string][] = [
  ['state', 'State'],
  ['electricity_access_pct', 'Access %'],
  ['grid_reliability_pct', 'Grid reliability %'],
  ['clean_cooking_pct', 'Clean cooking %'],
  ['avg_tariff_ngn_kwh', 'Tariff ₦/kWh'],
  ['mini_grid_sites', 'Mini-grids'],
  ['population_millions', 'Pop. (M, invented)'],
];

const DEFAULT_SELECTION = ['NG-24', 'NG-19', 'NG-32', 'NG-08']; // Lagos, Kano, Rivers, Borno
const MAX_SELECTED = 8;

export default function Dashboard() {
  const [indicators, setIndicators] = useState<IndicatorsResponse | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [projects, setProjects] = useState<ProjectCollection | null>(null);
  const [years, setYears] = useState<number[]>([]);
  const [year, setYear] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [metricKey, setMetricKey] = useState<MetricKey>('electricity_access_pct');
  const [selected, setSelected] = useState<string[]>([]);
  const [showProjects, setShowProjects] = useState(false);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({ key: 'state', dir: 'asc' });

  // Load the list of years and the project layer once.
  useEffect(() => {
    (async () => {
      try {
        const [ys, proj] = await Promise.all([getJson<number[]>('/api/years'), getJson<ProjectCollection>('/api/projects.geojson')]);
        if (!ys.length) {
          setError('No indicator data has been loaded yet');
          return;
        }
        setYears(ys);
        setProjects(proj);
        setYear(ys[0]);
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      }
    })();
  }, []);

  // (Re)load indicators and the summary whenever the reporting year changes.
  useEffect(() => {
    if (year === null) return;
    (async () => {
      try {
        const [ind, sum] = await Promise.all([
          getJson<IndicatorsResponse>(`/api/indicators?year=${year}`),
          getJson<Summary>(`/api/summary?year=${year}`),
        ]);
        setIndicators(ind);
        setSummary(sum);
        const codes = new Set(ind.data.map((d) => d.state_code));
        setSelected((cur) => {
          const kept = cur.filter((c) => codes.has(c));
          return kept.length ? kept : DEFAULT_SELECTION.filter((c) => codes.has(c));
        });
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      }
    })();
  }, [year]);

  const metric = METRICS.find((m) => m.key === metricKey) ?? METRICS[0];

  const toggle = (code: string) =>
    setSelected((cur) =>
      cur.includes(code) ? cur.filter((c) => c !== code) : cur.length >= MAX_SELECTED ? cur : [...cur, code]
    );

  const rows = useMemo(() => {
    if (!indicators) return [];
    const q = query.trim().toLowerCase();
    const filtered = indicators.data.filter((d) => !q || d.state.toLowerCase().includes(q));
    const dir = sort.dir === 'asc' ? 1 : -1;
    return filtered.sort((a, b) => {
      const av = a[sort.key];
      const bv = b[sort.key];
      return (typeof av === 'string' && typeof bv === 'string' ? av.localeCompare(bv) : Number(av) - Number(bv)) * dir;
    });
  }, [indicators, query, sort]);

  if (error) {
    return (
      <div className="notice error" role="alert">
        <strong>The dashboard could not load data.</strong> {error}. Check that the API is running and that the database has been seeded.
      </div>
    );
  }
  if (!indicators || !summary) return <p className="loading">Loading indicators…</p>;

  const selectedData = selected
    .map((c) => indicators.data.find((d) => d.state_code === c))
    .filter((d): d is Indicator => Boolean(d));
  // Summary figures follow the selected indicator.
  const key = metric.key;
  const valid = indicators.data.filter((d) => d[key] !== null && d[key] !== undefined);
  const popTotal = valid.reduce((sum, d) => sum + d.population_millions, 0);
  const round1 = (n: number) => Math.round(n * 10) / 10;
  const simpleAvg = valid.length ? round1(valid.reduce((sum, d) => sum + d[key], 0) / valid.length) : null;
  const weightedAvg = popTotal > 0
    ? round1(valid.reduce((sum, d) => sum + d[key] * d.population_millions, 0) / popTotal)
    : null;
  const highest = valid.reduce<Indicator | null>((best, d) => (!best || d[key] > best[key] ? d : best), null);
  const lowest = valid.reduce<Indicator | null>((best, d) => (!best || d[key] < best[key] ? d : best), null);
  const tiedHigh = highest ? valid.filter((d) => d[key] === highest[key]).length - 1 : 0;
  const tiedLow = lowest ? valid.filter((d) => d[key] === lowest[key]).length - 1 : 0;
  const label = metric.label.toLowerCase();

  const sortBy = (key: SortKey) =>
    setSort((s) => ({ key, dir: s.key === key && s.dir === 'asc' ? 'desc' : 'asc' }));
  const ariaSort = (key: SortKey): 'ascending' | 'descending' | 'none' =>
    sort.key === key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none';

  return (
    <>
      <section className="intro">
        <h1>Electricity access across Nigerian states, {indicators.year}</h1>
        <p>
          Compare {summary.states} areas (the states and the FCT) on access, grid reliability, clean cooking and tariffs.
          Pick an indicator, then click states on the map or in the ranking to compare them.
        </p>
      </section>

      <section className="kpis" aria-label="National summary">
        <div className="kpi">
          <span className="kpi-label">{metric.label}, weighted by invented population</span>
          <span className="kpi-value">{formatValue(weightedAvg, metric)}</span>
        </div>
        <div className="kpi">
          <span className="kpi-label">Average of states</span>
          <span className="kpi-value">{formatValue(simpleAvg, metric)}</span>
        </div>
        <div className="kpi">
          <span className="kpi-label">Highest {label}</span>
          <span className="kpi-value">
            {highest?.state} <small>{formatValue(highest?.[key], metric)}{tiedHigh > 0 ? ` · +${tiedHigh} tied` : ''}</small>
          </span>
        </div>
        <div className="kpi">
          <span className="kpi-label">Lowest {label}</span>
          <span className="kpi-value">
            {lowest?.state} <small>{formatValue(lowest?.[key], metric)}{tiedLow > 0 ? ` · +${tiedLow} tied` : ''}</small>
          </span>
        </div>
        <div className="kpi">
          <span className="kpi-label">Mini-grid sites</span>
          <span className="kpi-value">{summary.mini_grid_sites?.toLocaleString()}</span>
        </div>
      </section>

      <section className="controls" aria-label="Map and chart controls">
        <div className="field">
          <label htmlFor="year">Reporting year</label>
          <select id="year" value={year ?? ''} onChange={(e) => setYear(Number(e.target.value))}>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="metric">Indicator</label>
          <select
            id="metric"
            value={metricKey}
            onChange={(e) => {
              const selectedMetric = METRICS.find((m) => m.key === e.target.value);
              if (selectedMetric) setMetricKey(selectedMetric.key);
            }}
          >
            {METRICS.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}
          </select>
        </div>
        <label className="check">
          <input type="checkbox" checked={showProjects} onChange={(e) => setShowProjects(e.target.checked)} />
          Show demo projects on the map
        </label>
      </section>

      <div className="grid-main">
        <section className="panel map-panel" aria-labelledby="map-h">
          <h2 id="map-h">Map: {metric.label.toLowerCase()}</h2>
          <StateMap
            data={indicators.data}
            metric={metric}
            selected={selected}
            onToggle={toggle}
            projects={projects}
            showProjects={showProjects}
          />
        </section>

        <section className="panel" aria-labelledby="rank-h">
          <h2 id="rank-h">Ranking: {metric.label.toLowerCase()}</h2>
          <p className="hint">Outlined bars are selected. Click a bar to add or remove a state.</p>
          <RankingChart data={indicators.data} metric={metric} selected={selected} onToggle={toggle} />
        </section>
      </div>

      <section className="panel" aria-labelledby="cmp-h">
        <div className="panel-head">
          <h2 id="cmp-h">Compare selected states</h2>
          {selected.length > 0 && <button className="link-btn" onClick={() => setSelected([])}>Clear selection</button>}
        </div>
        {selectedData.length === 0 ? (
          <p className="empty">No states selected. Click states on the map or in the ranking to compare them (up to {MAX_SELECTED}).</p>
        ) : (
          <>
            <div className="chips">
              {selectedData.map((s) => (
                <button key={s.state_code} className="chip" onClick={() => toggle(s.state_code)}
                  aria-label={`Remove ${s.state} from comparison`}>
                  <span className="dot" style={{ background: colorFor(s[metric.key], metric) }} />
                  {s.state} <span aria-hidden="true">×</span>
                </button>
              ))}
            </div>
            <CompareChart data={selectedData} />
          </>
        )}
      </section>

      <section className="panel" aria-labelledby="tbl-h">
        <div className="panel-head">
          <h2 id="tbl-h">All states</h2>
          <div className="field inline">
            <label htmlFor="q">Search</label>
            <input id="q" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="State name" />
          </div>
        </div>
        <div className="table-scroll" tabIndex={0}>
          <table>
            <thead>
              <tr>
                {COLUMNS.map(([k, label]) => (
                  <th key={k} aria-sort={ariaSort(k)}>
                    <button onClick={() => sortBy(k)}>{label}</button>
                  </th>
                ))}
                <th>Data status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((d) => (
                <tr key={d.state_code} className={selected.includes(d.state_code) ? 'is-selected' : ''}>
                  <td><button className="row-btn" onClick={() => toggle(d.state_code)}>{d.state}</button></td>
                  <td>{d.electricity_access_pct}</td>
                  <td>{d.grid_reliability_pct}</td>
                  <td>{d.clean_cooking_pct}</td>
                  <td>{d.avg_tariff_ngn_kwh}</td>
                  <td>{d.mini_grid_sites}</td>
                  <td>{d.population_millions}</td>
                  <td className="status">{d.data_status}</td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={8} className="empty">No state matches “{query}”.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel about" aria-labelledby="about-h">
        <h2 id="about-h">About this data</h2>
        <p className="hint">
          Every value in this prototype is synthetic. These notes come from the data dictionary supplied with the dataset.
          {summary.data_status?.length > 0 && <> Data status in this dataset: <strong>{summary.data_status.join('; ')}</strong>.</>}
        </p>
        <ul>
          <li><strong>State codes</strong> are demo identifiers, not official government codes.</li>
          <li><strong>Map positions</strong> are approximate reference points for plotting, not boundaries.</li>
          <li><strong>Population</strong> values are invented. Do not cite them as Nigerian population estimates. Circle size on the map and the weighted access figure both use them.</li>
          <li><strong>Electricity access and clean cooking</strong> are illustrative indicators. <strong>Grid reliability</strong> is not measured outage data.</li>
          <li><strong>Mini-grid and solar facility counts</strong> are invented. They are not an inventory of real projects or verified installations.</li>
          <li><strong>Tariffs</strong> are invented and are not current tariffs.</li>
          <li><strong>Reporting year</strong> is a label set to 2025 for consistent prototype filtering.</li>
        </ul>
      </section>
    </>
  );
}
