export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

interface ApiOptions extends RequestInit {
    token?: string;
}

export interface ApiResponse<T> {
    ok: boolean;
    status: number;
    body: T;
}

// The body type defaults to `any`
export async function api<T = any>(path: string, { token, ...options }: ApiOptions = {}): Promise<ApiResponse<T>> {
    const headers: Record<string, string> = { ...((options.headers as Record<string, string>) || {}) };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${API_URL}${path}`, { ...options, headers });
    const body = (await res.json().catch(() => ({}))) as T;
    return { ok: res.ok, status: res.status, body };
}

export async function getJson<T>(path: string): Promise<T> {
    const { ok, status, body } = await api<T & { error?: string }>(path);
    if (!ok) throw new Error(body.error || `Request failed (${status})`);
    return body;
}