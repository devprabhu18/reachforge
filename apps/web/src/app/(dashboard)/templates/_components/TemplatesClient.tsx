'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus, X } from 'lucide-react';
import { templatesApi } from '@/lib/api';
import type { Template } from '@/lib/types';
import { timeAgo, truncate } from '@/lib/utils';

export function TemplatesClient() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  const [form, setForm] = useState({ name: '', subject: '', body: '' });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await templatesApi.list();
    if (res.ok) setTemplates(res.data);
    else setError(res.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    const res = await templatesApi.create(form);
    setSubmitting(false);
    if (res.ok) {
      setTemplates((prev) => [res.data, ...prev]);
      setForm({ name: '', subject: '', body: '' });
      setShowForm(false);
    } else {
      setFormError(res.error);
    }
  }

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Templates</h1>
          <p className="mt-1 text-sm text-slate-500">
            {loading ? 'Loading…' : `${templates.length} template${templates.length !== 1 ? 's' : ''}`}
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
          {showForm ? 'Cancel' : 'New Template'}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="mb-6 rounded-xl border border-brand-200 bg-brand-50 p-5"
        >
          <h2 className="mb-4 text-sm font-semibold text-slate-700">New Template</h2>
          <div className="space-y-3">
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
                  Subject <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.subject}
                  onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                  placeholder="Hi {{firstName}}, …"
                  className="w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Body <span className="text-red-500">*</span>
              </label>
              <textarea
                required
                rows={6}
                value={form.body}
                onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
                placeholder="Dear {{firstName}},&#10;&#10;…"
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 font-mono text-sm text-slate-900 focus:border-brand-500 focus:outline-none"
              />
              <p className="mt-1 text-xs text-slate-400">
                Use <code className="font-mono">{'{{variable}}'}</code> for template variables.
              </p>
            </div>
          </div>
          {formError && <p className="mt-3 text-xs text-red-600">{formError}</p>}
          <div className="mt-4">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {submitting ? 'Creating…' : 'Create Template'}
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
        ) : templates.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <p className="text-sm font-medium text-slate-500">No templates yet</p>
            <p className="mt-1 text-xs text-slate-400">Create your first template above.</p>
          </div>
        ) : (
          <div>
            {templates.map((t, idx) => (
              <div
                key={t.id}
                className={idx < templates.length - 1 ? 'border-b border-slate-100' : ''}
              >
                <button
                  className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-slate-50"
                  onClick={() => setExpanded((prev) => (prev === t.id ? null : t.id))}
                >
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900">{t.name}</p>
                    <p className="text-xs text-slate-400">{truncate(t.subject, 60)}</p>
                  </div>
                  <span className="ml-4 shrink-0 text-xs text-slate-400">{timeAgo(t.createdAt)}</span>
                </button>
                {expanded === t.id && (
                  <div className="border-t border-slate-100 bg-slate-50 px-4 py-3">
                    <p className="mb-1 text-xs font-medium text-slate-500">Subject</p>
                    <p className="mb-3 text-sm text-slate-700">{t.subject}</p>
                    <p className="mb-1 text-xs font-medium text-slate-500">Body</p>
                    <pre className="whitespace-pre-wrap rounded-md border border-slate-200 bg-white p-3 font-mono text-xs text-slate-700">
                      {t.body}
                    </pre>
                    <p className="mt-2 text-xs text-slate-400">ID: {t.id}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
