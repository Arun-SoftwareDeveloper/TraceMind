'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { AppShell } from '@/components/app-shell';
import { EmptyState, LoadingSkeleton } from '@/components/ui/FeedbackStates';
import { Panel } from '@/components/ui/Panel';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiRequest } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';

interface InvSummary {
  _id: string;
  status: string;
  aiProvider: string;
  createdAt: string;
  incidentId?: {
    title: string;
    severity: string;
    affectedServices: string[];
  };
}

export default function RcaPage() {
  const router = useRouter();
  const { accessToken, activeWorkspaceId } = useAuthStore();

  useEffect(() => {
    if (!accessToken) router.replace('/login');
  }, [accessToken, router]);

  const invQuery = useQuery({
    queryKey: ['rca-investigations', activeWorkspaceId],
    queryFn: () =>
      apiRequest<{ data: InvSummary[] }>('/investigations', {
        token: accessToken,
        workspaceId: activeWorkspaceId,
      }),
    enabled: Boolean(accessToken && activeWorkspaceId),
  });

  if (!accessToken) return null;

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Root Cause Analysis</h1>
          <p className="text-xs text-muted-foreground">
            Evidence-backed AI hypotheses clearly separated from confirmed telemetry findings.
          </p>
        </div>

        <Panel>
          {invQuery.isLoading ? (
            <LoadingSkeleton rows={4} />
          ) : (invQuery.data?.data ?? []).length === 0 ? (
            <EmptyState
              title="No Root Cause Analyses yet"
              description="Run an AI Investigation on any detected incident to generate ranked hypotheses."
              action={
                <Link
                  href="/investigations"
                  className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground"
                >
                  Go to AI Investigation
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-border">
              {invQuery.data?.data.map((inv) => (
                <div
                  key={inv._id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-ai" />
                      <span className="text-sm font-semibold">
                        {inv.incidentId?.title ?? 'Root Cause Investigation'}
                      </span>
                      <StatusBadge value={inv.status} />
                    </div>
                    <div className="font-mono text-[11px] text-muted-foreground">
                      Services: {inv.incidentId?.affectedServices?.join(', ') || 'N/A'} • Provider:{' '}
                      {inv.aiProvider}
                    </div>
                  </div>
                  <Link
                    href={`/investigations/${inv._id}`}
                    className="inline-flex items-center gap-1 rounded border border-primary/40 bg-primary/10 px-3 py-1.5 font-medium text-primary hover:bg-primary/20"
                  >
                    Inspect Hypotheses & Evidence <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </AppShell>
  );
}
