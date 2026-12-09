# Real Data Source & Mock Removal Audit

## Static / Mock Data Audit Result
- **Removed (`AUD-003`):** `apps/web/src/app/integrations/page.tsx` previously rendered a static `INTEGRATIONS` array. Replaced with MongoDB-backed `Integration` model + `/api/integrations` CRUD endpoints.
- **Dashboard (`/`), Incidents (`/incidents`), Log Explorer (`/logs`), Event Explorer (`/events`), Trace Explorer (`/traces`), Timeline (`/timeline`), Service Map (`/services`), Reports (`/reports`):** All fetch real persisted records from MongoDB via authenticated API calls and render explicit `EmptyState` / `LoadingSkeleton` / `ErrorBanner` states when empty or unreachable.
- **Simulated Scenarios (`A–F`):** Explicitly isolated to the Incident Simulator (`POST /api/logs/simulate`) and Demo Seed (`scripts/seed/seed-demo.ts`), labeled `[SIMULATED]` / `SIM` in both MongoDB and UI.
- **Demo Login Guard (`AUD-005`):** `/api/auth/demo-login` is blocked when `NODE_ENV === 'production'` unless `ENABLE_DEMO_LOGIN=true`.
