'use client';

import { ArrowRight, BookOpen, CheckCircle2, Compass, RotateCcw, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { AppShell } from '@/components/app-shell';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Panel } from '@/components/ui/Panel';
import { useAuthStore } from '@/store/auth-store';

const CONCEPTS = [
  {
    term: 'Logs',
    simple: 'Timestamped text or JSON records written by your application when something happens.',
    example: 'payment-service: Connection acquisition timeout after 5000ms (LOG-1004)',
  },
  {
    term: 'Events',
    simple: 'Significant state changes or anomalies extracted from logs (like HTTP 500s or OOM alerts).',
    example: 'Circuit breaker OPEN for db-primary',
  },
  {
    term: 'Traces',
    simple: 'The end-to-end journey of a single user request across multiple microservices.',
    example: 'api-gateway → payment-service → pg-primary (Trace ID: TRC-102)',
  },
  {
    term: 'Metrics',
    simple: 'Numeric measurements over time such as error counts, latency (ms), and health scores.',
    example: 'Error rate spiked to 15.9% at 10:30:12 UTC',
  },
];

const STEPS = [
  {
    title: '1. Connect or Simulate Telemetry',
    desc: 'Upload JSON/CSV/TXT logs, paste raw logs, or click Scenario A–F in Log Explorer to generate realistic demo data.',
    href: '/logs',
    cta: 'Open Log Explorer',
  },
  {
    title: '2. Review Detected Incidents',
    desc: 'TraceMind automatically groups error spikes, timeouts, and DB failures into prioritized Incidents.',
    href: '/incidents',
    cta: 'View Incidents',
  },
  {
    title: '3. Explore Traces & Service Map',
    desc: 'Follow Trace IDs in Trace Explorer and inspect upstream/downstream blast radius in Service Map.',
    href: '/traces',
    cta: 'Open Trace Explorer',
  },
  {
    title: '4. Run the 6-Agent AI Detective',
    desc: 'Launch an AI Investigation to reconstruct the timeline, rank root cause hypotheses, and inspect clickable LOG-xxxx evidence.',
    href: '/investigations',
    cta: 'Open AI Investigation',
  },
  {
    title: '5. Verify & Export Report',
    desc: 'Approve remediation steps, complete the Verification Checklist, and export a Markdown or JSON post-mortem.',
    href: '/reports',
    cta: 'View Reports',
  },
];

export default function OnboardingPage() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [restartOpen, setRestartOpen] = useState(false);

  const toggleStep = (idx: number) => {
    setCompletedSteps((prev) =>
      prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx],
    );
  };

  const content = (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">
            <Compass className="h-3 w-3" /> Guided First-Time Experience
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight">Welcome to TraceMind</h1>
          <p className="text-xs text-muted-foreground">
            Learn the core observability concepts and complete your first incident investigation in 5
            minutes.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRestartOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium hover:bg-muted"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Restart Tutorial
        </button>
      </div>

      {/* Plain-Language Concepts */}
      <Panel
        title="Observability in Plain Language"
        subtitle="New to incident investigation? Here is what the four telemetry signals mean."
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {CONCEPTS.map((c) => (
            <div key={c.term} className="rounded-lg border border-border bg-background p-3.5">
              <div className="text-sm font-semibold text-primary">{c.term}</div>
              <p className="mt-1 text-xs text-foreground">{c.simple}</p>
              <div className="mt-2 rounded bg-muted/60 px-2.5 py-1.5 font-mono text-[11px] text-muted-foreground">
                {c.example}
              </div>
            </div>
          ))}
        </div>
      </Panel>

      {/* Visual Cascade Diagram */}
      <Panel title="How Failures Cascade Across Services">
        <div className="grid items-center gap-4 lg:grid-cols-2">
          <img
            src="/illustrations/service-cascade.svg"
            alt="Diagram showing api-gateway cascading failure from payment-service database pool exhaustion"
            className="w-full rounded-lg border border-border"
          />
          <img
            src="/illustrations/ai-detective-pipeline.svg"
            alt="6-agent AI investigation pipeline with Evidence Grounding Verifier"
            className="w-full rounded-lg border border-border"
          />
        </div>
      </Panel>

      {/* Interactive 5-Step Guided Tour */}
      <Panel
        title="Guided First Investigation Checklist"
        subtitle={`${completedSteps.length} of ${STEPS.length} steps completed`}
      >
        <div className="space-y-3">
          {STEPS.map((st, idx) => {
            const done = completedSteps.includes(idx);
            return (
              <div
                key={st.title}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-background p-3.5"
              >
                <button
                  type="button"
                  onClick={() => toggleStep(idx)}
                  className="flex items-start gap-3 text-left"
                >
                  <CheckCircle2
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      done ? 'text-success' : 'text-muted-foreground'
                    }`}
                  />
                  <div>
                    <div className={`text-sm font-semibold ${done ? 'line-through opacity-60' : ''}`}>
                      {st.title}
                    </div>
                    <div className="text-xs text-muted-foreground">{st.desc}</div>
                  </div>
                </button>
                <Link
                  href={accessToken ? st.href : '/login'}
                  className="inline-flex items-center gap-1 rounded-md border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/20"
                >
                  {st.cta} <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            );
          })}
        </div>
      </Panel>

      <div className="flex flex-wrap gap-3">
        <Link
          href="/help"
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-4 py-2 text-xs font-medium hover:bg-muted"
        >
          <BookOpen className="h-3.5 w-3.5" /> Open Help Center
        </Link>
        <Link
          href="/engineering"
          className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
        >
          <Sparkles className="h-3.5 w-3.5" /> Recruiter &amp; Engineering Highlights
        </Link>
      </div>
      <ConfirmDialog
        open={restartOpen}
        onClose={() => setRestartOpen(false)}
        onConfirm={() => {
          setCompletedSteps([]);
          setRestartOpen(false);
        }}
        title="Restart onboarding tutorial?"
        description="This will reset your completed onboarding checklist steps."
        confirmLabel="Restart"
      />
    </div>
  );

  return accessToken ? <AppShell>{content}</AppShell> : <div className="min-h-screen bg-background p-6">{content}</div>;
}
