'use client';

import Link from 'next/link';
import { Activity, CheckCircle2, GitBranch, Moon, ShieldCheck, Sun, Zap } from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';

export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const { theme, toggleTheme } = useAuthStore();

  return (
    <div className="grid min-h-screen bg-background text-foreground lg:grid-cols-2">
      {/* Left Branding Panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-border bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 p-10 text-slate-100 lg:flex">
        <div className="flex items-center justify-between">
          <Link href="/welcome" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white shadow-lg shadow-blue-600/30">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-semibold tracking-tight">TraceMind</div>
              <div className="text-[11px] text-slate-400">AI Incident Detective</div>
            </div>
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            6-Agent Pipeline Ready
          </span>
        </div>

        <div className="max-w-md space-y-6">
          <h2 className="text-3xl font-bold leading-tight tracking-tight">
            From production chaos to clear answers.
          </h2>
          <p className="text-sm leading-relaxed text-slate-300">
            Stop grepping through megabytes of scattered logs at 2 AM. TraceMind correlates
            timestamps, maps cascading service failures, and cites exact log evidence.
          </p>

          <div className="space-y-3 pt-2">
            <FeatureRow
              icon={Zap}
              title="Evidence-Backed Root Cause"
              desc="Every hypothesis links directly to verified LOG-xxxx entries."
            />
            <FeatureRow
              icon={GitBranch}
              title="Service Dependency Impact"
              desc="Interactive React Flow graphs trace upstream & downstream outages."
            />
            <FeatureRow
              icon={ShieldCheck}
              title="Zero-Trust Secret Redaction"
              desc="Tokens, keys, and DB URIs are masked before storage or AI analysis."
            />
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <CheckCircle2 className="h-4 w-4 text-blue-400" />
          <span>Built with Next.js, Express, MongoDB, Redis & Modular AI</span>
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <div className="flex flex-col justify-between p-6 sm:p-10">
        <div className="flex items-center justify-between lg:justify-end">
          <Link href="/welcome" className="flex items-center gap-2 font-semibold lg:hidden">
            <Activity className="h-5 w-5 text-primary" />
            <span>TraceMind</span>
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="rounded-md border border-border p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        <div className="mx-auto w-full max-w-md py-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
          </div>
          {children}
        </div>

        <div className="text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} TraceMind • AI Incident Investigation Platform
        </div>
      </div>
    </div>
  );
}

function FeatureRow({
  icon: Icon,
  title,
  desc,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-white/10 bg-white/5 p-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
      <div>
        <div className="text-xs font-semibold text-white">{title}</div>
        <div className="text-xs text-slate-400">{desc}</div>
      </div>
    </div>
  );
}
