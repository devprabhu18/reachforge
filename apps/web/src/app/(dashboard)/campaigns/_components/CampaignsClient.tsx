'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus, X, Rocket } from 'lucide-react';
import { campaignsApi, templatesApi, prospectsApi } from '@/lib/api';
import type { Campaign, Prospect, Template } from '@/lib/types';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { timeAgo, truncate } from '@/lib/utils';

function LaunchButton({
  id,
  onLaunched,
}: {
  id: string;
  onLaunched: (id: string) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [firstName, setFirstName] = useState('there');
  const [company, setCompany] = useState('your company');

  if (!confirming) {
    return (
      <button
        onClick={() => setConfirming(true)}
        className="flex items-center gap-1.5 rounded-md bg-brand-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-brand-700"
      >
        <Rocket className="h-3 w-3" />
        Launch
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
      <p className="text-xs font-medium text-slate-700">Template variables</p>
      <div className="flex gap-2">
        <div className="flex flex-col gap-1">
          <label className="text-xs text-slate-500">First name</label>
          <input
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            className="w-28 rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-900 focus:border-brand-500 focus:outline-none"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-slate-500">Company</label>
          <input
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            className="w-36 rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-900 focus:border-brand-500 focus:outline-none"
          />
        </div>
      </div>
      {err && <span className="text-xs text-red-600">{err}</span>}
      <div className="flex items-center gap-1.5">
        <button
          disabled={loading}
          onClick={() => { setConfirming(false); setErr(null); }}
          className="rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-600 hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          disabled={loading || !firstName.trim() || !company.trim()}
          onClick={async () => {
            setLoading(true);
            setErr(null);
            const res = await campaignsApi.launch(id, { firstName: firstName.trim(), company: company.trim() });
            setLoading(false);
            setConfirming(false);
            if (res.ok) {
              onLaunched(id);
            } else {
              setErr(res.error);
            }
          }}
          className="rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {loading ? 'Launching…' : 'Confirm launch'}
        </button>
      </div>
    </div>
  );
}

export function CampaignsClient() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: '',
    templateId: '',
    selectedProspectIds: [] as string[],
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [cRes, tRes, pRes] = await Promise.all([
      campaignsApi.list(),
      templatesApi.list(),
      prospectsApi.list(),
    ]);
    if (cRes.ok) setCampaigns(cRes.data);
    else setError(cRes.error);
    if (tRes.ok) setTemplates(tRes.data);
    if (pRes.ok) setProspects(pRes.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    const res = await campaignsApi.create({
      name: form.name,
      templateId: form.templateId,
      ...(form.selectedProspectIds.length > 0 && { prospectIds: form.selectedProspectIds }),
    });
    setSubmitting(false);
    if (res.ok) {
      setCampaigns((prev) => [res.data, ...prev]);
      setForm({ name: '', templateId: '', selectedProspectIds: [] });
      setShowForm(false);
    } else {
      setFormError(res.error);
    }
  }

  function toggleProspect(id: string) {
    setForm((f) => ({
      ...f,
      selectedProspectIds: f.selectedProspectIds.includes(id)
        ? f.selectedProspectIds.filter((p) => p !== id)
        : [...f.selectedProspectIds, id],
    }));
  }

  function handleLaunched(id: string) {
    setCampaigns((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status: 'ACTIVE' as const } : c)),
    );
  }

  const templateMap = Object.fromEntries(templates.map((t) => [t.id, t]));

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Campaigns</h1>
          <p className="mt-1 text-sm text-slate-500">
            {loading ? 'Loading…' : `${campaigns.length} campaign${campaigns.length !== 1 ? 's' : ''}`}
          </p>
        </div>
        <button
          onClick={() => {
            setShowForm((v) => !v);
            setFormError(null);
          }}
          className="flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showForm ? 'Cancel' : 'New Campaign'}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="mb-6 rounded-xl border border-brand-200 bg-brand-50 p-5"
        >
          <h2 className="mb-4 text-sm font-semibold text-slate-700">New Campaign</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Template <span className="text-red-500">*</span>
              </label>
              {templates.length === 0 ? (
                <p className="mt-1 text-xs text-amber-600">
                  No templates available. Create a template first.
                </p>
              ) : (
                <select
                  required
                  value={form.templateId}
                  onChange={(e) => setForm((f) => ({ ...f, templateId: e.target.value }))}
                  className="w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-none"
                >
                  <option value="">Select a template…</option>
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Prospects{' '}
                <span className="font-normal text-slate-400">
                  ({form.selectedProspectIds.length} selected)
                </span>
              </label>
              {prospects.length === 0 ? (
                <p className="text-xs text-amber-600">No prospects found.</p>
              ) : (
                <div className="max-h-40 overflow-y-auto rounded-md border border-slate-200 bg-white">
                  {prospects.map((p) => (
                    <label
                      key={p.id}
                      className="flex cursor-pointer items-center gap-2 border-b border-slate-100 px-3 py-2 last:border-0 hover:bg-slate-50"
                    >
                      <input
                        type="checkbox"
                        checked={form.selectedProspectIds.includes(p.id)}
                        onChange={() => toggleProspect(p.id)}
                        className="h-3.5 w-3.5 accent-brand-600"
                      />
                      <span className="text-sm text-slate-900">
                        {p.firstName} {p.lastName}
                      </span>
                      <span className="ml-auto text-xs text-slate-400">{p.email}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>
          {formError && <p className="mt-3 text-xs text-red-600">{formError}</p>}
          <div className="mt-4">
            <button
              type="submit"
              disabled={submitting || templates.length === 0}
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {submitting ? 'Creating…' : 'Create Campaign'}
            </button>
          </div>
        </form>
      )}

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
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded-lg bg-slate-100" />
            ))}
          </div>
        ) : campaigns.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <p className="text-sm font-medium text-slate-500">No campaigns yet</p>
            <p className="mt-1 text-xs text-slate-400">Create your first campaign above.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left">
                {['Name', 'Template', 'Prospects', 'Status', 'Created', 'Actions'].map((h) => (
                  <th
                    key={h}
                    className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-400"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {campaigns.map((c, idx) => (
                <tr
                  key={c.id}
                  className={`${idx < campaigns.length - 1 ? 'border-b border-slate-100' : ''} hover:bg-slate-50`}
                >
                  <td className="px-4 py-3 font-medium text-slate-900">{c.name}</td>
                  <td className="px-4 py-3 text-slate-500">
                    {templateMap[c.templateId]?.name ?? truncate(c.templateId, 12)}
                  </td>
                  <td className="px-4 py-3 text-slate-500">{c.prospectIds.length}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="px-4 py-3 text-slate-400">{timeAgo(c.createdAt)}</td>
                  <td className="px-4 py-3">
                    {c.status === 'DRAFT' && (
                      <LaunchButton id={c.id} onLaunched={handleLaunched} />
                    )}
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
