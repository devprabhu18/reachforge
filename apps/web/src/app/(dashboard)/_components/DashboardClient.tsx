'use client';

import { useEffect, useState } from 'react';
import { Megaphone, FileText, Send, Users } from 'lucide-react';
import { campaignsApi, outreachApi, prospectsApi, templatesApi, healthApi } from '@/lib/api';
import type { Campaign, Outreach, ServiceHealth } from '@/lib/types';
import { KpiCard } from '@/components/ui/KpiCard';
import { ServiceBadge } from '@/components/ui/ServiceBadge';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { timeAgo } from '@/lib/utils';

interface ServiceInfo {
  name: string;
  port: number;
  key: 'prospects' | 'campaigns' | 'templates' | 'outreach';
  status: ServiceHealth;
  latencyMs?: number;
}

const SERVICE_LIST: ServiceInfo[] = [
  { name: 'Prospect Service', port: 3001, key: 'prospects', status: 'unknown' },
  { name: 'Campaign Service', port: 3002, key: 'campaigns', status: 'unknown' },
  { name: 'Template Service', port: 3003, key: 'templates', status: 'unknown' },
  { name: 'Outreach Service', port: 3004, key: 'outreach', status: 'unknown' },
];

export function DashboardClient() {
  const [loading, setLoading] = useState(true);
  const [counts, setCounts] = useState({ prospects: 0, campaigns: 0, templates: 0, outreach: 0 });
  const [recentOutreach, setRecentOutreach] = useState<Outreach[]>([]);
  const [recentCampaigns, setRecentCampaigns] = useState<Campaign[]>([]);
  const [services, setServices] = useState<ServiceInfo[]>(SERVICE_LIST);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const [prospectsRes, campaignsRes, templatesRes, outreachRes] = await Promise.all([
        prospectsApi.list(),
        campaignsApi.list(),
        templatesApi.list(),
        outreachApi.list(),
      ]);

      if (prospectsRes.ok) setCounts((c) => ({ ...c, prospects: prospectsRes.data.length }));
      if (campaignsRes.ok) {
        setCounts((c) => ({
          ...c,
          campaigns: campaignsRes.data.filter((cam) => cam.status === 'ACTIVE').length,
        }));
        setRecentCampaigns(campaignsRes.data.slice(0, 5));
      }
      if (templatesRes.ok) setCounts((c) => ({ ...c, templates: templatesRes.data.length }));
      if (outreachRes.ok) {
        setCounts((c) => ({
          ...c,
          outreach: outreachRes.data.filter((o) => o.status === 'SENT').length,
        }));
        setRecentOutreach(outreachRes.data.slice(0, 6));
      }
      setLoading(false);

      // Check health in parallel, update each service as results arrive
      await Promise.all(
        SERVICE_LIST.map(async (svc) => {
          const result = await healthApi.check(svc.key);
          setServices((prev) =>
            prev.map((s) =>
              s.key === svc.key
                ? { ...s, status: result.status as ServiceHealth, latencyMs: result.latencyMs }
                : s,
            ),
          );
        }),
      );
    }
    void load();
  }, []);

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">ReachForge overview — live data from all services.</p>
      </div>

      <section className="mb-8">
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-400">Overview</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard
            title="Total Prospects"
            value={counts.prospects}
            description="All prospects in system"
            icon={Users}
            loading={loading}
          />
          <KpiCard
            title="Active Campaigns"
            value={counts.campaigns}
            description="Currently running"
            icon={Megaphone}
            loading={loading}
          />
          <KpiCard
            title="Email Templates"
            value={counts.templates}
            description="Available templates"
            icon={FileText}
            loading={loading}
          />
          <KpiCard
            title="Outreach Sent"
            value={counts.outreach}
            description="Emails delivered"
            icon={Send}
            loading={loading}
          />
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-sm font-semibold text-slate-700">Recent Outreach</h2>
          {loading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-10 animate-pulse rounded-lg bg-slate-100" />
              ))}
            </div>
          ) : recentOutreach.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="mb-3 rounded-full bg-slate-100 p-3">
                <Send className="h-5 w-5 text-slate-400" />
              </div>
              <p className="text-sm text-slate-500">No outreach sent yet</p>
              <p className="mt-1 text-xs text-slate-400">Launch a campaign to see activity here.</p>
            </div>
          ) : (
            <div className="space-y-1">
              {recentOutreach.map((o) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between rounded-lg px-3 py-2 hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-700">{o.recipient}</p>
                    <p className="truncate text-xs text-slate-400">{o.subject}</p>
                  </div>
                  <div className="ml-3 flex shrink-0 items-center gap-2">
                    <StatusBadge status={o.status} />
                    <span className="text-xs text-slate-400">{timeAgo(o.createdAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-sm font-semibold text-slate-700">Recent Campaigns</h2>
          {loading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-10 animate-pulse rounded-lg bg-slate-100" />
              ))}
            </div>
          ) : recentCampaigns.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="mb-3 rounded-full bg-slate-100 p-3">
                <Megaphone className="h-5 w-5 text-slate-400" />
              </div>
              <p className="text-sm text-slate-500">No campaigns yet</p>
              <p className="mt-1 text-xs text-slate-400">
                Create your first campaign to see performance data.
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {recentCampaigns.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-lg px-3 py-2 hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-700">{c.name}</p>
                    <p className="text-xs text-slate-400">{c.prospectIds.length} prospects</p>
                  </div>
                  <div className="ml-3 flex shrink-0 items-center gap-2">
                    <StatusBadge status={c.status} />
                    <span className="text-xs text-slate-400">{timeAgo(c.createdAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold text-slate-700">Service Status</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((s) => (
            <ServiceBadge
              key={s.name}
              name={s.name}
              port={s.port}
              status={s.status}
              latencyMs={s.latencyMs}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
