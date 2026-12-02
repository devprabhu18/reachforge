'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus, X, ChevronDown } from 'lucide-react';
import { prospectsApi } from '@/lib/api';
import type { Prospect, ProspectStatus } from '@/lib/types';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { timeAgo } from '@/lib/utils';

const STATUSES: ProspectStatus[] = ['NEW', 'CONTACTED', 'QUALIFIED', 'UNQUALIFIED', 'CONVERTED'];

function StatusSelect({
  id,
  current,
  onChange,
}: {
  id: string;
  current: ProspectStatus;
  onChange: (id: string, status: ProspectStatus) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1"
      >
        <StatusBadge status={current} />
        <ChevronDown className="h-3 w-3 text-slate-400" />
      </button>
      {open && (
        <div className="absolute left-0 top-7 z-10 w-40 rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
          {STATUSES.map((s) => (
            <button
              key={s}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-slate-50"
              onClick={() => {
                onChange(id, s);
                setOpen(false);
              }}
            >
              <StatusBadge status={s} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProspectsClient() {
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    email: '',
    firstName: '',
    lastName: '',
    company: '',
    phone: '',
    source: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await prospectsApi.list();
    if (res.ok) {
      setProspects(res.data);
    } else {
      setError(res.error);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    const res = await prospectsApi.create({
      email: form.email,
      firstName: form.firstName,
      lastName: form.lastName,
      company: form.company || undefined,
      phone: form.phone || undefined,
      source: form.source || undefined,
    });
    setSubmitting(false);
    if (res.ok) {
      setProspects((prev) => [res.data, ...prev]);
      setForm({ email: '', firstName: '', lastName: '', company: '', phone: '', source: '' });
      setShowForm(false);
    } else {
      setFormError(res.error);
    }
  }

  async function handleStatusChange(id: string, status: ProspectStatus) {
    const res = await prospectsApi.update(id, { status });
    if (res.ok) {
      setProspects((prev) => prev.map((p) => (p.id === id ? res.data : p)));
    }
  }

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Prospects</h1>
          <p className="mt-1 text-sm text-slate-500">
            {loading ? 'Loading…' : `${prospects.length} prospect${prospects.length !== 1 ? 's' : ''}`}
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
          {showForm ? 'Cancel' : 'Add Prospect'}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="mb-6 rounded-xl border border-brand-200 bg-brand-50 p-5"
        >
          <h2 className="mb-4 text-sm font-semibold text-slate-700">New Prospect</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { key: 'firstName', label: 'First Name', required: true },
              { key: 'lastName', label: 'Last Name', required: true },
              { key: 'email', label: 'Email', required: true, type: 'email' },
              { key: 'company', label: 'Company' },
              { key: 'phone', label: 'Phone' },
              { key: 'source', label: 'Source' },
            ].map(({ key, label, required, type }) => (
              <div key={key}>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  {label}
                  {required && <span className="ml-0.5 text-red-500">*</span>}
                </label>
                <input
                  type={type ?? 'text'}
                  required={required}
                  value={form[key as keyof typeof form]}
                  onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                  className="w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-none"
                />
              </div>
            ))}
          </div>
          {formError && <p className="mt-3 text-xs text-red-600">{formError}</p>}
          <div className="mt-4 flex gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {submitting ? 'Creating…' : 'Create Prospect'}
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
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded-lg bg-slate-100" />
            ))}
          </div>
        ) : prospects.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <p className="text-sm font-medium text-slate-500">No prospects yet</p>
            <p className="mt-1 text-xs text-slate-400">Add your first prospect with the button above.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left">
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Name
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Email
                </th>
                <th className="hidden px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-400 md:table-cell">
                  Company
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Status
                </th>
                <th className="hidden px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-400 lg:table-cell">
                  Added
                </th>
              </tr>
            </thead>
            <tbody>
              {prospects.map((p, idx) => (
                <tr
                  key={p.id}
                  className={`${idx < prospects.length - 1 ? 'border-b border-slate-100' : ''} hover:bg-slate-50`}
                >
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {p.firstName} {p.lastName}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{p.email}</td>
                  <td className="hidden px-4 py-3 text-slate-500 md:table-cell">
                    {p.company || '—'}
                  </td>
                  <td className="px-4 py-3">
                    <StatusSelect id={p.id} current={p.status} onChange={handleStatusChange} />
                  </td>
                  <td className="hidden px-4 py-3 text-slate-400 lg:table-cell">
                    {timeAgo(p.createdAt)}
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
