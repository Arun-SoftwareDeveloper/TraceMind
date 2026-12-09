'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bot, Play, Search, Send } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import type { EvidenceRef, IncidentDTO } from '@tracemind/types';
import { AppShell } from '@/components/app-shell';
import { Panel } from '@/components/ui/Panel';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiRequest } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';

interface InvestigationListItem {
  _id: string;
  status: string;
  currentStage: string;
  aiProvider: string;
  durationMs: number;
  createdAt: string;
  incidentId?: {
    _id: string;
    title: string;
    severity: string;
    affectedServices: string[];
  };
}

interface AskResponse {
  data: {
    answer: string;
    confidence: string;
    evidenceRefs: EvidenceRef[];
  };
}

function InvestigationsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { accessToken, activeWorkspaceId } = useAuthStore();
  const preselectedIncidentId = searchParams.get('incidentId');

  const [question, setQuestion] = useState('');
  const [qaHistory, setQaHistory] = useState<
    Array<{ question: string; answer: string; confidence: string; evidenceRefs: EvidenceRef[] }>
  >([]);

  useEffect(() => {
    if (!accessToken) router.replace('/login');
  }, [accessToken, router]);

  const invQuery = useQuery({
    queryKey: ['investigations', activeWorkspaceId],
    queryFn: () =>
      apiRequest<{ data: InvestigationListItem[] }>('/investigations', {
        token: accessToken,
        workspaceId: activeWorkspaceId,
      }),
    enabled: Boolean(accessToken && activeWorkspaceId),
  });

  const incidentsQuery = useQuery({
    queryKey: ['incidents-for-inv', activeWorkspaceId],
    queryFn: () =>
      apiRequest<{ data: IncidentDTO[] }>('/incidents?limit=20', {
        token: accessToken,
        workspaceId: activeWorkspaceId,
      }),
    enabled: Boolean(accessToken && activeWorkspaceId),
  });

  const startMutation = useMutation({
    mutationFn: (incidentId: string) =>
      apiRequest<{ data: { _id: string } }>('/investigations', {
        method: 'POST',
        token: accessToken,
        workspaceId: activeWorkspaceId,
        body: JSON.stringify({ incidentId }),
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['investigations'] });
      router.push(`/investigations/${res.data._id}`);
    },
  });

  const askMutation = useMutation({
    mutationFn: (q: string) =>
      apiRequest<AskResponse>('/investigations/ask', {
        method: 'POST',
        token: accessToken,
        workspaceId: activeWorkspaceId,
        body: JSON.stringify({ question: q }),
      }),
    onSuccess: (res, q) => {
      setQaHistory((prev) => [
        {
          question: q,
          answer: res.data.answer,
          confidence: res.data.confidence,
          evidenceRefs: res.data.evidenceRefs,
        },
        ...prev,
      ]);
      setQuestion('');
    },
  });

  useEffect(() => {
    if (preselectedIncidentId && accessToken && activeWorkspaceId && !startMutation.isPending) {
      startMutation.mutate(preselectedIncidentId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preselectedIncidentId]);

  if (!accessToken) return null;

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">AI Investigation</h1>
          <p className="text-xs text-muted-foreground">
            Ask evidence-backed questions about ingested telemetry or launch the 6-agent pipeline.
          </p>
        </div>

        {/* Conversational Evidence-Backed AI Q&A */}
        <Panel
          title="Ask TraceMind Detective"
          subtitle="Answers are strictly grounded in workspace logs — never fabricated."
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (question.trim()) askMutation.mutate(question.trim());
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g., Why did payment-service fail or which trace timed out?"
              className="flex-1 rounded-md border border-border bg-background px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-primary"
            />
            <button
              type="submit"
              disabled={!question.trim() || askMutation.isPending}
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {askMutation.isPending ? 'Analyzing...' : 'Ask'}
            </button>
          </form>

          {qaHistory.length > 0 && (
            <div className="mt-4 space-y-3">
              {qaHistory.map((item, i) => (
                <div
                  key={i}
                  className="rounded-lg border border-border bg-background p-3 text-xs space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-foreground">Q: {item.question}</span>
                    <StatusBadge value={item.confidence} />
                  </div>
                  <div className="flex items-start gap-2 text-muted-foreground">
                    <Bot className="mt-0.5 h-4 w-4 shrink-0 text-ai" />
                    <span>{item.answer}</span>
                  </div>
                  {item.evidenceRefs.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {item.evidenceRefs.map((ref) => (
                        <span
                          key={ref.entryCode}
                          className="rounded border border-primary/30 bg-primary/10 px-2 py-0.5 font-mono text-[10px] text-primary"
                        >
                          {ref.entryCode} ({ref.service})
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Panel>

        {/* Launch New Investigation */}
        <Panel title="Start 6-Agent Investigation from Incident">
          <div className="space-y-2">
            {(incidentsQuery.data?.data ?? []).length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No incidents detected yet. Go to{' '}
                <Link href="/logs" className="text-primary underline">
                  Log Explorer
                </Link>{' '}
                first.
              </p>
            ) : (
              incidentsQuery.data?.data.map((inc) => (
                <div
                  key={inc.id}
                  className="flex items-center justify-between rounded border border-border bg-background px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <StatusBadge value={inc.severity} />
                    <span className="font-medium">{inc.title}</span>
                  </div>
                  <button
                    type="button"
                    disabled={startMutation.isPending}
                    onClick={() => startMutation.mutate(inc.id)}
                    className="flex items-center gap-1.5 rounded bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
                  >
                    <Play className="h-3 w-3" />
                    {startMutation.isPending ? 'Investigating...' : 'Run AI Detective'}
                  </button>
                </div>
              ))
            )}
          </div>
        </Panel>

        {/* Past Investigations */}
        <Panel title="Investigation History">
          <div className="divide-y divide-border">
            {(invQuery.data?.data ?? []).length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No investigations yet.
              </p>
            ) : (
              invQuery.data?.data.map((inv) => (
                <Link
                  key={inv._id}
                  href={`/investigations/${inv._id}`}
                  className="flex items-center justify-between py-3 text-sm hover:bg-muted/30"
                >
                  <div className="flex items-center gap-3">
                    <Search className="h-4 w-4 text-primary" />
                    <div>
                      <div className="font-medium">
                        {inv.incidentId?.title ?? 'Incident Investigation'}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Status: {inv.status} • Provider: {inv.aiProvider} • {inv.durationMs}ms
                      </div>
                    </div>
                  </div>
                  <span className="rounded border border-border px-2.5 py-1 text-xs">
                    Open Workspace
                  </span>
                </Link>
              ))
            )}
          </div>
        </Panel>
      </div>
    </AppShell>
  );
}

export default function InvestigationsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm">Loading...</div>}>
      <InvestigationsContent />
    </Suspense>
  );
}
