'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Mail, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AppShell } from '@/components/app-shell';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Panel } from '@/components/ui/Panel';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/Toast';
import { apiRequest } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';

interface NotificationPref {
  securityAlerts: boolean;
  incidentCompleted: boolean;
  criticalIncidents: boolean;
  reportReady: boolean;
  aiExecution: boolean;
  teamNotifications: boolean;
  systemAnnouncements: boolean;
  frequency: 'INSTANT' | 'DAILY_DIGEST';
  unsubscribedOptional: boolean;
}

interface EmailMonitoringPayload {
  counts: {
    queued: number;
    accepted: number;
    delivered: number;
    failed: number;
    bounced: number;
  };
  recent: Array<{
    id: string;
    eventType: string;
    templateId: string;
    status: string;
    retryCount: number;
    errorMessage?: string;
    provider: string;
    createdAt: string;
  }>;
}

export default function SettingsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const { accessToken, workspaces, activeWorkspaceId } = useAuthStore();
  const [unsubscribeConfirmOpen, setUnsubscribeConfirmOpen] = useState(false);

  useEffect(() => {
    if (!accessToken) router.replace('/login');
  }, [accessToken, router]);

  const activeWs = workspaces.find((w) => w.id === activeWorkspaceId);
  const isAdmin = activeWs?.role === 'OWNER' || activeWs?.role === 'ADMIN';

  const prefQuery = useQuery({
    queryKey: ['notification-prefs', accessToken],
    queryFn: () =>
      apiRequest<{ data: NotificationPref }>('/notifications/preferences', {
        token: accessToken,
      }),
    enabled: Boolean(accessToken),
  });

  const monitorQuery = useQuery({
    queryKey: ['email-monitoring', activeWorkspaceId],
    queryFn: () =>
      apiRequest<{ data: EmailMonitoringPayload }>('/notifications/email/monitoring', {
        token: accessToken,
        workspaceId: activeWorkspaceId,
      }),
    enabled: Boolean(accessToken && activeWorkspaceId && isAdmin),
  });

  const prefMutation = useMutation({
    mutationFn: (patch: Partial<NotificationPref>) =>
      apiRequest('/notifications/preferences', {
        method: 'PATCH',
        token: accessToken,
        body: JSON.stringify(patch),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notification-prefs'] });
      notify('Notification preferences saved', 'success');
    },
  });

  const retryMutation = useMutation({
    mutationFn: (emailId: string) =>
      apiRequest(`/notifications/email/${emailId}/retry`, {
        method: 'POST',
        token: accessToken,
        workspaceId: activeWorkspaceId,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-monitoring'] });
      notify('Email retry executed', 'info');
    },
  });

  if (!accessToken) return null;

  const pref = prefQuery.data?.data;

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Settings &amp; Notifications</h1>
            <p className="text-xs text-muted-foreground">
              Workspace configuration, email notification preferences, and delivery monitoring.
            </p>
          </div>
          <Link
            href="/onboarding"
            className="rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium hover:bg-muted"
          >
            Restart Onboarding Tutorial
          </Link>
        </div>

        <Panel title="Workspace Configuration">
          <div className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <div className="text-xs text-muted-foreground">Workspace ID</div>
              <div className="mt-1 font-mono text-xs">{activeWs?.id}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Your Role</div>
              <div className="mt-1 font-medium">{activeWs?.role}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Sender Identity</div>
              <div className="mt-1 font-mono text-xs">nexusoperations001@gmail.com</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Error Spike Threshold</div>
              <div className="mt-1 text-xs">10 errors / batch</div>
            </div>
          </div>
        </Panel>

        <Panel
          title="Email Notification Preferences"
          subtitle="Security-critical alerts remain active; optional notifications can be customized."
          actions={<Bell className="h-4 w-4 text-primary" />}
        >
          {pref && (
            <div className="space-y-3 text-xs">
              {(
                [
                  ['criticalIncidents', 'Critical Incident Alerts (Recommended)'],
                  ['incidentCompleted', 'Incident Analysis Completed Emails'],
                  ['reportReady', 'Report Ready Notifications'],
                  ['teamNotifications', 'Team Invitations & Collaboration'],
                  ['aiExecution', 'AI Execution & Provider Alerts'],
                  ['systemAnnouncements', 'System Announcements'],
                  ['unsubscribedOptional', 'Unsubscribe from all optional notifications'],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-center justify-between rounded border border-border bg-background px-3 py-2"
                >
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(pref[key])}
                    onChange={(e) => {
                      if (key === 'unsubscribedOptional' && e.target.checked) {
                        setUnsubscribeConfirmOpen(true);
                      } else {
                        prefMutation.mutate({ [key]: e.target.checked });
                      }
                    }}
                  />
                </label>
              ))}
            </div>
          )}
        </Panel>

        {isAdmin && (
          <Panel
            title="Email Delivery Monitoring (Admin)"
            subtitle="Track queued, accepted, failed, and retried transactional emails."
            actions={<Mail className="h-4 w-4 text-primary" />}
          >
            <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
              {Object.entries(monitorQuery.data?.data.counts ?? {}).map(([k, v]) => (
                <div key={k} className="rounded border border-border bg-background p-2.5 text-center">
                  <div className="text-[10px] uppercase text-muted-foreground">{k}</div>
                  <div className="font-mono text-lg font-bold tabular-nums">{v}</div>
                </div>
              ))}
            </div>
            <div className="divide-y divide-border text-xs">
              {(monitorQuery.data?.data.recent ?? []).map((ev) => (
                <div key={ev.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <div>
                    <span className="font-mono font-semibold">{ev.eventType}</span>
                    <span className="ml-2 text-muted-foreground">({ev.templateId})</span>
                    {ev.errorMessage && (
                      <div className="text-[11px] text-destructive">{ev.errorMessage}</div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] text-muted-foreground">
                      retries: {ev.retryCount}
                    </span>
                    <StatusBadge value={ev.status} />
                    {ev.status === 'FAILED' && (
                      <button
                        type="button"
                        onClick={() => retryMutation.mutate(ev.id)}
                        className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-[11px] hover:bg-muted"
                      >
                        <RotateCcw className="h-3 w-3" /> Retry
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        )}

        <ConfirmDialog
          open={unsubscribeConfirmOpen}
          destructive
          loading={prefMutation.isPending}
          onClose={() => setUnsubscribeConfirmOpen(false)}
          onConfirm={() => {
            prefMutation.mutate(
              { unsubscribedOptional: true },
              { onSettled: () => setUnsubscribeConfirmOpen(false) },
            );
          }}
          title="Unsubscribe from optional emails?"
          description="You will stop receiving incident analysis, report, and team emails. Security-critical alerts will remain enabled."
          confirmLabel="Unsubscribe"
        />
      </div>
    </AppShell>
  );
}
