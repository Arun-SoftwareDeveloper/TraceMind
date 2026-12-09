'use client';

import Link from 'next/link';
import { AppShell } from '@/components/app-shell';
import { Panel } from '@/components/ui/Panel';
import { useAuthStore } from '@/store/auth-store';

const SCREENSHOTS = [
  {
    src: '/screenshots/login.png',
    title: '1. Sign In & Recruiter Demo Access',
    desc: 'Split-panel SaaS authentication with password visibility toggle, forgot/reset password flow, and 1-click environment-backed demo login.',
  },
  {
    src: '/screenshots/overview.png',
    title: '2. Command Overview Dashboard',
    desc: 'Incident Health Score, active/resolved KPIs, severity distribution chart, service health matrix, and recent detected incidents.',
  },
  {
    src: '/screenshots/incidents.png',
    title: '3. Incidents Command Table',
    desc: 'Filterable incident triage table with severity indicators, lifecycle status transitions, and 1-click AI investigation launch.',
  },
  {
    src: '/screenshots/logs.png',
    title: '4. Log Explorer & 1-Click Simulator',
    desc: 'Upload JSON/NDJSON/CSV/TXT logs or run deterministic Scenarios A–F with secret redaction and entry detail inspection.',
  },
  {
    src: '/screenshots/traces.png',
    title: '5. Distributed Trace Waterfall',
    desc: 'Span latency bars across microservices, error highlighting, and cross-service correlation paths.',
  },
  {
    src: '/screenshots/services.png',
    title: '6. Service Dependency Map',
    desc: 'Interactive React Flow topology showing service health and cascading failure propagation.',
  },
  {
    src: '/screenshots/investigations.png',
    title: '7. AI Investigation & Conversational Q&A',
    desc: 'Evidence-backed natural-language Q&A plus 6-agent investigation launchpad and history.',
  },
  {
    src: '/screenshots/investigation-workspace.png',
    title: '8. Split-Panel Investigation Workspace',
    desc: 'Ranked root cause hypotheses with clickable LOG-xxxx evidence badges, timeline, service graph, and verification checklist.',
  },
  {
    src: '/screenshots/reports.png',
    title: '9. Incident Reports & Export',
    desc: 'Structured post-mortem reports exportable in Markdown (.md) and JSON (.json).',
  },
];

export default function ShowcasePage() {
  const accessToken = useAuthStore((s) => s.accessToken);

  const content = (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">TraceMind Product Showcase</h1>
          <p className="text-xs text-muted-foreground">
            Real screenshots captured directly from the running TraceMind application.
          </p>
        </div>
        <Link
          href="/login"
          className="rounded-md bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
        >
          Try Live Demo
        </Link>
      </div>

      <div className="grid gap-6">
        {SCREENSHOTS.map((item) => (
          <Panel key={item.src} title={item.title} subtitle={item.desc}>
            <img
              src={item.src}
              alt={item.title}
              className="w-full rounded-lg border border-border object-cover"
            />
          </Panel>
        ))}
      </div>
    </div>
  );

  return accessToken ? <AppShell>{content}</AppShell> : <div className="min-h-screen bg-background p-6">{content}</div>;
}
