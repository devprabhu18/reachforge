import { Users, Megaphone, FileText, Send } from 'lucide-react';
import { KpiCard } from '@/components/ui/KpiCard';
import { ServiceBadge } from '@/components/ui/ServiceBadge';

const kpiCards = [
  {
    title: 'Total Prospects',
    value: '—',
    description: 'No data yet',
    icon: Users,
  },
  {
    title: 'Active Campaigns',
    value: '—',
    description: 'No data yet',
    icon: Megaphone,
  },
  {
    title: 'Email Templates',
    value: '—',
    description: 'No data yet',
    icon: FileText,
  },
  {
    title: 'Outreach Sent',
    value: '—',
    description: 'No data yet',
    icon: Send,
  },
];

const services = [
  { name: 'Prospect Service', port: 3001, status: 'unknown' as const },
  { name: 'Campaign Service', port: 3002, status: 'unknown' as const },
  { name: 'Template Service', port: 3003, status: 'unknown' as const },
  { name: 'Outreach Service', port: 3004, status: 'unknown' as const },
];

export default function DashboardPage() {
  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">
          Welcome to ReachForge. Services are being configured — data will appear here once
          connected.
        </p>
      </div>

      {/* KPI Cards */}
      <section className="mb-8">
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-400">
          Overview
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kpiCards.map((card) => (
            <KpiCard key={card.title} {...card} placeholder />
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Activity */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-sm font-semibold text-slate-700">Recent Activity</h2>
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-3 rounded-full bg-slate-100 p-3">
              <Send className="h-5 w-5 text-slate-400" />
            </div>
            <p className="text-sm font-medium text-slate-500">No activity yet</p>
            <p className="mt-1 text-xs text-slate-400">
              Activity will appear here once campaigns are running.
            </p>
            <p className="mt-2 text-xs font-medium text-amber-500">
              Placeholder — awaiting service integration
            </p>
          </div>
        </section>

        {/* Campaign Overview */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-sm font-semibold text-slate-700">Campaign Overview</h2>
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-3 rounded-full bg-slate-100 p-3">
              <Megaphone className="h-5 w-5 text-slate-400" />
            </div>
            <p className="text-sm font-medium text-slate-500">No campaigns yet</p>
            <p className="mt-1 text-xs text-slate-400">
              Create your first campaign to see performance data.
            </p>
            <p className="mt-2 text-xs font-medium text-amber-500">
              Placeholder — awaiting service integration
            </p>
          </div>
        </section>
      </div>

      {/* Service Status */}
      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-700">Service Status</h2>
          <span className="text-xs text-slate-400">
            Live polling not yet implemented — Milestone 2+
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((s) => (
            <ServiceBadge key={s.name} {...s} />
          ))}
        </div>
        <p className="mt-3 text-xs font-medium text-amber-500">
          Placeholder — service health checks will be polled in a later milestone
        </p>
      </section>
    </div>
  );
}
