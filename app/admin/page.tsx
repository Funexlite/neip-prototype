'use client';

import { useCallback, useEffect, useState, type SubmitEvent } from 'react';
import { api } from '../../lib/api';
import type { UploadRecord, UploadResult } from '../../lib/types';

export default function Admin() {
    const [token, setToken] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const [busy, setBusy] = useState(false);
    const [result, setResult] = useState<UploadResult | null>(null);
    const [message, setMessage] = useState('');
    const [history, setHistory] = useState<UploadRecord[] | null>(null);

    // The token lives in sessionStorage only
    useEffect(() => {
        try { setToken(sessionStorage.getItem('neip_admin_token') || ''); } catch {  }
    }, []);

    const loadHistory = useCallback(async (t: string) => {
        if (!t) return;
        const res = await api('/api/admin/uploads', { token: t });
        if (res.ok) { setHistory(res.body); setMessage(''); }
        else if (res.status === 401) { setHistory(null); setMessage('The admin token was not accepted.'); }
        else setMessage(res.body.error || 'Could not load upload history.');
    }, []);

    const saveToken = (value: string) => {
        setToken(value);
        try { sessionStorage.setItem('neip_admin_token', value); } catch { /* ignore */ }
    };

    async function submit(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!file) return;
        setBusy(true); setResult(null); setMessage('');
        const form = new FormData();
        form.append('file', file);
        try {
            const res = await api('/api/admin/upload', { method: 'POST', body: form, token });
            if (res.status === 401) setMessage('The admin token was not accepted.');
            else if (res.status === 503) setMessage(res.body.error);
            else if (!res.body.errors && !res.ok) setMessage(res.body.error || 'Upload failed.');
            else setResult(res.body);
            if (res.ok) loadHistory(token);
        } catch {
            setMessage('Could not reach the API. Check that the backend is running.');
        } finally {
            setBusy(false);
        }
    }

    return (
        <>
            <section className="intro">
                <h1>Upload datasets</h1>
                <p>
                    Upload an .xlsx or .csv file containing state indicators, demo projects, or both (one sheet each).
                    The whole file is checked first. If any row fails, nothing is imported.
                </p>
            </section>

            <section className="panel">
                <form onSubmit={submit} className="upload-form">
                    <div className="field">
                        <label htmlFor="token">Admin token</label>
                        <input id="token" type="password" autoComplete="off" value={token}
                            onChange={(e) => saveToken(e.target.value)} />
                    </div>
                    <div className="field">
                        <label htmlFor="file">Dataset file</label>
                        <input id="file" type="file" accept=".xlsx,.csv" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
                    </div>
                    <div className="actions">
                        <button type="submit" className="btn" disabled={busy || !file || !token}>
                            {busy ? 'Checking and importing…' : 'Upload dataset'}
                        </button>
                        <button type="button" className="btn secondary" onClick={() => loadHistory(token)} disabled={!token}>
                            Show upload history
                        </button>
                    </div>
                </form>
                <p className="hint">
                    Required indicator columns: state, state_code, latitude, longitude, population_millions, electricity_access_pct,
                    grid_reliability_pct, clean_cooking_pct, mini_grid_sites, solar_facility_projects, avg_tariff_ngn_kwh,
                    reporting_year, data_status. The supplied workbook’s “_synthetic” column names are accepted as they are.
                </p>
            </section>

            {message && <div className="notice error" role="alert">{message}</div>}

            {result?.ok && (
                <div className="notice success" role="status">
                    <strong>Import complete.</strong>
                    <ul>
                        {result.imported.map((i) => <li key={i.sheet}>{i.rows} {i.type} rows from “{i.sheet}”</li>)}
                    </ul>
                    {result.skipped?.length > 0 && <p>Ignored sheets without data tables: {result.skipped.join(', ')}.</p>}
                </div>
            )}

            {result && !result.ok && (
                <section className="panel" role="alert">
                    <h2>Nothing was imported: {result.errors.length} problem{result.errors.length === 1 ? '' : 's'} found</h2>
                    <p className="hint">Fix these rows in your file and upload it again.</p>
                    <div className="table-scroll" tabIndex={0}>
                        <table>
                            <thead><tr><th>Sheet</th><th>Row</th><th>Field</th><th>Problem</th></tr></thead>
                            <tbody>
                                {result.errors.slice(0, 200).map((er, i) => (
                                    <tr key={i}><td>{er.sheet}</td><td>{er.row}</td><td>{er.field}</td><td>{er.message}</td></tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {result.errors.length > 200 && <p className="hint">Showing the first 200 problems.</p>}
                </section>
            )}

            {history && (
                <section className="panel">
                    <h2>Recent uploads</h2>
                    {history.length === 0 ? <p className="empty">No uploads yet.</p> : (
                        <div className="table-scroll" tabIndex={0}>
                            <table>
                                <thead><tr><th>When</th><th>File</th><th>Type</th><th>Rows</th></tr></thead>
                                <tbody>
                                    {history.map((h) => (
                                        <tr key={h.id}>
                                            <td>{new Date(h.uploaded_at).toLocaleString('en-NG')}</td>
                                            <td>{h.filename}</td><td>{h.dataset_type}</td><td>{h.rows_imported}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            )}
        </>
    );
}
