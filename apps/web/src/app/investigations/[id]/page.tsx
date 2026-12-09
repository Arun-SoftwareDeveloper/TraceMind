'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckSquare,
  Download,
  GitBranch,
  Link2,
  ShieldCheck,
  Square,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import ReactFlow, { Background, Controls, type Edge, type Node } from 'reactflow';
import 'reactflow/dist/style.css';
import type { EvidenceRef, LogEntryDTO } from '@tracemind/types';
import { io } from 'socket.io-client';
import { AppShell } from '@/components/app-shell';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { apiRequest, downloadReportFile } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';

interface InvestigationDetailPayload {
  investigation: {
    _id: string;
    status: string;
    currentStage: string;
    aiProvider: string;
    durationMs: number;
    incidentId: {
      title: string;
      severity: string;
      affectedServices: string[];
    };
    dependencyGraph: {
      nodes: Array<{ id: string; label: string; status: string }>;
      edges: Array<{ id: string; source: string; target: string; label?: string }>;
    };
  };
  timeline: Array<{
    _id: string;
    timestamp: string;
    service: string;
    eventType: string;
    description: string;
    entryCode: string;
  }>;
  hypotheses: Array<{
    _id: string;
    rank: number;
    title: string;
    explanation: string;
    confidence: string;
    confidenceReason: string;
    evidenceRefs: EvidenceRef[];
  }>;
  recommendations: Array<{
    _id: string;
    action: string;
    debuggingSteps: string[];
    verificationSteps: Array<{ id: string; text: string; completed: boolean }>;
    rollbackNote: string;
    approvalStatus: string;
  }>;
  report: {
    _id: string;
    markdownContent: string;
  } | null;
}

