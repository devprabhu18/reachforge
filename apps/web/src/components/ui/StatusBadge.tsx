import type { CampaignStatus, OutreachStatus, ProspectStatus, ServiceHealth } from '@/lib/types';

type AnyStatus = ProspectStatus | CampaignStatus | OutreachStatus | ServiceHealth;

const BADGE_STYLES: Record<string, string> = {
  NEW: 'bg-blue-50 text-blue-700 border-blue-200',
  CONTACTED: 'bg-purple-50 text-purple-700 border-purple-200',
  QUALIFIED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  UNQUALIFIED: 'bg-slate-50 text-slate-500 border-slate-200',
  CONVERTED: 'bg-green-50 text-green-700 border-green-200',
  DRAFT: 'bg-slate-50 text-slate-600 border-slate-200',
  LAUNCHING: 'bg-amber-50 text-amber-700 border-amber-200',
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  FAILED: 'bg-red-50 text-red-700 border-red-200',
  PENDING: 'bg-slate-50 text-slate-500 border-slate-200',
  PROCESSING: 'bg-amber-50 text-amber-700 border-amber-200',
  SENT: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  healthy: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  degraded: 'bg-amber-50 text-amber-700 border-amber-200',
  down: 'bg-red-50 text-red-700 border-red-200',
  unknown: 'bg-slate-50 text-slate-500 border-slate-200',
};

const DOT_COLORS: Record<string, string> = {
  NEW: 'bg-blue-500',
  CONTACTED: 'bg-purple-500',
  QUALIFIED: 'bg-emerald-500',
  UNQUALIFIED: 'bg-slate-400',
  CONVERTED: 'bg-green-500',
  DRAFT: 'bg-slate-400',
  LAUNCHING: 'bg-amber-500 animate-pulse',
  ACTIVE: 'bg-emerald-500',
  FAILED: 'bg-red-500',
  PENDING: 'bg-slate-400',
  PROCESSING: 'bg-amber-500 animate-pulse',
  SENT: 'bg-emerald-500',
  healthy: 'bg-emerald-500',
  degraded: 'bg-amber-500',
  down: 'bg-red-500',
  unknown: 'bg-slate-300',
};

export function StatusBadge({ status }: { status: AnyStatus }) {
  const cls = BADGE_STYLES[status] ?? 'bg-slate-50 text-slate-500 border-slate-200';
  const dot = DOT_COLORS[status] ?? 'bg-slate-300';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {status}
    </span>
  );
}
