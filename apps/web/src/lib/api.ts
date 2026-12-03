import type { Campaign, Outreach, OutreachStatus, Prospect, Template } from './types';

const BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8080';

type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string };

async function req<T>(path: string, init?: RequestInit): Promise<ApiResult<T>> {
  try {
    const res = await fetch(`${BASE}${path}`, {
      headers: { 'Content-Type': 'application/json', ...init?.headers },
      ...init,
    });
    const json = (await res.json()) as { success: boolean; data?: T; error?: string };
    if (json.success && json.data !== undefined) return { ok: true, data: json.data };
    return { ok: false, error: json.error ?? `HTTP ${res.status}` };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Network error' };
  }
}

export const prospectsApi = {
  list: () => req<Prospect[]>('/api/v1/prospects/'),
  create: (data: {
    email: string;
    firstName: string;
    lastName: string;
    company?: string;
    phone?: string;
    source?: string;
  }) => req<Prospect>('/api/v1/prospects/', { method: 'POST', body: JSON.stringify(data) }),
  update: (
    id: string,
    data: Partial<Pick<Prospect, 'status' | 'email' | 'firstName' | 'lastName' | 'company' | 'phone' | 'source'>>,
  ) => req<Prospect>(`/api/v1/prospects/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
};

export const campaignsApi = {
  list: () => req<Campaign[]>('/api/v1/campaigns/'),
  create: (data: { name: string; templateId: string; prospectIds?: string[] }) =>
    req<Campaign>('/api/v1/campaigns/', { method: 'POST', body: JSON.stringify(data) }),
  launch: (id: string, variables?: Record<string, string>) =>
    req<{ campaignId: string; status: string; correlationId: string }>(
      `/api/v1/campaigns/${id}/launch`,
      { method: 'POST', body: JSON.stringify({ variables: variables ?? {} }) },
    ),
};

export const templatesApi = {
  list: () => req<Template[]>('/api/v1/templates/'),
  create: (data: { name: string; subject: string; body: string }) =>
    req<Template>('/api/v1/templates/', { method: 'POST', body: JSON.stringify(data) }),
};

export const outreachApi = {
  list: (params?: { campaignId?: string; status?: OutreachStatus }) => {
    const qs = new URLSearchParams(
      Object.entries(params ?? {}).filter(([, v]) => Boolean(v)) as [string, string][],
    ).toString();
    return req<Outreach[]>(`/api/v1/outreach/${qs ? `?${qs}` : ''}`);
  },
};

export const healthApi = {
  check: async (service: 'prospects' | 'campaigns' | 'templates' | 'outreach') => {
    const start = Date.now();
    try {
      const res = await fetch(`${BASE}/health/${service}`, {
        signal: AbortSignal.timeout(5000),
      });
      const json = (await res.json()) as { status?: string };
      const status = res.ok ? (json.status ?? 'healthy') : 'down';
      return { ok: res.ok, status, latencyMs: Date.now() - start };
    } catch {
      return { ok: false, status: 'down', latencyMs: Date.now() - start };
    }
  },
  checkReady: async (service: 'prospects' | 'campaigns' | 'templates' | 'outreach') => {
    try {
      const res = await fetch(`${BASE}/ready/${service}`, {
        signal: AbortSignal.timeout(5000),
      });
      const json = (await res.json()) as { status?: string };
      return { ready: res.ok, status: json.status };
    } catch {
      return { ready: false, status: undefined };
    }
  },
};
