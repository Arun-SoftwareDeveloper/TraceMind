import Link from 'next/link';
import { Activity, CheckCircle2, GitBranch, ShieldAlert, Zap } from 'lucide-react';

export default function WelcomePage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2 font-semibold">
            <Activity className="h-5 w-5 text-primary" />
            TraceMind
          </div>
          <div className="flex items-center gap-4 text-sm">
            <Link href="/pricing" className="text-muted-foreground hover:text-foreground">
              Pricing
            </Link>
            <Link href="/login" className="text-muted-foreground hover:text-foreground">
              Sign in
            </Link>
            <Link
              href="/register"
              className="rounded-md bg-primary px-3.5 py-1.5 font-medium text-primary-foreground hover:opacity-90"
            >
              Start Free
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-20 text-center">
        <span className="inline-block rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          AI Incident Detective Platform
        </span>
        <h1 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl">
          From production chaos to clear answers.
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground">
          Upload application logs or run a 1-click incident simulation. TraceMind orchestrates six
          specialized AI agents to reconstruct timelines, map service dependencies, and cite exact
          log evidence—never guessing when data is missing.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link
            href="/register"
            className="rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            Launch Demo Workspace
          </Link>
          <Link
            href="/pricing"
            className="rounded-md border border-border px-5 py-2.5 text-sm font-medium hover:bg-muted"
          >
            View SaaS Plans
          </Link>
        </div>

        <div className="mt-16 grid gap-6 text-left sm:grid-cols-3">
          <Feature
            icon={Zap}
            title="Evidence-Backed AI"
            desc="Every root cause hypothesis cites verifiable LOG-xxxx IDs, timestamps, and trace IDs."
          />
          <Feature
            icon={GitBranch}
            title="Service Dependency Graph"
            desc="Visualize cascading upstream and downstream failures with interactive React Flow graphs."
          />
          <Feature
            icon={ShieldAlert}
            title="Zero-Trust Log Security"
            desc="Automatic secret redaction and prompt-injection delimiters protect sensitive telemetry."
          />
        </div>
      </main>
    </div>
  );
}

function Feature({
  icon: Icon,
  title,
  desc,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <Icon className="h-5 w-5 text-primary" />
      <h2 className="mt-3 text-sm font-semibold">{title}</h2>
      <p className="mt-1 text-xs text-muted-foreground">{desc}</p>
      <div className="mt-3 flex items-center gap-1 text-[11px] text-emerald-500">
        <CheckCircle2 className="h-3.5 w-3.5" /> Production-ready
      </div>
    </div>
  );
}
