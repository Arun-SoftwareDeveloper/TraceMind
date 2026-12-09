'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Wrench } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { AppShell } from '@/components/app-shell';
import { EmptyState, LoadingSkeleton } from '@/components/ui/FeedbackStates';
import { Panel } from '@/components/ui/Panel';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiRequest } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';

export default function RecommendationsPage() {
  const router = useRouter();
  const { accessToken, activeWorkspaceId } = useAuthStore();

  useEffect(() => {
    if (!accessToken) router.replace('/login');
  }, [accessToken, router]);

  const invQuery = useQuery({
    queryKey: ['rec-investigations', activeWorkspaceId],
    queryFn: () =>
      apiRequest<{
        data: Array<{
          _id: string;
          status: string;
          incidentId?: { title: string; severity: string };
        }>;
      }>('/investigations', {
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
          <h1 className="text-2xl font-bold tracking-tight">Fix Recommendations</h1>
          <p className="text-xs text-muted-foreground">
            Advisory remediation steps, debugging playbooks, and rollback considerations.
          </p>
        </div>

        <Panel>
          {invQuery.isLoading ? (
            <LoadingSkeleton rows={4} />
          ) : (invQuery.data?.data ?? []).length === 0 ? (
            <EmptyState
              title="No fix recommendations yet"
              description="Complete an AI Investigation to review and approve remediation steps."
            />
          ) : (
            <div className="divide-y divide-border">
              {invQuery.data?.data.map((inv) => (
                <div key={inv._id} className="flex items-center justify-between py-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <Wrench className="h-4 w-4 text-primary" />
                    <span className="text-sm font-medium">
                      {inv.incidentId?.title ?? 'Investigation'}
                    </span>
                    <StatusBadge value={inv.status} />
                  </div>
                  <Link
                    href={`/investigations/${inv._id}`}
                    className="inline-flex items-center gap-1 rounded border border-border px-3 py-1.5 hover:bg-muted"
                  >
                    Review & Approve <ArrowRight className="h-3 w-3" />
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
