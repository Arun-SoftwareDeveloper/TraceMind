'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Network } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { LogEntryDTO, PaginatedResponse } from '@tracemind/types';
import { AppShell } from '@/components/app-shell';
import { EmptyState, LoadingSkeleton } from '@/components/ui/FeedbackStates';
import { Panel } from '@/components/ui/Panel';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiRequest } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';

export default function TracesPage() {
  const router = useRouter();
  const { accessToken, activeWorkspaceId } = useAuthStore();
  const [selectedTraceId, setSelectedTraceId] = useState<string>('');

  useEffect(() => {
    if (!accessToken) router.replace('/login');
  }, [accessToken, router]);

  const logsQuery = useQuery({
    queryKey: ['trace-logs', activeWorkspaceId],
    queryFn: () =>
      apiRequest<PaginatedResponse<LogEntryDTO>>('/logs?limit=100', {
        token: accessToken,
        workspaceId: activeWorkspaceId,
      }),
    enabled: Boolean(accessToken && activeWorkspaceId),
  });

  if (!accessToken) return null;

  const entries = logsQuery.data?.data ?? [];
  const tracesMap = new Map<string, LogEntryDTO[]>();
  for (const e of entries) {
    if (!e.traceId) continue;
    const list = tracesMap.get(e.traceId) ?? [];
    list.push(e);
    tracesMap.set(e.traceId, list);
  }

  const traceIds = Array.from(tracesMap.keys());
  const activeTrace = selectedTraceId && tracesMap.has(selectedTraceId)
    ? selectedTraceId
    : (traceIds[0] ?? '');
  const spans = (tracesMap.get(activeTrace) ?? []).sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
  );
  const maxLatency = Math.max(100, ...spans.map((s) => s.latencyMs ?? 50));

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Trace Explorer</h1>
          <p className="text-xs text-muted-foreground">
            Distributed trace waterfall, span latency bars, and cross-service correlation paths.
          </p>
        </div>

        {logsQuery.isLoading ? (
          <LoadingSkeleton rows={6} />
        ) : traceIds.length === 0 ? (
          <EmptyState
            title="No distributed traces found"
            description="Ingest logs containing traceId fields or run a Simulator scenario."
          />
        ) : (
          <div className="grid gap-4 lg:grid-cols-4">
            <Panel title={`Traces (${traceIds.length})`}>
              <div className="space-y-1.5">
                {traceIds.map((tid) => {
                  const list = tracesMap.get(tid) ?? [];
                  const hasError = list.some((s) => s.level === 'ERROR' || s.level === 'FATAL');
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => setSelectedTraceId(tid)}
                      className={`flex w-full items-center justify-between rounded-md border px-2.5 py-2 text-left font-mono text-xs ${
                        activeTrace === tid
                          ? 'border-primary bg-primary/15 text-primary'
                          : 'border-border bg-background hover:bg-muted'
                      }`}
                    >
                      <span>{tid}</span>
                      <StatusBadge value={hasError ? 'ERROR' : 'INFO'} />
                    </button>
                  );
                })}
              </div>
            </Panel>

            <div className="space-y-4 lg:col-span-3">
              <Panel
                title={`Distributed Trace Waterfall — ${activeTrace}`}
                subtitle={`${spans.length} correlated spans`}
                actions={
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground">
                    <Network className="h-3.5 w-3.5 text-primary" /> Max {maxLatency}ms
                  </span>
                }
              >
                <div className="space-y-3">
                  {spans.map((span, idx) => {
                    const latency = span.latencyMs ?? 45;
                    const widthPct = Math.max(8, Math.round((latency / maxLatency) * 100));
                    const isErr = span.level === 'ERROR' || span.level === 'FATAL';
                    const isWarn = span.level === 'WARN';
                    return (
                      <div key={span.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-primary">{span.entryCode}</span>
                            <span className="font-mono font-semibold">{span.service}</span>
                            <StatusBadge value={span.level} />
                          </div>
                          <span className="font-mono text-muted-foreground tabular-nums">
                            {latency}ms
                          </span>
                        </div>
                        <div className="h-5 w-full overflow-hidden rounded bg-muted/60 p-0.5">
                          <div
                            className={`h-full rounded transition-all ${
                              isErr
                                ? 'bg-destructive'
                                : isWarn
                                  ? 'bg-warning'
                                  : 'bg-primary'
                            }`}
                            style={{
                              width: `${widthPct}%`,
                              marginLeft: `${Math.min(40, idx * 8)}%`,
                            }}
                          />
                        </div>
                        <div className="truncate font-mono text-[11px] text-muted-foreground">
                          {span.message}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Panel>

              <Panel title="Correlation Path">
                <div className="flex flex-wrap items-center gap-2">
                  {spans.map((span, idx) => (
                    <div key={span.id} className="flex items-center gap-2">
                      <div className="rounded-md border border-border bg-background px-3 py-2 font-mono text-xs">
                        <div className="font-semibold">{span.service}</div>
                        <div className="text-[10px] text-muted-foreground">
                          {span.requestId ?? span.entryCode}
                        </div>
                      </div>
                      {idx < spans.length - 1 && (
                        <ArrowRight className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                  ))}
                </div>
              </Panel>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
