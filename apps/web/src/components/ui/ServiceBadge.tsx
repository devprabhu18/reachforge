interface ServiceBadgeProps {
  name: string;
  port: number;
  status: 'unknown';
}

export function ServiceBadge({ name, port, status }: ServiceBadgeProps) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
      <div>
        <p className="text-sm font-medium text-slate-700">{name}</p>
        <p className="text-xs text-slate-400">:{port}</p>
      </div>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-500">
        <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
        {status}
      </span>
    </div>
  );
}
