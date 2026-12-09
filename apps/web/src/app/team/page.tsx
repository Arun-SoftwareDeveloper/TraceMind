'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { UserPlus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { WorkspaceRole } from '@tracemind/types';
import { AppShell } from '@/components/app-shell';
import { AppButton } from '@/components/ui/AppButton';
import { AppInput } from '@/components/ui/AppInput';
import { AppSelect } from '@/components/ui/AppSelect';
import { Panel } from '@/components/ui/Panel';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiRequest } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';

interface WorkspaceDetail {
  id: string;
  name: string;
  role: WorkspaceRole;
  members: Array<{
    userId: string;
    name: string;
    email: string;
    role: WorkspaceRole;
  }>;
}

export default function TeamPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { accessToken, activeWorkspaceId } = useAuthStore();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'ADMIN' | 'DEVELOPER' | 'VIEWER'>('DEVELOPER');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken) router.replace('/login');
  }, [accessToken, router]);

  const wsQuery = useQuery({
    queryKey: ['workspace-detail', activeWorkspaceId],
    queryFn: () =>
      apiRequest<{ data: WorkspaceDetail }>(`/workspaces/${activeWorkspaceId}`, {
        token: accessToken,
      }),
    enabled: Boolean(accessToken && activeWorkspaceId),
  });

  const inviteMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/workspaces/${activeWorkspaceId}/invitations`, {
        method: 'POST',
        token: accessToken,
        body: JSON.stringify({ email, role }),
      }),
    onSuccess: () => {
      setEmail('');
      setError(null);
      queryClient.invalidateQueries({ queryKey: ['workspace-detail'] });
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : 'Invitation failed');
    },
  });

  if (!accessToken) return null;

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Team &amp; RBAC</h1>
          <p className="text-xs text-muted-foreground">
            Manage workspace members and role-based permissions.
          </p>
        </div>

        <Panel
          title="Invite Member"
          actions={<UserPlus className="h-4 w-4 text-primary" />}
        >
          {error && <p className="mb-2 text-xs text-destructive">{error}</p>}
          <div className="flex flex-wrap items-center gap-2">
            <AppInput
              type="email"
              className="flex-1 min-w-[200px]"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="teammate@company.com"
            />
            <AppSelect
              ariaLabel="Member role"
              className="w-36"
              value={role}
              onChange={(v) => setRole(v as 'ADMIN' | 'DEVELOPER' | 'VIEWER')}
              options={[
                { value: 'ADMIN', label: 'ADMIN' },
                { value: 'DEVELOPER', label: 'DEVELOPER' },
                { value: 'VIEWER', label: 'VIEWER' },
              ]}
            />
            <AppButton
              disabled={!email}
              loading={inviteMutation.isPending}
              onClick={() => inviteMutation.mutate()}
            >
              Invite
            </AppButton>
          </div>
        </Panel>

        <div className="divide-y divide-border rounded-lg border border-border bg-card">
          {(wsQuery.data?.data.members ?? []).map((m) => (
            <div key={m.userId} className="flex items-center justify-between p-4 text-sm">
              <div>
                <div className="font-medium">{m.name}</div>
                <div className="text-xs text-muted-foreground">{m.email}</div>
              </div>
              <StatusBadge value={m.role} />
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
