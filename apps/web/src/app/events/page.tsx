'use client';

import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { LogEntryDTO, PaginatedResponse } from '@tracemind/types';
import { AppShell } from '@/components/app-shell';
import { AppSelect } from '@/components/ui/AppSelect';
import { EmptyState, LoadingSkeleton } from '@/components/ui/FeedbackStates';
import { Panel } from '@/components/ui/Panel';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiRequest } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';

export default function EventsPage() {
  const router = useRouter();
  const { accessToken, activeWorkspaceId } = useAuthStore();
  const [level, setLevel] = useState('ERROR');

  useEffect(() => {
    if (!accessToken) router.replace('/login');
  }, [accessToken, router]);

  const eventsQuery = useQuery({
    queryKey: ['events', activeWorkspaceId, level],
    queryFn: () => {
      const params = new URLSearchParams({ limit: '50' });
      if (level) params.set('level', level);
      return apiRequest<PaginatedResponse<LogEntryDTO>>(`/logs?${params.toString()}`, {
        token: accessToken,
        workspaceId: activeWorkspaceId,
      });
    },
    enabled: Boolean(accessToken && activeWorkspaceId),
  });

  if (!accessToken) return null;

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Event Explorer</h1>
            <p className="text-xs text-muted-foreground">
              Structured system events with correlation IDs and latency telemetry.
            </p>
          </div>
          <AppSelect
            ariaLabel="Filter event level"
            size="sm"
            value={level}
            onChange={setLevel}
            options={[
              { value: '', label: 'All Events' },
              { value: 'FATAL', label: 'FATAL' },
              { value: 'ERROR', label: 'ERROR' },
              { value: 'WARN', label: 'WARN' },
              { value: 'INFO', label: 'INFO' },
            ]}
          />
        </div>

        <Panel>
          {eventsQuery.isLoading ? (
            <LoadingSkeleton rows={6} />
          ) : (eventsQuery.data?.data ?? []).length === 0 ? (
            <EmptyState
              title="No matching events"
              description="Ingest logs or switch severity filters to inspect events."
            />
          ) : (
            <div className="divide-y divide-border">
              {eventsQuery.data?.data.map((ev) => (
                <div key={ev.id} className="flex flex-wrap items-start justify-between gap-3 py-3 text-xs">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge value={ev.level} />
                      <span className="font-mono font-semibold text-primary">{ev.entryCode}</span>
                      <span className="rounded bg-muted px-1.5 py-0.5 font-mono">{ev.service}</span>
                      {ev.traceId && (
                        <span className="font-mono text-[11px] text-muted-foreground">
                          trace={ev.traceId}
                        </span>
                      )}
                      {ev.requestId && (
                        <span className="font-mono text-[11px] text-muted-foreground">
                          req={ev.requestId}
                        </span>
                      )}
                    </div>
                    <div className="font-mono text-foreground">{ev.message}</div>
                  </div>
                  <div className="text-right font-mono text-[11px] text-muted-foreground tabular-nums">
                    <div>{new Date(ev.timestamp).toLocaleTimeString()}</div>
                    {ev.latencyMs !== undefined && <div>{ev.latencyMs}ms</div>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </AppShell>
  );
}
