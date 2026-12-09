'use client';

import { Cpu, Database, Lock, Server } from 'lucide-react';
import Link from 'next/link';
import { AppShell } from '@/components/app-shell';
import { Panel } from '@/components/ui/Panel';
import { useAuthStore } from '@/store/auth-store';

export default function EngineeringHighlightsPage() {
  const accessToken = useAuthStore((s) => s.accessToken);

  const content = (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Engineering Highlights</h1>
          <p className="text-xs text-muted-foreground">
            System architecture, AI agent orchestration, multi-tenant security, and full-stack
            design for technical reviewers.
          </p>
        </div>
        <Link
          href="/showcase"
          className="rounded-md bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
        >
          View Product Screenshot Showcase
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Panel title="Full-Stack TypeScript Monorepo">
          <div className="flex items-start gap-3 text-xs text-muted-foreground">
            <Server className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p>
              Shared <code>@tracemind/types</code>, <code>@tracemind/validation</code> (Zod), and{' '}
              <code>@tracemind/shared</code> eliminate contract drift across Next.js 15 App Router,
              Express + Socket.IO, and BullMQ background workers.
            </p>
          </div>
        </Panel>

        <Panel title="MongoDB + Redis + MinIO Storage Split">
          <div className="flex items-start gap-3 text-xs text-muted-foreground">
            <Database className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p>
              Raw log files stream to S3/MinIO (with local disk fallback), while normalized{' '}
              <code>log_entries</code> use compound workspace/trace/timestamp indexes and TTL
              retention in MongoDB across 18 collections.
            </p>
          </div>
        </Panel>

        <Panel title="6-Agent AI Pipeline & Evidence Grounding">
          <div className="flex items-start gap-3 text-xs text-muted-foreground">
            <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-ai" />
            <p>
              Supports Ollama, Gemini, OpenAI-compatible APIs, and a deterministic fallback. Every
              hypothesis is checked by <code>verifyAndBuildEvidenceRefs()</code> and downgraded to{' '}
              <code>INCONCLUSIVE</code> if verifiable log citations are missing.
            </p>
          </div>
        </Panel>

        <Panel title="Multi-Tenant RBAC & Prompt-Injection Defense">
          <div className="flex items-start gap-3 text-xs text-muted-foreground">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-success" />
            <p>
              4-tier workspace RBAC (<code>OWNER</code>, <code>ADMIN</code>, <code>DEVELOPER</code>
              , <code>VIEWER</code>), JWT refresh rotation, automatic secret redaction, and{' '}
              <code>&lt;UNTRUSTED_LOG_DATA&gt;</code> delimiters.
            </p>
          </div>
        </Panel>
      </div>

      <Panel title="Architecture & AI Pipeline Diagrams">
        <div className="grid gap-4 lg:grid-cols-2">
          <img
            src="/illustrations/service-cascade.svg"
            alt="TraceMind distributed service failure cascade diagram"
            className="w-full rounded-lg border border-border"
          />
          <img
            src="/illustrations/ai-detective-pipeline.svg"
            alt="TraceMind 6-agent AI investigation pipeline diagram"
            className="w-full rounded-lg border border-border"
          />
        </div>
      </Panel>
    </div>
  );

  return accessToken ? <AppShell>{content}</AppShell> : <div className="min-h-screen bg-background p-6">{content}</div>;
}
