'use client';

import { HelpCircle } from 'lucide-react';
import { useState } from 'react';
import { AppShell } from '@/components/app-shell';
import { Panel } from '@/components/ui/Panel';
import { useAuthStore } from '@/store/auth-store';

const FAQS = [
  {
    q: 'Does TraceMind require paid OpenAI or Gemini API keys?',
    a: 'No. TraceMind supports local Ollama models and includes a built-in Deterministic Rule-Assisted Fallback so demos and evaluations work out-of-the-box at zero cost.',
  },
  {
    q: 'How does TraceMind prevent AI hallucinations?',
    a: 'Every hypothesis passes through an Evidence Grounding Verifier that checks cited LOG-xxxx IDs against MongoDB. Unverified IDs are stripped, and unsupported claims are downgraded to INCONCLUSIVE.',
  },
  {
    q: 'Are uploaded logs safe from secret leaks or prompt injection?',
    a: 'Yes. Secrets (Bearer tokens, AWS keys, DB URIs) are redacted before persistence, and log content is wrapped in <UNTRUSTED_LOG_DATA> delimiters during AI analysis.',
  },
  {
    q: 'What is marked as Demo / Simulated data?',
    a: 'All synthetic incident scenarios (A–F) are tagged with [SIMULATED] in titles and SIM badges in Log Explorer so they are never confused with real production telemetry.',
  },
];

export default function HelpPage() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const [query, setQuery] = useState('');

  const filtered = FAQS.filter((f) =>
    `${f.q} ${f.a}`.toLowerCase().includes(query.toLowerCase()),
  );

  const body = (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Help Center</h1>
        <p className="text-xs text-muted-foreground">
          Workflows, security guarantees, and frequently asked questions.
        </p>
      </div>

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search help topics..."
        className="w-full rounded-md border border-border bg-card px-3.5 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
      />

      <Panel title="Core Investigation Workflows">
        <div className="grid gap-3 text-xs sm:grid-cols-2">
          <div className="rounded border border-border bg-background p-3">
            <div className="font-semibold text-primary">Workflow A — First Investigation</div>
            <p className="mt-1 text-muted-foreground">
              Overview → Incidents → Timeline → Logs → Traces → Root Cause → Verification.
            </p>
          </div>
          <div className="rounded border border-border bg-background p-3">
            <div className="font-semibold text-primary">Workflow B — Service Failure</div>
            <p className="mt-1 text-muted-foreground">
              Service Map → Inspect degraded node → Correlated traces → Evidence → Report.
            </p>
          </div>
          <div className="rounded border border-border bg-background p-3">
            <div className="font-semibold text-primary">Workflow C — AI Detective</div>
            <p className="mt-1 text-muted-foreground">
              AI Investigation → 6-Agent Pipeline → Grounded Hypotheses → Confidence &amp; Actions.
            </p>
          </div>
          <div className="rounded border border-border bg-background p-3">
            <div className="font-semibold text-primary">Workflow D — Fix Verification</div>
            <p className="mt-1 text-muted-foreground">
              Fix Recommendations → Approve → Verification Checklist → Export Markdown/JSON Report.
            </p>
          </div>
        </div>
      </Panel>

      <Panel title="Frequently Asked Questions">
        <div className="space-y-3">
          {filtered.map((item) => (
            <div key={item.q} className="rounded-lg border border-border bg-background p-3.5 text-xs">
              <div className="flex items-center gap-2 font-semibold text-foreground">
                <HelpCircle className="h-3.5 w-3.5 text-primary" />
                {item.q}
              </div>
              <p className="mt-1.5 text-muted-foreground">{item.a}</p>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );

  return accessToken ? <AppShell>{body}</AppShell> : <div className="min-h-screen bg-background p-6">{body}</div>;
}
