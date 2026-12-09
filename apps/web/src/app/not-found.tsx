'use client';

import Link from 'next/link';
import { FileQuestion } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6 text-center text-foreground">
      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-card text-primary">
        <FileQuestion className="h-6 w-6" />
      </div>
      <h1 className="mt-4 text-2xl font-bold tracking-tight">Page not found</h1>
      <p className="mt-2 max-w-md text-xs text-muted-foreground">
        We couldn&apos;t find the requested TraceMind page or investigation resource.
      </p>
      <div className="mt-6 flex gap-3">
        <Link
          href="/"
          className="rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
        >
          Return to Overview
        </Link>
        <Link
          href="/help"
          className="rounded-md border border-border bg-card px-4 py-2 text-xs font-medium hover:bg-muted"
        >
          Open Help Center
        </Link>
      </div>
    </div>
  );
}
