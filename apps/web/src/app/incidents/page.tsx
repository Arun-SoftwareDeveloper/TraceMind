'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { IncidentDTO, IncidentStatus, PaginatedResponse } from '@tracemind/types';
import { AppShell } from '@/components/app-shell';
import { AppSelect } from '@/components/ui/AppSelect';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DataGrid } from '@/components/ui/DataGrid';
import { Panel } from '@/components/ui/Panel';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiRequest } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';

export default function IncidentsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { accessToken, activeWorkspaceId } = useAuthStore();
  const [severity, setSeverity] = useState('');
  const [status, setStatus] = useState('');
  const [pendingStatusChange, setPendingStatusChange] = useState<{
    id: string;
    title: string;
    nextStatus: IncidentStatus;
  } | null>(null);

  useEffect(() => {
    if (!accessToken) router.replace('/login');
  }, [accessToken, router]);

  const incidentsQuery = useQuery({
    queryKey: ['incidents', activeWorkspaceId, severity, status],
    queryFn: () => {
      const params = new URLSearchParams({ limit: '50' });
      if (severity) params.set('severity', severity);
      if (status) params.set('status', status);
      return apiRequest<PaginatedResponse<IncidentDTO>>(`/incidents?${params.toString()}`, {
        token: accessToken,
        workspaceId: activeWorkspaceId,
      });
    },
    enabled: Boolean(accessToken && activeWorkspaceId),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, nextStatus }: { id: string; nextStatus: IncidentStatus }) =>
      apiRequest(`/incidents/${id}`, {
        method: 'PATCH',
        token: accessToken,
        workspaceId: activeWorkspaceId,
        body: JSON.stringify({ status: nextStatus }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incidents'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-metrics'] });
    },
  });

  if (!accessToken) return null;

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Incidents</h1>
            <p className="text-xs text-muted-foreground">
              Triage detected incidents, update lifecycle states, and launch AI investigations.
            </p>
          </div>
          <div className="flex gap-2">
            <AppSelect
              ariaLabel="Filter severity"
              size="sm"
              value={severity}
              onChange={setSeverity}
              options={[
                { value: '', label: 'All Severities' },
                { value: 'CRITICAL', label: 'CRITICAL' },
                { value: 'HIGH', label: 'HIGH' },
                { value: 'MEDIUM', label: 'MEDIUM' },
                { value: 'LOW', label: 'LOW' },
              ]}
            />
            <AppSelect
              ariaLabel="Filter status"
              size="sm"
              value={status}
              onChange={setStatus}
              options={[
                { value: '', label: 'All Statuses' },
                { value: 'OPEN', label: 'OPEN' },
                { value: 'INVESTIGATING', label: 'INVESTIGATING' },
                { value: 'RESOLVED', label: 'RESOLVED' },
                { value: 'IGNORED', label: 'IGNORED' },
              ]}
            />
          </div>
        </div>

        <Panel>
          <DataGrid
            data={incidentsQuery.data?.data ?? []}
            loading={incidentsQuery.isLoading}
            emptyTitle="No incidents found"
            emptyDescription="Ingest logs or launch a simulator scenario to detect incidents."
            columns={[
              {
                key: 'severity',
                header: 'Severity',
                sortable: true,
                sortValue: (r) => r.severity,
                render: (r) => <StatusBadge value={r.severity} />,
              },
              {
                key: 'title',
                header: 'Incident',
                sortable: true,
                sortValue: (r) => r.title,
                render: (r) => <span className="font-medium">{r.title}</span>,
              },
              {
                key: 'services',
                header: 'Services',
                render: (r) => (
                  <span className="font-mono text-muted-foreground">
                    {r.affectedServices.join(', ')}
                  </span>
                ),
              },
              {
                key: 'errors',
                header: 'Errors',
                sortable: true,
                sortValue: (r) => r.errorCount,
                render: (r) => <span className="font-mono tabular-nums">{r.errorCount}</span>,
              },
              {
                key: 'status',
                header: 'Status',
                render: (r) => (
                  <AppSelect
                    ariaLabel={`Change status for ${r.title}`}
                    size="sm"
                    value={r.status}
                    onChange={(nextStatus) => {
                      const typed = nextStatus as IncidentStatus;
                      if (typed === 'RESOLVED' || typed === 'IGNORED') {
                        setPendingStatusChange({ id: r.id, title: r.title, nextStatus: typed });
                      } else {
                        statusMutation.mutate({ id: r.id, nextStatus: typed });
                      }
                    }}
                    options={[
                      { value: 'OPEN', label: 'OPEN' },
                      { value: 'INVESTIGATING', label: 'INVESTIGATING' },
                      { value: 'RESOLVED', label: 'RESOLVED' },
                      { value: 'IGNORED', label: 'IGNORED' },
                    ]}
                  />
                ),
              },
              {
                key: 'actions',
                header: 'Actions',
                align: 'right',
                render: (r) => (
                  <Link
                    href={`/investigations?incidentId=${r.id}`}
                    className="inline-flex items-center gap-1 rounded border border-primary/40 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary hover:bg-primary/20"
                  >
                    Investigate <ArrowRight className="h-3 w-3" />
                  </Link>
                ),
              },
            ]}
          />
        </Panel>

        <ConfirmDialog
          open={Boolean(pendingStatusChange)}
          destructive={pendingStatusChange?.nextStatus === 'IGNORED'}
          loading={statusMutation.isPending}
          onClose={() => setPendingStatusChange(null)}
          onConfirm={() => {
            if (pendingStatusChange) {
              statusMutation.mutate(
                { id: pendingStatusChange.id, nextStatus: pendingStatusChange.nextStatus },
                { onSettled: () => setPendingStatusChange(null) },
              );
            }
          }}
          title={`Mark incident as ${pendingStatusChange?.nextStatus ?? ''}?`}
          description={`Confirm changing "${pendingStatusChange?.title ?? ''}" to ${pendingStatusChange?.nextStatus ?? ''}.`}
          confirmLabel={`Mark ${pendingStatusChange?.nextStatus ?? ''}`}
        />
      </div>
    </AppShell>
  );
}