export default function InvestigationWorkspacePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { accessToken, activeWorkspaceId } = useAuthStore();
  const { notify } = useToast();
  const [activeTab, setActiveTab] = useState<'hypotheses' | 'timeline' | 'graph' | 'resolutions' | 'report'>('hypotheses');
  const [selectedEvidence, setSelectedEvidence] = useState<EvidenceRef | null>(null);
  const [pendingRejectRecId, setPendingRejectRecId] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken) router.replace('/login');
  }, [accessToken, router]);

  useEffect(() => {
    if (!accessToken || !activeWorkspaceId || !id) return;
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:4001';
    const socket = io(wsUrl, { auth: { token: accessToken } });
    socket.emit('workspace:join', activeWorkspaceId);
    socket.on('investigation:status', (payload: { investigationId?: string }) => {
      if (payload.investigationId === id) {
        queryClient.invalidateQueries({ queryKey: ['investigation', id] });
      }
    });
    return () => {
      socket.disconnect();
    };
  }, [accessToken, activeWorkspaceId, id, queryClient]);

  const detailQuery = useQuery({
    queryKey: ['investigation', id, activeWorkspaceId],
    queryFn: () =>
      apiRequest<{ data: InvestigationDetailPayload }>(`/investigations/${id}`, {
        token: accessToken,
        workspaceId: activeWorkspaceId,
      }),
    enabled: Boolean(accessToken && activeWorkspaceId && id),
  });

  const focusedLogQuery = useQuery({
    queryKey: ['log-entry', selectedEvidence?.entryCode, activeWorkspaceId],
    queryFn: () =>
      apiRequest<{ data: LogEntryDTO }>(`/logs/${selectedEvidence!.entryCode}`, {
        token: accessToken,
        workspaceId: activeWorkspaceId,
      }),
    enabled: Boolean(accessToken && activeWorkspaceId && selectedEvidence?.entryCode),
  });

  const recMutation = useMutation({
    mutationFn: (payload: {
      recId: string;
      approvalStatus?: 'APPROVED' | 'REJECTED';
      toggleVerificationStepId?: string;
    }) =>
      apiRequest(`/investigations/${id}/recommendations/${payload.recId}`, {
        method: 'PATCH',
        token: accessToken,
        workspaceId: activeWorkspaceId,
        body: JSON.stringify({
          approvalStatus: payload.approvalStatus,
          toggleVerificationStepId: payload.toggleVerificationStepId,
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['investigation', id] });
    },
  });

  if (!accessToken) return null;

  const data = detailQuery.data?.data;
  const inv = data?.investigation;

  const rfNodes: Node[] = (inv?.dependencyGraph.nodes ?? []).map((n, idx) => ({
    id: n.id,
    position: { x: 80 + idx * 220, y: 100 },
    data: { label: `${n.label} (${n.status})` },
    style: {
      borderRadius: 8,
      padding: 10,
      fontSize: 12,
      border: n.status === 'CRITICAL' ? '2px solid #ef4444' : '1px solid #3b82f6',
      background: '#0f172a',
      color: '#f8fafc',
    },
  }));

  const rfEdges: Edge[] = (inv?.dependencyGraph.edges ?? []).map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    label: e.label,
    animated: true,
  }));

  const handleExport = async (format: 'md' | 'json') => {
    if (!data?.report?._id) return;
    try {
      await downloadReportFile({
        reportId: data.report._id,
        format,
        token: accessToken,
        workspaceId: activeWorkspaceId,
      });
      notify(`Exported report as .${format}`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Export failed', 'error');
    }
  };

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-rose-500/20 px-2 py-0.5 text-xs font-semibold text-rose-400">
                {inv?.incidentId?.severity ?? 'INCIDENT'}
              </span>
              <h1 className="text-xl font-semibold">
                {inv?.incidentId?.title ?? 'Loading investigation...'}
              </h1>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              AI Status: <span className="font-medium text-foreground">{inv?.status}</span> •
              Provider: {inv?.aiProvider} • Duration: {inv?.durationMs ?? 0}ms
            </p>
          </div>
          {data?.report && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleExport('md')}
                className="flex items-center gap-1.5 rounded border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted"
              >
                <Download className="h-3.5 w-3.5" /> Export .md
              </button>
              <button
                type="button"
                onClick={() => handleExport('json')}
                className="flex items-center gap-1.5 rounded border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted"
              >
                <Download className="h-3.5 w-3.5" /> Export .json
              </button>
            </div>
          )}
        </div>

        {/* Split Panel */}
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <div className="flex flex-wrap gap-2 border-b border-border pb-2">
              {(
                [
                  ['hypotheses', 'Hypotheses & Evidence'],
                  ['timeline', 'Timeline'],
                  ['graph', 'Service Graph'],
                  ['resolutions', 'Resolutions & Checklist'],
                  ['report', 'Incident Report'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                    activeTab === key
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-muted'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {activeTab === 'hypotheses' && (
              <div className="space-y-3">
                {(data?.hypotheses ?? []).map((h) => (
                  <div key={h._id} className="rounded-lg border border-border bg-card p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold">
                        #{h.rank} {h.title}
                      </span>
                      <span className="rounded bg-primary/15 px-2 py-0.5 text-[11px] font-semibold text-primary">
                        Confidence: {h.confidence}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">{h.explanation}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Reason: {h.confidenceReason}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {h.evidenceRefs.map((ref) => (
                        <button
                          key={ref.entryCode}
                          type="button"
                          onClick={() => setSelectedEvidence(ref)}
                          className="flex items-center gap-1 rounded border border-primary/40 bg-primary/10 px-2 py-0.5 font-mono text-[11px] text-primary hover:bg-primary/20"
                        >
                          <Link2 className="h-3 w-3" />
                          {ref.entryCode} ({ref.service})
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'timeline' && (
              <div className="space-y-2 rounded-lg border border-border bg-card p-4">
                {(data?.timeline ?? []).map((ev) => (
                  <div
                    key={ev._id}
                    className="flex items-start gap-3 border-l-2 border-primary/40 pl-3 text-xs"
                  >
                    <span className="whitespace-nowrap font-mono text-muted-foreground">
                      {new Date(ev.timestamp).toLocaleTimeString()}
                    </span>
                    <span className="rounded bg-muted px-1.5 py-0.5 font-mono">{ev.service}</span>
                    <span>{ev.description}</span>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'graph' && (
              <div className="h-80 rounded-lg border border-border bg-card">
                <div className="flex items-center gap-2 border-b border-border px-3 py-2 text-xs font-medium">
                  <GitBranch className="h-3.5 w-3.5 text-primary" />
                  Service Dependency Impact Graph
                </div>
                <div className="h-72 w-full">
                  <ReactFlow nodes={rfNodes} edges={rfEdges} fitView>
                    <Background />
                    <Controls />
                  </ReactFlow>
                </div>
              </div>
            )}

            {activeTab === 'resolutions' && (
              <div className="space-y-3">
                {(data?.recommendations ?? []).map((rec) => (
                  <div key={rec._id} className="rounded-lg border border-border bg-card p-4 text-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-sm font-semibold">
                        <ShieldCheck className="h-4 w-4 text-primary" />
                        {rec.action}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            recMutation.mutate({ recId: rec._id, approvalStatus: 'APPROVED' })
                          }
                          className={`flex items-center gap-1 rounded border px-2 py-1 ${
                            rec.approvalStatus === 'APPROVED'
                              ? 'border-emerald-500 bg-emerald-500/20 text-emerald-400'
                              : 'border-border'
                          }`}
                        >
                          <ThumbsUp className="h-3 w-3" /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingRejectRecId(rec._id)}
                          className={`flex items-center gap-1 rounded border px-2 py-1 ${
                            rec.approvalStatus === 'REJECTED'
                              ? 'border-rose-500 bg-rose-500/20 text-rose-400'
                              : 'border-border'
                          }`}
                        >
                          <ThumbsDown className="h-3 w-3" /> Reject
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 space-y-1.5">
                      <div className="font-medium text-muted-foreground">Verification Checklist:</div>
                      {rec.verificationSteps.map((step) => (
                        <button
                          key={step.id}
                          type="button"
                          onClick={() =>
                            recMutation.mutate({
                              recId: rec._id,
                              toggleVerificationStepId: step.id,
                            })
                          }
                          className="flex w-full items-center gap-2 rounded bg-background px-2.5 py-1.5 text-left hover:bg-muted"
                        >
                          {step.completed ? (
                            <CheckSquare className="h-4 w-4 text-emerald-500" />
                          ) : (
                            <Square className="h-4 w-4 text-muted-foreground" />
                          )}
                          <span className={step.completed ? 'line-through text-muted-foreground' : ''}>
                            {step.text}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'report' && (
              <div className="rounded-lg border border-border bg-card p-4">
                <pre className="whitespace-pre-wrap font-mono text-xs">
                  {data?.report?.markdownContent ?? 'Report not generated yet.'}
                </pre>
              </div>
            )}
          </div>

          {/* Right Pane: Evidence Explorer */}
          <div className="rounded-lg border border-border bg-card p-4">
            <h2 className="mb-2 text-sm font-semibold">Evidence Explorer</h2>
            {!selectedEvidence ? (
              <p className="text-xs text-muted-foreground">
                Click any evidence badge (e.g. <code className="text-primary">LOG-1004</code>) in a
                hypothesis to inspect the exact underlying log entry.
              </p>
            ) : (
              <div className="space-y-2 text-xs">
                <div className="font-mono font-semibold text-primary">
                  {selectedEvidence.entryCode}
                </div>
                <div className="text-muted-foreground">
                  Service: {selectedEvidence.service} • Level: {selectedEvidence.level}
                </div>
                <pre className="whitespace-pre-wrap rounded bg-muted p-2.5 font-mono">
                  {focusedLogQuery.data?.data.message ?? selectedEvidence.excerpt}
                </pre>
                {focusedLogQuery.data?.data.stackTrace && (
                  <pre className="whitespace-pre-wrap rounded bg-muted p-2.5 font-mono text-red-400">
                    {focusedLogQuery.data.data.stackTrace}
                  </pre>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingRejectRecId)}
        destructive
        loading={recMutation.isPending}
        onClose={() => setPendingRejectRecId(null)}
        onConfirm={() => {
          if (pendingRejectRecId) {
            recMutation.mutate(
              { recId: pendingRejectRecId, approvalStatus: 'REJECTED' },
              { onSettled: () => setPendingRejectRecId(null) },
            );
          }
        }}
        title="Reject AI recommendation?"
        description="This will mark the recommended remediation as rejected for this investigation."
        confirmLabel="Reject fix"
      />
    </AppShell>
  );
}
