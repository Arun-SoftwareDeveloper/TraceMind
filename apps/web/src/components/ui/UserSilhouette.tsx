'use client';

/**
 * Neutral user silhouette SVG used whenever no user-provided profile photo exists.
 * Follows TraceMind's Avatar Policy: never render alphabet initials inside circles.
 */
export function UserSilhouette({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <div
      aria-label="User profile"
      className={`inline-flex items-center justify-center rounded-full border border-border bg-muted text-muted-foreground ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-4 w-4"
        aria-hidden="true"
      >
        <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    </div>
  );
}
