'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CheckSquare } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { AppShell } from '@/components/app-shell';
import { EmptyState, LoadingSkeleton } from '@/components/ui/FeedbackStates';
import { Panel } from '@/components/ui/Panel';
import { apiRequest } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';

export default function VerificationPage() {
  const router = useRouter();
  const { accessToken, activeWorkspaceId } = useAuthStore();

  useEffect(() => {
    if (!accessToken) router.replace('/login');
  }, [accessToken, router]);

  const invQuery = useQuery({
    queryKey: ['ver-investigations', activeWorkspaceId],
    queryFn: () =>
      apiRequest<{
        data: Array<{ _id: string; incidentId?: { title: string } }>;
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
          <h1 className="text-2xl font-bold tracking-tight">Verification Center</h1>
          <p className="text-xs text-muted-foreground">
            Confirm incident recovery with interactive post-remediation verification checklists.
          </p>
        </div>

        <Panel>
          {invQuery.isLoading ? (
            <LoadingSkeleton rows={4} />
          ) : (invQuery.data?.data ?? []).length === 0 ? (
            <EmptyState
              title="No verification checklists yet"
              description="Run an AI Investigation to generate verification procedures."
            />
          ) : (
            <div className="divide-y divide-border">
              {invQuery.data?.data.map((inv) => (
                <div key={inv._id} className="flex items-center justify-between py-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <CheckSquare className="h-4 w-4 text-success" />
                    <span className="text-sm font-medium">
                      {inv.incidentId?.title ?? 'Investigation Checklist'}
                    </span>
                  </div>
                  <Link
                    href={`/investigations/${inv._id}`}
                    className="inline-flex items-center gap-1 rounded border border-primary/40 bg-primary/10 px-3 py-1.5 text-primary hover:bg-primary/20"
                  >
                    Open Checklist <ArrowRight className="h-3 w-3" />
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
