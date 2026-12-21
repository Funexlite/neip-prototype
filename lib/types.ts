export type MetricKey =
    | 'electricity_access_pct'
    | 'grid_reliability_pct'
    | 'clean_cooking_pct'
    | 'avg_tariff_ngn_kwh';

export interface Metric {
    key: MetricKey;
    label: string;
    unit: string;
    min: number;
    max: number;
}

// one state's indicators for one reporting year (GET /api/indicators)
export interface Indicator {
    state_code: string;
    state: string;
    latitude: number;
    longitude: number;
    reporting_year: number;
    population_millions: number;
    electricity_access_pct: number;
    grid_reliability_pct: number;
    clean_cooking_pct: number;
    mini_grid_sites: number;
    solar_facility_projects: number;
    avg_tariff_ngn_kwh: number;
    data_status: string;
}

export interface IndicatorsResponse {
    year: number;
    data: Indicator[];
}

export interface StateExtreme {
    state: string;
    value: number;
}

export interface Summary {
    year: number;
    states: number;
    simple_avg_access: number;
    population_weighted_access: number;
    avg_grid_reliability: number;
    avg_clean_cooking: number;
    mini_grid_sites: number;
    solar_facility_projects: number;
    highest: StateExtreme | null;
    lowest: StateExtreme | null;
    projects_by_status: { status: string; count: number; capacity_kw: number }[];
    data_status: string[];
}

export interface ProjectProperties {
    project_id: string;
    project_name: string;
    state: string;
    project_type: string;
    status: string;
    capacity_kw: number;
    beneficiaries_estimate: number;
    commissioning_year: number | null;
    data_status: string;
}

export interface ProjectCollection {
    type: 'FeatureCollection';
    features: {
        type: 'Feature';
        geometry: { type: 'Point'; coordinates: [number, number] }; // [lng, lat]
        properties: ProjectProperties;
    }[];
}

export interface UploadError {
    sheet: string;
    row: number;
    field: string;
    message: string;
}

export interface UploadResult {
    ok: boolean;
    imported: { type: string; sheet: string; rows: number }[];
    skipped: string[];
    errors: UploadError[];
}

export interface UploadRecord {
    id: number;
    filename: string;
    dataset_type: string;
    rows_imported: number;
    uploaded_at: string;
}
