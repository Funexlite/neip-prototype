'use client';

import { MapContainer, TileLayer, CircleMarker, Popup, Tooltip } from 'react-leaflet';
import { colorFor, formatValue, METRICS, SCALE_GRADIENT } from '../lib/metrics';
import type { Indicator, Metric, ProjectCollection } from '../lib/types';

interface StateMapProps {
    data: Indicator[];
    metric: Metric;
    selected: string[];
    onToggle: (stateCode: string) => void;
    projects: ProjectCollection | null;
    showProjects: boolean;
}

export default function StateMap({ data, metric, selected, onToggle, projects, showProjects }: StateMapProps) {
    return (
        <div className="map-shell" role="region" aria-label="Map of Nigerian states coloured by the selected indicator">
            <MapContainer
                center={[9.1, 8.7]}
                zoom={6}
                minZoom={5}
                scrollWheelZoom={false}
                style={{ height: '100%', width: '100%' }}
            >
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                {data.map((s) => {
                    const isSel = selected.includes(s.state_code);
                    return (
                        <CircleMarker
                            key={s.state_code}
                            center={[s.latitude, s.longitude]}
                            radius={7 + Math.sqrt(s.population_millions) * 2.2}
                            pathOptions={{
                                color: isSel ? '#15231F' : '#FFFFFF',
                                weight: isSel ? 3 : 1.5,
                                fillColor: colorFor(s[metric.key], metric),
                                fillOpacity: 0.9,
                            }}
                            eventHandlers={{ click: () => onToggle(s.state_code) }}
                        >
                            <Tooltip direction="top" offset={[0, -6]}>
                                {s.state}: {formatValue(s[metric.key], metric)}
                            </Tooltip>
                            <Popup>
                                <div className="popup">
                                    <h3>{s.state}</h3>
                                    <dl>
                                        {METRICS.map((m) => (
                                            <div key={m.key}><dt>{m.label}</dt><dd>{formatValue(s[m.key], m)}</dd></div>
                                        ))}
                                        <div><dt>Mini-grid sites</dt><dd>{s.mini_grid_sites}</dd></div>
                                        <div><dt>Solar public-facility projects</dt><dd>{s.solar_facility_projects}</dd></div>
                                        <div><dt>Population (invented)</dt><dd>{s.population_millions} M</dd></div>
                                    </dl>
                                    <p className="popup-status">{s.data_status} · {s.reporting_year}</p>
                                </div>
                            </Popup>
                        </CircleMarker>
                    );
                })}
                {showProjects && projects?.features.map((f) => {
                    const p = f.properties;
                    const [lng, lat] = f.geometry.coordinates;
                    return (
                        <CircleMarker
                            key={p.project_id}
                            center={[lat, lng]}
                            radius={4}
                            pathOptions={{ color: '#15231F', weight: 1.5, fillColor: '#FFFFFF', fillOpacity: 1 }}
                        >
                            <Popup>
                                <div className="popup">
                                    <h3>{p.project_name}</h3>
                                    <dl>
                                        <div><dt>State</dt><dd>{p.state}</dd></div>
                                        <div><dt>Type</dt><dd>{p.project_type}</dd></div>
                                        <div><dt>Status</dt><dd>{p.status}</dd></div>
                                        <div><dt>Capacity</dt><dd>{p.capacity_kw} kW</dd></div>
                                        <div><dt>Beneficiaries (est.)</dt><dd>{p.beneficiaries_estimate?.toLocaleString()}</dd></div>
                                    </dl>
                                    <p className="popup-status">{p.data_status}</p>
                                </div>
                            </Popup>
                        </CircleMarker>
                    );
                })}
            </MapContainer>
            <div className="legend" aria-hidden="true">
                <span className="legend-title">{metric.label}</span>
                <div className="legend-bar" style={{ background: SCALE_GRADIENT }} />
                <div className="legend-ends"><span>{metric.min}{metric.unit.trim()}</span><span>{metric.max}{metric.unit.trim()}</span></div>
                <span className="legend-note">Circle size = population</span>
            </div>
        </div>
    );
}
