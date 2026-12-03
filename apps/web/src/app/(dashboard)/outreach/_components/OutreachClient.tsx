'use client';

import { useState, useEffect, useCallback } from 'react';
import { RefreshCw } from 'lucide-react';
import { outreachApi } from '@/lib/api';
import type { Outreach, OutreachStatus } from '@/lib/types';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { timeAgo, truncate } from '@/lib/utils';

const STATUS_OPTIONS: Array<OutreachStatus | ''> = ['', 'PENDING', 'PROCESSING', 'SENT', 'FAILED'];

export function OutreachClient() {
  const [outreach, setOutreach] = useState<Outreach[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<{ campaignId: string; status: OutreachStatus | '' }>({
    campaignId: '',
    status: '',
  });
  const [pendingFilters, setPendingFilters] = useState(filters);

  const load = useCallback(
    async (f = filters) => {
      setLoading(true);
      setError(null);
      const res = await outreachApi.list({
        ...(f.campaignId ? { campaignId: f.campaignId } : {}),
        ...(f.status ? { status: f.status as OutreachStatus } : {}),
      });
      if (res.ok) setOutreach(res.data);
      else setError(res.error);
      setLoading(false);
    },
    [filters],
  );

  useEffect(() => {
    void load();
  }, [load]);

  function applyFilters(e: React.FormEvent) {
    e.preventDefault();
    setFilters(pendingFilters);
  }

  function resetFilters() {
    const reset = { campaignId: '', status: '' as const };
    setPendingFilters(reset);
    setFilters(reset);
  }

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Outreach</h1>
          <p className="mt-1 text-sm text-slate-500">
            {loading ? 'Loading…' : `${outreach.length} record${outreach.length !== 1 ? 's' : ''}`}
          </p>
        </div>
        <button
          onClick={() => void load()}
          className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <form
        onSubmit={applyFilters}
        className="mb-6 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-500">Status</label>
          <select
            value={pendingFilters.status}
            onChange={(e) =>
              setPendingFilters((f) => ({ ...f, status: e.target.value as OutreachStatus | '' }))
            }
            className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-brand-500 focus:outline-none"
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s || 'All statuses'}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-500">Campaign ID</label>
          <input
            type="text"
            value={pendingFilters.campaignId}
            onChange={(e) => setPendingFilters((f) => ({ ...f, campaignId: e.target.value.trim() }))}
            placeholder="Filter by campaign…"
            className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-brand-500 focus:outline-none"
          />
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            className="rounded-md bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
          >
            Apply
          </button>
          {(filters.campaignId || filters.status) && (
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50"
            >
              Reset
            </button>
          )}
        </div>
      </form>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}{' '}
          <button onClick={() => void load()} className="font-medium underline">
            Retry
          </button>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="space-y-px p-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded-lg bg-slate-100" />
            ))}
          </div>
        ) : outreach.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <p className="text-sm font-medium text-slate-500">No outreach records</p>
            <p className="mt-1 text-xs text-slate-400">
              {filters.status || filters.campaignId
                ? 'Try adjusting the filters above.'
                : 'Launch a campaign to generate outreach records.'}
            </p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left">
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Recipient
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Subject
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Status
                </th>
                <th className="hidden px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-400 md:table-cell">
                  Campaign
                </th>
                <th className="hidden px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-400 lg:table-cell">
                  Processed
                </th>
                <th className="hidden px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-400 lg:table-cell">
                  Created
                </th>
              </tr>
            </thead>
            <tbody>
              {outreach.map((o, idx) => (
                <tr
                  key={o.id}
                  className={`${idx < outreach.length - 1 ? 'border-b border-slate-100' : ''} hover:bg-slate-50`}
                >
                  <td className="px-4 py-3 font-medium text-slate-900">{o.recipient}</td>
                  <td className="px-4 py-3 text-slate-500">{truncate(o.subject, 50)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={o.status} />
                  </td>
                  <td className="hidden px-4 py-3 font-mono text-xs text-slate-400 md:table-cell">
                    {truncate(o.campaignId, 12)}
                  </td>
                  <td className="hidden px-4 py-3 text-slate-400 lg:table-cell">
                    {o.processedAt ? timeAgo(o.processedAt) : '—'}
                  </td>
                  <td className="hidden px-4 py-3 text-slate-400 lg:table-cell">
                    {timeAgo(o.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
