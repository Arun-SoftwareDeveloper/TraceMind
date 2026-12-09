'use client';

import Link from 'next/link';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6 text-center text-foreground">
      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-destructive/40 bg-destructive/10 text-destructive">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h1 className="mt-4 text-xl font-bold tracking-tight">Something went wrong on our end</h1>
      <p className="mt-2 max-w-md text-xs text-muted-foreground">
        An unexpected error interrupted this view. Your workspace data is safe.
      </p>
      <div className="mt-6 flex gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Try again
        </button>
        <Link
          href="/"
          className="rounded-md border border-border bg-card px-4 py-2 text-xs font-medium hover:bg-muted"
        >
          Return to Overview
        </Link>
      </div>
    </div>
  );
}
