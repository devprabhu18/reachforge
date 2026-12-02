import type { LucideIcon } from 'lucide-react';

interface KpiCardProps {
  title: string;
  value: string | number;
  description: string;
  icon: LucideIcon;
  loading?: boolean;
}

export function KpiCard({ title, value, description, icon: Icon, loading }: KpiCardProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          {loading ? (
            <div className="mt-2 h-7 w-16 animate-pulse rounded-md bg-slate-100" />
          ) : (
            <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
          )}
          <p className="mt-1 text-xs text-slate-400">{description}</p>
        </div>
        <div className="rounded-lg bg-brand-50 p-2">
          <Icon className="h-5 w-5 text-brand-600" />
        </div>
      </div>
    </div>
  );
}
