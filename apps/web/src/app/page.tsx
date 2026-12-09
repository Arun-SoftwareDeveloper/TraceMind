'use client';

import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  GitBranch,
  ShieldAlert,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DashboardMetricsDTO } from '@tracemind/types';
import { AppShell } from '@/components/app-shell';
import { AppSelect } from '@/components/ui/AppSelect';
import { EmptyState, LoadingSkeleton } from '@/components/ui/FeedbackStates';
import { MetricCard, Panel } from '@/components/ui/Panel';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiRequest } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';

export default function OverviewPage() {
  const router = useRouter();
  const { accessToken, workspaces, activeWorkspaceId } = useAuthStore();
  const [severityFilter, setSeverityFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');

  useEffect(() => {
    if (!accessToken) router.replace('/login');
  }, [accessToken, router]);

  const metricsQuery = useQuery({
    queryKey: ['dashboard-metrics', activeWorkspaceId],
    queryFn: () =>
      apiRequest<{ data: DashboardMetricsDTO }>('/dashboard/metrics', {
        token: accessToken,
        workspaceId: activeWorkspaceId,
      }),
    enabled: Boolean(accessToken && activeWorkspaceId),
  });

  if (!accessToken) return null;

  const activeWs = workspaces.find((w) => w.id === activeWorkspaceId);
  const metrics = metricsQuery.data?.data;

  const healthScore =
    !metrics || metrics.totalIncidents === 0
      ? 100
      : Math.max(15, 100 - metrics.activeIncidents * 14 - Math.min(30, metrics.criticalErrors * 2));

  const filteredIncidents = (metrics?.recentIncidents ?? []).filter((inc) => {
    if (severityFilter && inc.severity !== severityFilter) return false;
    if (statusFilter && inc.status !== statusFilter) return false;
    return true;
  });

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Command Overview</h1>
            <p className="text-xs text-muted-foreground">
              Workspace: <span className="font-semibold text-foreground">{activeWs?.name}</span> •
              Live Incident Intelligence
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/traces"
              className="rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium hover:bg-muted"
            >
              Trace Waterfall
            </Link>
            <Link
              href="/logs"
              className="rounded-md bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90"
            >
              Ingest / Simulate Incident
            </Link>
          </div>
        </div>

        {/* KPI Row */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            label="Active Incidents"
            value={metrics?.activeIncidents ?? 0}
            hint={`${metrics?.totalIncidents ?? 0} total detected`}
            icon={AlertTriangle}
            accentClass="text-warning"
          />
          <MetricCard
            label="Resolved Incidents"
            value={metrics?.resolvedIncidents ?? 0}
            hint="Verified post-mortems"
            icon={CheckCircle2}
            accentClass="text-success"
          />
          <MetricCard
            label="Services Affected"
            value={
              (metrics?.serviceHealth ?? []).filter((s) => s.healthStatus !== 'HEALTHY').length
            }
            hint={`${metrics?.serviceHealth.length ?? 0} total mapped`}
            icon={GitBranch}
          />
          <MetricCard
            label="Critical / Error Logs"
            value={metrics?.criticalErrors ?? 0}
            hint="Indexed forensic signals"
            icon={ShieldAlert}
            accentClass="text-destructive"
          />
        </div>

        {/* Health Gauge + Severity Chart + Service Health */}
        <div className="grid gap-4 lg:grid-cols-3">
          <Panel title="Incident Health Score" subtitle="Computed from active incidents & error density">
            <div className="flex flex-col items-center justify-center py-4">
              <div className="relative flex h-32 w-32 items-center justify-center rounded-full border-8 border-primary/20">
                <div
                  className="absolute inset-0 rounded-full border-8 border-primary"
                  style={{
                    clipPath: `inset(${100 - healthScore}% 0 0 0)`,
                  }}
                />
                <div className="text-center">
                  <div className="font-mono text-3xl font-bold tabular-nums">{healthScore}</div>
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    / 100
                  </div>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-2 text-xs">
                <Activity className="h-3.5 w-3.5 text-primary" />
                <span>
                  {healthScore >= 85
                    ? 'Operational'
                    : healthScore >= 55
                      ? 'Degraded Telemetry'
                      : 'Active Critical Outage'}
                </span>
              </div>
            </div>
          </Panel>

          <Panel
            title="Severity Distribution"
            subtitle="Incidents grouped by classification"
            className="lg:col-span-2"
          >
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics?.severityDistribution ?? []}>
                  <XAxis dataKey="severity" stroke="#64748b" fontSize={11} />
                  <YAxis allowDecimals={false} stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      borderColor: 'hsl(var(--border))',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {/* Service Health Matrix */}
          <Panel
            title="Service Health"
            actions={
              <Link href="/services" className="text-xs text-primary hover:underline">
                Service Map
              </Link>
            }
          >
            {metricsQuery.isLoading ? (
              <LoadingSkeleton rows={4} />
            ) : (metrics?.serviceHealth ?? []).length === 0 ? (
              <EmptyState
                title="No services mapped"
                description="Run a simulator scenario or upload logs to discover services."
              />
            ) : (
              <div className="space-y-2">
                {metrics?.serviceHealth.map((svc) => (
                  <div
                    key={svc.id}
                    className="flex items-center justify-between rounded-md border border-border bg-background px-3 py-2 text-xs"
                  >
                    <span className="font-mono font-medium">{svc.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-muted-foreground tabular-nums">
                        {svc.errorCount} err
                      </span>
                      <StatusBadge value={svc.healthStatus} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          {/* Recent Incidents */}
          <Panel
            title="Recent Detected Incidents"
            className="lg:col-span-2"
            actions={
              <div className="flex items-center gap-2">
                <AppSelect
                  ariaLabel="Filter severity"
                  size="sm"
                  value={severityFilter}
                  onChange={setSeverityFilter}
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
                  value={statusFilter}
                  onChange={setStatusFilter}
                  options={[
                    { value: '', label: 'All Statuses' },
                    { value: 'OPEN', label: 'OPEN' },
                    { value: 'INVESTIGATING', label: 'INVESTIGATING' },
                    { value: 'RESOLVED', label: 'RESOLVED' },
                  ]}
                />
              </div>
            }
          >
            {metricsQuery.isLoading ? (
              <LoadingSkeleton rows={4} />
            ) : filteredIncidents.length === 0 ? (
              <EmptyState
                title="No incidents detected"
                description="Use Log Explorer to upload logs or launch a 1-click simulation."
                action={
                  <Link
                    href="/logs"
                    className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground"
                  >
                    Open Log Explorer
                  </Link>
                }
              />
            ) : (
              <div className="divide-y divide-border">
                {filteredIncidents.map((inc) => (
                  <div
                    key={inc.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <StatusBadge value={inc.severity} pulse={inc.status === 'OPEN'} />
                        <span className="text-sm font-medium">{inc.title}</span>
                      </div>
                      <div className="font-mono text-[11px] text-muted-foreground">
                        {inc.affectedServices.join(', ') || 'unknown'} • {inc.errorCount} errors •{' '}
                        {inc.status}
                      </div>
                    </div>
                    <Link
                      href={`/investigations?incidentId=${inc.id}`}
                      className="inline-flex items-center gap-1 rounded-md border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/20"
                    >
                      Investigate <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>

        {/* Investigation Activity Trend */}
        <Panel title="Error Signal Trend" subtitle="Recent incident error density">
          <div className="h-40 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={(metrics?.recentIncidents ?? []).map((i, idx) => ({
                  name: `#${idx + 1}`,
                  errors: i.errorCount,
                  warnings: i.warningCount,
                }))}
              >
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                <YAxis allowDecimals={false} stroke="#64748b" fontSize={11} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="errors"
                  stroke="hsl(var(--destructive))"
                  fill="hsl(var(--destructive) / 0.2)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>
    </AppShell>
  );
}
