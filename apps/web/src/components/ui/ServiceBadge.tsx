import type { ServiceHealth } from '@/lib/types';
import { StatusBadge } from './StatusBadge';

interface ServiceBadgeProps {
  name: string;
  port: number;
  status: ServiceHealth;
  latencyMs?: number;
}

export function ServiceBadge({ name, port, status, latencyMs }: ServiceBadgeProps) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
      <div>
        <p className="text-sm font-medium text-slate-700">{name}</p>
        <p className="text-xs text-slate-400">
          :{port}
          {latencyMs !== undefined ? ` · ${latencyMs}ms` : ''}
        </p>
      </div>
      <StatusBadge status={status} />
    </div>
  );
}
