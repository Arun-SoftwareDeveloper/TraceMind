'use client';

const VARIANT_MAP: Record<string, string> = {
  CRITICAL: 'border-destructive/40 bg-destructive/15 text-destructive',
  FATAL: 'border-destructive/40 bg-destructive/15 text-destructive',
  HIGH: 'border-red-500/35 bg-red-500/15 text-red-400',
  ERROR: 'border-red-500/35 bg-red-500/15 text-red-400',
  MEDIUM: 'border-warning/40 bg-warning/15 text-warning',
  WARN: 'border-warning/40 bg-warning/15 text-warning',
  DEGRADED: 'border-warning/40 bg-warning/15 text-warning',
  LOW: 'border-primary/35 bg-primary/15 text-primary',
  INFO: 'border-primary/35 bg-primary/15 text-primary',
  OPEN: 'border-warning/40 bg-warning/15 text-warning',
  INVESTIGATING: 'border-ai/40 bg-ai/15 text-ai',
  RESOLVED: 'border-success/40 bg-success/15 text-success',
  HEALTHY: 'border-success/40 bg-success/15 text-success',
  COMPLETED: 'border-success/40 bg-success/15 text-success',
  INCONCLUSIVE: 'border-border bg-muted text-muted-foreground',
  IGNORED: 'border-border bg-muted text-muted-foreground',
};

export function StatusBadge({
  value,
  pulse = false,
}: {
  value: string;
  pulse?: boolean;
}) {
  const style = VARIANT_MAP[value.toUpperCase()] ?? 'border-border bg-muted text-muted-foreground';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${style}`}
    >
      {pulse && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />}
      {value}
    </span>
  );
}
