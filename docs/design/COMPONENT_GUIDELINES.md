# TraceMind Component Guidelines

All UI primitives live under `apps/web/src/components/ui/`:
- **`Panel`:** Forensic container (`bg-card border border-border rounded-lg`) with optional header, icon, and right-aligned action slot.
- **`MetricCard`:** KPI display using `tabular-nums`, semantic icon, and optional status delta.
- **`StatusBadge`:** Semantic pill for `CRITICAL`, `HIGH`, `MEDIUM`, `LOW`, `OPEN`, `INVESTIGATING`, `RESOLVED`, `HEALTHY`, `DEGRADED`, `INCONCLUSIVE`.
- **`EmptyState` / `LoadingSkeleton` / `ErrorBanner`:** Standardized feedback states across all 14 routes.
- **`CommandMenu` (`Ctrl+K` / `⌘K`):** Keyboard-first jump menu across all operational screens.
- **`UserSilhouette`:** Neutral SVG silhouette used whenever no user photo is provided.
