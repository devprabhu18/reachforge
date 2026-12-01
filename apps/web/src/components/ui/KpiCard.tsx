import { LucideIcon } from 'lucide-react';

interface KpiCardProps {
  title: string;
  value: string;
  description: string;
  icon: LucideIcon;
  placeholder?: boolean;
}

export function KpiCard({ title, value, description, icon: Icon, placeholder }: KpiCardProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className={`mt-1 text-2xl font-bold ${placeholder ? 'text-slate-300' : 'text-slate-900'}`}>
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-400">{description}</p>
        </div>
        <div className="rounded-lg bg-brand-50 p-2">
          <Icon className="h-5 w-5 text-brand-600" />
        </div>
      </div>
      {placeholder && (
        <p className="mt-3 text-xs font-medium text-amber-500">
          Placeholder — no data yet
        </p>
      )}
    </div>
  );
}
