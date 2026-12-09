'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plug, Plus, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AppShell } from '@/components/app-shell';
import { AppButton } from '@/components/ui/AppButton';
import { AppInput } from '@/components/ui/AppInput';
import { AppSelect } from '@/components/ui/AppSelect';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ResponsiveGrid } from '@/components/ui/DataGrid';
import { EmptyState, LoadingSkeleton } from '@/components/ui/FeedbackStates';
import { Panel } from '@/components/ui/Panel';
import { useToast } from '@/components/ui/Toast';
import { apiRequest } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';

interface IntegrationDTO {
  id: string;
  type: 'OLLAMA' | 'GEMINI' | 'OPENAI' | 'SLACK' | 'DISCORD' | 'WEBHOOK';
  name: string;
  endpointOrTarget: string;
  isEnabled: boolean;
  createdAt: string;
}

export default function IntegrationsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const { accessToken, activeWorkspaceId } = useAuthStore();

  const [type, setType] = useState<IntegrationDTO['type']>('SLACK');
  const [name, setName] = useState('');
  const [endpointOrTarget, setEndpointOrTarget] = useState('');
  const [pendingDelete, setPendingDelete] = useState<IntegrationDTO | null>(null);

  useEffect(() => {
    if (!accessToken) router.replace('/login');
  }, [accessToken, router]);

  const intQuery = useQuery({
    queryKey: ['integrations', activeWorkspaceId],
    queryFn: () =>
      apiRequest<{ data: IntegrationDTO[] }>('/integrations', {
        token: accessToken,
        workspaceId: activeWorkspaceId,
      }),
    enabled: Boolean(accessToken && activeWorkspaceId),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest('/integrations', {
        method: 'POST',
        token: accessToken,
        workspaceId: activeWorkspaceId,
        body: JSON.stringify({ type, name, endpointOrTarget }),
      }),
    onSuccess: () => {
      setName('');
      setEndpointOrTarget('');
      queryClient.invalidateQueries({ queryKey: ['integrations'] });
      notify('Integration added', 'success');
    },
    onError: (err) => {
      notify(err instanceof Error ? err.message : 'Failed to add integration', 'error');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/integrations/${id}`, {
        method: 'DELETE',
        token: accessToken,
        workspaceId: activeWorkspaceId,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['integrations'] });
      notify('Integration removed', 'info');
    },
  });

  if (!accessToken) return null;

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Integrations</h1>
          <p className="text-xs text-muted-foreground">
            Manage persisted AI provider endpoints and notification webhooks for this workspace.
          </p>
        </div>

        <Panel title="Add Integration" subtitle="Requires ADMIN or OWNER role">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate();
            }}
            className="grid gap-3 sm:grid-cols-4"
          >
            <AppSelect
              ariaLabel="Integration type"
              value={type}
              onChange={(v) => setType(v as IntegrationDTO['type'])}
              options={[
                { value: 'SLACK', label: 'SLACK' },
                { value: 'DISCORD', label: 'DISCORD' },
                { value: 'WEBHOOK', label: 'WEBHOOK' },
                { value: 'OLLAMA', label: 'OLLAMA' },
                { value: 'GEMINI', label: 'GEMINI' },
                { value: 'OPENAI', label: 'OPENAI' },
              ]}
            />
            <AppInput
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Name (e.g. SRE Alerts)"
            />
            <AppInput
              required
              value={endpointOrTarget}
              onChange={(e) => setEndpointOrTarget(e.target.value)}
              placeholder="Webhook URL or Endpoint"
            />
            <AppButton
              type="submit"
              loading={createMutation.isPending}
              leftIcon={<Plus className="h-3.5 w-3.5" />}
            >
              Connect
            </AppButton>
          </form>
        </Panel>

        <Panel title="Connected Integrations">
          {intQuery.isLoading ? (
            <LoadingSkeleton rows={3} />
          ) : (intQuery.data?.data ?? []).length === 0 ? (
            <EmptyState
              title="No integrations configured"
              description="Connect a Slack/Discord webhook or custom AI endpoint above."
            />
          ) : (
            <ResponsiveGrid cols={3}>
              {intQuery.data?.data.map((item) => (
                <div key={item.id} className="rounded-lg border border-border bg-background p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm font-semibold">
                      <Plug className="h-4 w-4 text-primary" />
                      {item.name}
                    </div>
                    <button
                      type="button"
                      aria-label={`Delete ${item.name}`}
                      onClick={() => setPendingDelete(item)}
                      className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-primary">{item.type}</div>
                  <div className="mt-2 truncate font-mono text-[11px] text-muted-foreground">
                    {item.endpointOrTarget}
                  </div>
                </div>
              ))}
            </ResponsiveGrid>
          )}
        </Panel>

        <ConfirmDialog
          open={Boolean(pendingDelete)}
          destructive
          loading={deleteMutation.isPending}
          onClose={() => setPendingDelete(null)}
          onConfirm={() => {
            if (pendingDelete) {
              deleteMutation.mutate(pendingDelete.id, {
                onSettled: () => setPendingDelete(null),
              });
            }
          }}
          title="Remove integration?"
          description={`This will permanently disconnect "${pendingDelete?.name ?? ''}" (${pendingDelete?.type ?? ''}) from this workspace.`}
          confirmLabel="Remove integration"
        />
      </div>
    </AppShell>
  );
}
