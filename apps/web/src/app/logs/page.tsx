'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, FlaskConical, Search, Upload, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type {
  LogEntryDTO,
  LogFormat,
  PaginatedResponse,
  SimulationScenarioId,
  SimulationScenarioMeta,
} from '@tracemind/types';
import { AppShell } from '@/components/app-shell';
import { AppButton } from '@/components/ui/AppButton';
import { AppInput } from '@/components/ui/AppInput';
import { AppSelect } from '@/components/ui/AppSelect';
import { DataGrid, ResponsiveGrid } from '@/components/ui/DataGrid';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiRequest } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';

export default function LogsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { accessToken, activeWorkspaceId } = useAuthStore();

  const [level, setLevel] = useState<string>('');
  const [service, setService] = useState('');
  const [traceId, setTraceId] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedEntry, setSelectedEntry] = useState<LogEntryDTO | null>(null);

  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteFormat, setPasteFormat] = useState<LogFormat>('txt');
  const [pasteContent, setPasteContent] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken) router.replace('/login');
  }, [accessToken, router]);

  const scenariosQuery = useQuery({
    queryKey: ['scenarios'],
    queryFn: () =>
      apiRequest<{ data: SimulationScenarioMeta[] }>('/logs/scenarios', {
        token: accessToken,
      }),
    enabled: Boolean(accessToken),
  });

  const logsQuery = useQuery({
    queryKey: ['logs', activeWorkspaceId, page, level, service, traceId, search],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), limit: '25' });
      if (level) params.set('level', level);
      if (service) params.set('service', service);
      if (traceId) params.set('traceId', traceId);
      if (search) params.set('search', search);
      return apiRequest<PaginatedResponse<LogEntryDTO>>(`/logs?${params.toString()}`, {
        token: accessToken,
        workspaceId: activeWorkspaceId,
      });
    },
    enabled: Boolean(accessToken && activeWorkspaceId),
  });

  const simulateMutation = useMutation({
    mutationFn: (scenarioId: SimulationScenarioId) =>
      apiRequest('/logs/simulate', {
        method: 'POST',
        token: accessToken,
        workspaceId: activeWorkspaceId,
        body: JSON.stringify({ scenarioId }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['logs'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-metrics'] });
    },
  });

  const ingestMutation = useMutation({
    mutationFn: () =>
      apiRequest('/logs/ingest', {
        method: 'POST',
        token: accessToken,
        workspaceId: activeWorkspaceId,
        body: JSON.stringify({
          filename: `pasted.${pasteFormat}`,
          format: pasteFormat,
          content: pasteContent,
        }),
      }),
    onSuccess: () => {
      setPasteOpen(false);
      setPasteContent('');
      queryClient.invalidateQueries({ queryKey: ['logs'] });
    },
  });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !accessToken || !activeWorkspaceId) return;
    setUploadError(null);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const base = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4001/api';
      const res = await fetch(`${base}/logs/upload`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'X-Workspace-Id': activeWorkspaceId,
        },
        body: formData,
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error?.message || 'Upload failed');
      }
      queryClient.invalidateQueries({ queryKey: ['logs'] });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      e.target.value = '';
    }
  };

  if (!accessToken) return null;

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Logs &amp; Simulator</h1>
            <p className="text-xs text-muted-foreground">
              Upload JSON/TXT/CSV logs, paste raw telemetry, or launch a deterministic simulated
              incident.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="flex cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-xs font-medium hover:bg-muted">
              <Upload className="h-3.5 w-3.5" />
              Upload File
              <input
                type="file"
                accept=".json,.ndjson,.txt,.log,.csv"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
            <AppButton onClick={() => setPasteOpen(true)}>Paste Logs</AppButton>
          </div>
        </div>

        {uploadError && (
          <div className="flex items-center gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            <AlertCircle className="h-4 w-4" />
            {uploadError}
          </div>
        )}

        {/* 1-Click Incident Simulator */}
        <section className="rounded-lg border border-border bg-card p-4">
          <div className="mb-3 flex items-center gap-2">
            <FlaskConical className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold">1-Click Incident Simulator (Synthetic Data)</h2>
          </div>
          <ResponsiveGrid cols={3}>
            {scenariosQuery.data?.data.map((sc) => (
              <button
                key={sc.id}
                type="button"
                disabled={simulateMutation.isPending}
                onClick={() => simulateMutation.mutate(sc.id)}
                className="flex flex-col items-start rounded-md border border-border bg-background p-3 text-left transition-colors hover:border-primary/60 hover:bg-muted/50 disabled:opacity-50"
              >
                <div className="flex w-full items-center justify-between">
                  <span className="text-xs font-semibold text-primary">Scenario {sc.id}</span>
                  <StatusBadge value={sc.expectedSeverity} />
                </div>
                <div className="mt-1 text-sm font-medium">{sc.name}</div>
                <div className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                  {sc.description}
                </div>
              </button>
            ))}
          </ResponsiveGrid>
        </section>

        {/* Common Input & Dropdown Filters */}
        <div className="grid gap-3 rounded-lg border border-border bg-card p-3 sm:grid-cols-2 lg:grid-cols-4">
          <AppInput
            size="sm"
            leftIcon={<Search className="h-3.5 w-3.5" />}
            clearable
            value={search}
            onClear={() => {
              setSearch('');
              setPage(1);
            }}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search log messages..."
          />
          <AppSelect
            ariaLabel="Filter by log level"
            size="sm"
            value={level}
            onChange={(val) => {
              setLevel(val);
              setPage(1);
            }}
            options={[
              { value: '', label: 'All Levels' },
              { value: 'DEBUG', label: 'DEBUG' },
              { value: 'INFO', label: 'INFO' },
              { value: 'WARN', label: 'WARN' },
              { value: 'ERROR', label: 'ERROR' },
              { value: 'FATAL', label: 'FATAL' },
            ]}
          />
          <AppInput
            size="sm"
            clearable
            value={service}
            onClear={() => {
              setService('');
              setPage(1);
            }}
            onChange={(e) => {
              setService(e.target.value);
              setPage(1);
            }}
            placeholder="Service (e.g. payment-service)"
          />
          <AppInput
            size="sm"
            clearable
            value={traceId}
            onClear={() => {
              setTraceId('');
              setPage(1);
            }}
            onChange={(e) => {
              setTraceId(e.target.value);
              setPage(1);
            }}
            placeholder="Trace ID (e.g. TRC-102)"
          />
        </div>

        {/* Common DataGrid */}
        <DataGrid
          data={logsQuery.data?.data ?? []}
          loading={logsQuery.isLoading}
          monoRows
          onRowClick={(entry) => setSelectedEntry(entry)}
          emptyTitle="No logs found"
          emptyDescription="Upload a file or click a Simulator scenario above."
          columns={[
            {
              key: 'entryCode',
              header: 'ID',
              sortable: true,
              sortValue: (r) => r.entryCode,
              render: (r) => <span className="text-primary">{r.entryCode}</span>,
            },
            {
              key: 'timestamp',
              header: 'Timestamp',
              sortable: true,
              sortValue: (r) => r.timestamp,
              render: (r) => (
                <span className="text-muted-foreground">
                  {new Date(r.timestamp).toLocaleTimeString()}
                </span>
              ),
            },
            {
              key: 'level',
              header: 'Level',
              sortable: true,
              sortValue: (r) => r.level,
              render: (r) => <StatusBadge value={r.level} />,
            },
            {
              key: 'service',
              header: 'Service',
              sortable: true,
              sortValue: (r) => r.service,
              render: (r) => r.service,
            },
            {
              key: 'message',
              header: 'Message',
              render: (r) => (
                <div className="max-w-xl truncate">
                  {r.isSimulated && (
                    <span className="mr-1.5 rounded bg-purple-500/15 px-1 py-0.5 text-[10px] text-purple-400">
                      SIM
                    </span>
                  )}
                  {r.message}
                </div>
              ),
            },
          ]}
        />

        {selectedEntry && (
          <div className="fixed inset-y-0 right-0 z-50 w-full max-w-lg overflow-y-auto border-l border-border bg-card p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-mono text-sm font-semibold">{selectedEntry.entryCode}</h3>
              <button
                type="button"
                aria-label="Close entry drawer"
                onClick={() => setSelectedEntry(null)}
                className="rounded p-1 hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <span className="text-muted-foreground">Service:</span> {selectedEntry.service}
              </div>
              <div>
                <span className="text-muted-foreground">Timestamp:</span> {selectedEntry.timestamp}
              </div>
              {selectedEntry.traceId && (
                <div>
                  <span className="text-muted-foreground">Trace / Request:</span>{' '}
                  {selectedEntry.traceId} / {selectedEntry.requestId}
                </div>
              )}
              <div>
                <div className="mb-1 text-muted-foreground">Message:</div>
                <pre className="whitespace-pre-wrap rounded bg-muted p-2.5 font-mono">
                  {selectedEntry.message}
                </pre>
              </div>
              {selectedEntry.stackTrace && (
                <div>
                  <div className="mb-1 text-muted-foreground">Stack Trace:</div>
                  <pre className="whitespace-pre-wrap rounded bg-muted p-2.5 font-mono text-destructive">
                    {selectedEntry.stackTrace}
                  </pre>
                </div>
              )}
            </div>
          </div>
        )}

        {pasteOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="w-full max-w-xl rounded-lg border border-border bg-card p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold">Paste Raw Logs</h3>
                <button type="button" aria-label="Close modal" onClick={() => setPasteOpen(false)}>
                  <X className="h-4 w-4" />
                </button>
              </div>
              <AppSelect
                className="mb-3 w-48"
                ariaLabel="Log format"
                size="sm"
                value={pasteFormat}
                onChange={(v) => setPasteFormat(v as LogFormat)}
                options={[
                  { value: 'txt', label: 'Plain Text / Syslog' },
                  { value: 'json', label: 'JSON / NDJSON' },
                  { value: 'csv', label: 'CSV' },
                ]}
              />
              <textarea
                rows={10}
                value={pasteContent}
                onChange={(e) => setPasteContent(e.target.value)}
                placeholder="Paste application logs here..."
                className="w-full rounded-md border border-border bg-background p-2.5 font-mono text-xs outline-none focus:ring-2 focus:ring-primary"
              />
              <div className="mt-3 flex justify-end gap-2">
                <AppButton variant="outline" onClick={() => setPasteOpen(false)}>
                  Cancel
                </AppButton>
                <AppButton
                  disabled={!pasteContent.trim()}
                  loading={ingestMutation.isPending}
                  onClick={() => ingestMutation.mutate()}
                >
                  Ingest Logs
                </AppButton>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
