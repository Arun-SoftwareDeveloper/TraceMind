'use client';

import { useQuery } from '@tanstack/react-query';
import { Server } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import ReactFlow, { Background, Controls, type Edge, type Node } from 'reactflow';
import 'reactflow/dist/style.css';
import type { ServiceHealthDTO } from '@tracemind/types';
import { AppShell } from '@/components/app-shell';
import { EmptyState, LoadingSkeleton } from '@/components/ui/FeedbackStates';
import { Panel } from '@/components/ui/Panel';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiRequest } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';

export default function ServicesPage() {
  const router = useRouter();
  const { accessToken, activeWorkspaceId } = useAuthStore();

  useEffect(() => {
    if (!accessToken) router.replace('/login');
  }, [accessToken, router]);

  const servicesQuery = useQuery({
    queryKey: ['services', activeWorkspaceId],
    queryFn: () =>
      apiRequest<{ data: ServiceHealthDTO[] }>('/services', {
        token: accessToken,
        workspaceId: activeWorkspaceId,
      }),
    enabled: Boolean(accessToken && activeWorkspaceId),
  });

  if (!accessToken) return null;

  const services = servicesQuery.data?.data ?? [];

  const nodes: Node[] = services.map((svc, idx) => ({
    id: svc.name,
    position: { x: 60 + (idx % 3) * 240, y: 50 + Math.floor(idx / 3) * 120 },
    data: { label: `${svc.name} (${svc.healthStatus})` },
    style: {
      borderRadius: 8,
      padding: 10,
      fontSize: 12,
      fontFamily: 'monospace',
      border:
        svc.healthStatus === 'CRITICAL'
          ? '2px solid hsl(0 78% 58%)'
          : svc.healthStatus === 'DEGRADED'
            ? '2px solid hsl(38 92% 50%)'
            : '1px solid hsl(192 95% 48%)',
      background: 'hsl(218 38% 8%)',
      color: '#f8fafc',
    },
  }));

  const edges: Edge[] = services.slice(0, -1).map((svc, idx) => ({
    id: `e-${svc.name}-${services[idx + 1]!.name}`,
    source: svc.name,
    target: services[idx + 1]!.name,
    animated: svc.healthStatus !== 'HEALTHY' || services[idx + 1]!.healthStatus !== 'HEALTHY',
  }));

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Service Map</h1>
          <p className="text-xs text-muted-foreground">
            Interactive service dependency topology, health status, and error propagation paths.
          </p>
        </div>

        <Panel title="Service Dependency Topology">
          {servicesQuery.isLoading ? (
            <LoadingSkeleton rows={4} />
          ) : services.length === 0 ? (
            <EmptyState
              title="No services discovered"
              description="Ingest logs or run a Simulator scenario to map service relationships."
            />
          ) : (
            <div className="h-72 w-full rounded-md border border-border bg-background">
              <ReactFlow nodes={nodes} edges={edges} fitView>
                <Background />
                <Controls />
              </ReactFlow>
            </div>
          )}
        </Panel>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((svc) => (
            <div key={svc.id} className="rounded-lg border border-border bg-card p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Server className="h-4 w-4 text-primary" />
                  <span className="font-mono text-sm font-semibold">{svc.name}</span>
                </div>
                <StatusBadge value={svc.healthStatus} />
              </div>
              <div className="mt-3 text-xs text-muted-foreground">
                Total Errors:{' '}
                <span className="font-mono font-medium text-foreground tabular-nums">
                  {svc.errorCount}
                </span>
              </div>
              <div className="mt-1 text-xs text-muted-foreground">
                Last Seen: {new Date(svc.lastSeenAt).toLocaleString()}
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
