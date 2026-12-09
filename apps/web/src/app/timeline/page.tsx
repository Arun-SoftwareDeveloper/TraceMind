'use client';

import { useQuery } from '@tanstack/react-query';
import { Clock } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { LogEntryDTO, PaginatedResponse } from '@tracemind/types';
import { AppShell } from '@/components/app-shell';
import { AppInput } from '@/components/ui/AppInput';
import { EmptyState, LoadingSkeleton } from '@/components/ui/FeedbackStates';
import { Panel } from '@/components/ui/Panel';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiRequest } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';

export default function TimelinePage() {
  const router = useRouter();
  const { accessToken, activeWorkspaceId } = useAuthStore();
  const [serviceFilter, setServiceFilter] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken) router.replace('/login');
  }, [accessToken, router]);

  const logsQuery = useQuery({
    queryKey: ['timeline-logs', activeWorkspaceId, serviceFilter],
    queryFn: () => {
      const params = new URLSearchParams({ limit: '60' });
      if (serviceFilter) params.set('service', serviceFilter);
      return apiRequest<PaginatedResponse<LogEntryDTO>>(`/logs?${params.toString()}`, {
        token: accessToken,
        workspaceId: activeWorkspaceId,
      });
    },
    enabled: Boolean(accessToken && activeWorkspaceId),
  });

  if (!accessToken) return null;

  const chronological = [...(logsQuery.data?.data ?? [])].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
  );

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Incident Timeline</h1>
            <p className="text-xs text-muted-foreground">
              Chronological event sequence with correlation identifiers and expandable forensic
              details.
            </p>
          </div>
          <AppInput
            size="sm"
            clearable
            value={serviceFilter}
            onClear={() => setServiceFilter('')}
            onChange={(e) => setServiceFilter(e.target.value)}
            placeholder="Filter by service..."
          />
        </div>

        <Panel>
          {logsQuery.isLoading ? (
            <LoadingSkeleton rows={6} />
          ) : chronological.length === 0 ? (
            <EmptyState
              title="No timeline events"
              description="Ingest logs or launch a Simulator scenario to reconstruct an incident timeline."
            />
          ) : (
            <div className="relative ml-3 space-y-4 border-l-2 border-border pl-6">
              {chronological.map((ev) => {
                const expanded = expandedId === ev.id;
                const isErr = ev.level === 'ERROR' || ev.level === 'FATAL';
                return (
                  <div key={ev.id} className="relative">
                    <span
                      className={`absolute -left-[31px] top-1.5 h-3 w-3 rounded-full border-2 border-background ${
                        isErr ? 'bg-destructive' : ev.level === 'WARN' ? 'bg-warning' : 'bg-primary'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : ev.id)}
                      className="w-full rounded-lg border border-border bg-background p-3 text-left transition hover:border-primary/40"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="font-mono text-muted-foreground">
                            {new Date(ev.timestamp).toLocaleTimeString()}
                          </span>
                          <StatusBadge value={ev.level} />
                          <span className="font-mono font-semibold text-primary">
                            {ev.entryCode}
                          </span>
                          <span className="rounded bg-muted px-1.5 py-0.5 font-mono">
                            {ev.service}
                          </span>
                        </div>
                        {ev.traceId && (
                          <span className="font-mono text-[11px] text-muted-foreground">
                            trace={ev.traceId}
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 font-mono text-xs">{ev.message}</div>
                      {expanded && ev.stackTrace && (
                        <pre className="mt-2 whitespace-pre-wrap rounded bg-muted p-2.5 font-mono text-[11px] text-destructive">
                          {ev.stackTrace}
                        </pre>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </Panel>
      </div>
    </AppShell>
  );
}
