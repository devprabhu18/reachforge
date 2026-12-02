'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { RefreshCw, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { healthApi } from '@/lib/api';
import type { ServiceHealth } from '@/lib/types';

const AUTO_REFRESH_INTERVAL = 30_000;

interface ServiceStatus {
  name: string;
  port: number;
  key: 'prospects' | 'campaigns' | 'templates' | 'outreach';
  health: ServiceHealth;
  ready: boolean | null;
  latencyMs: number | null;
}

const SERVICES: Omit<ServiceStatus, 'health' | 'ready' | 'latencyMs'>[] = [
  { name: 'Prospect Service', port: 3001, key: 'prospects' },
  { name: 'Campaign Service', port: 3002, key: 'campaigns' },
  { name: 'Template Service', port: 3003, key: 'templates' },
  { name: 'Outreach Service', port: 3004, key: 'outreach' },
];

function HealthIcon({ health }: { health: ServiceHealth }) {
  if (health === 'healthy') return <CheckCircle className="h-5 w-5 text-emerald-500" />;
  if (health === 'down') return <XCircle className="h-5 w-5 text-red-500" />;
  if (health === 'degraded') return <AlertCircle className="h-5 w-5 text-amber-500" />;
  return <AlertCircle className="h-5 w-5 text-slate-300 animate-pulse" />;
}

const HEALTH_BORDER: Record<ServiceHealth, string> = {
  healthy: 'border-emerald-200',
  down: 'border-red-200',
  degraded: 'border-amber-200',
  unknown: 'border-slate-200',
};

const HEALTH_HEADER_BG: Record<ServiceHealth, string> = {
  healthy: 'bg-emerald-50',
  down: 'bg-red-50',
  degraded: 'bg-amber-50',
  unknown: 'bg-slate-50',
};

export function SystemHealthClient() {
  const [services, setServices] = useState<ServiceStatus[]>(
    SERVICES.map((s) => ({ ...s, health: 'unknown', ready: null, latencyMs: null })),
  );
  const [checking, setChecking] = useState(false);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const checkAll = useCallback(async () => {
    setChecking(true);
    setServices((prev) => prev.map((s) => ({ ...s, health: 'unknown' as ServiceHealth })));

    await Promise.all(
      SERVICES.map(async (svc) => {
        const [healthRes, readyRes] = await Promise.all([
          healthApi.check(svc.key),
          healthApi.checkReady(svc.key),
        ]);
        setServices((prev) =>
          prev.map((s) =>
            s.key === svc.key
              ? {
                  ...s,
                  health: healthRes.status as ServiceHealth,
                  ready: readyRes.ready,
                  latencyMs: healthRes.latencyMs,
                }
              : s,
          ),
        );
      }),
    );

    setLastChecked(new Date());
    setChecking(false);
  }, []);

  useEffect(() => {
    void checkAll();
    timerRef.current = setInterval(() => void checkAll(), AUTO_REFRESH_INTERVAL);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [checkAll]);

  const allHealthy = services.every((s) => s.health === 'healthy');
  const anyDown = services.some((s) => s.health === 'down');

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">System Health</h1>
          <p className="mt-1 text-sm text-slate-500">
            {lastChecked
              ? `Last checked ${lastChecked.toLocaleTimeString()} · auto-refreshes every 30s`
              : 'Checking services…'}
          </p>
        </div>
        <button
          onClick={() => void checkAll()}
          disabled={checking}
          className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Overall status banner */}
      {lastChecked && (
        <div
          className={`mb-6 rounded-xl border px-5 py-4 ${
            allHealthy
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : anyDown
                ? 'border-red-200 bg-red-50 text-red-800'
                : 'border-amber-200 bg-amber-50 text-amber-800'
          }`}
        >
          <p className="font-semibold">
            {allHealthy
              ? 'All services operational'
              : anyDown
                ? 'One or more services are down'
                : 'Some services may be degraded'}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {services.map((svc) => (
          <div
            key={svc.key}
            className={`rounded-xl border bg-white shadow-sm ${HEALTH_BORDER[svc.health]}`}
          >
            <div
              className={`flex items-center justify-between rounded-t-xl px-5 py-4 ${HEALTH_HEADER_BG[svc.health]}`}
            >
              <div className="flex items-center gap-3">
                <HealthIcon health={svc.health} />
                <div>
                  <p className="font-semibold text-slate-900">{svc.name}</p>
                  <p className="text-xs text-slate-500">port {svc.port}</p>
                </div>
              </div>
              {svc.latencyMs !== null && (
                <span className="text-sm font-medium text-slate-600">{svc.latencyMs}ms</span>
              )}
            </div>
            <div className="grid grid-cols-2 divide-x divide-slate-100 px-5 py-3">
              <div className="pr-4">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Health</p>
                <p
                  className={`mt-0.5 text-sm font-semibold capitalize ${
                    svc.health === 'healthy'
                      ? 'text-emerald-700'
                      : svc.health === 'down'
                        ? 'text-red-700'
                        : svc.health === 'degraded'
                          ? 'text-amber-700'
                          : 'text-slate-400'
                  }`}
                >
                  {svc.health}
                </p>
              </div>
              <div className="pl-4">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Ready</p>
                <p
                  className={`mt-0.5 text-sm font-semibold ${
                    svc.ready === null
                      ? 'text-slate-400'
                      : svc.ready
                        ? 'text-emerald-700'
                        : 'text-red-700'
                  }`}
                >
                  {svc.ready === null ? '—' : svc.ready ? 'Yes' : 'No'}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
