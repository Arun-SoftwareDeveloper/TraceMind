# API Endpoint Audit & Registry

| API Endpoint | Method | Auth / Role | Backend Route | Frontend Caller | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/api/health` | `GET` | Public | `health.routes.ts` | Health probe | Verified (`200`) |
| `/metrics` | `GET` | Public | `metrics.routes.ts` | Prometheus | Verified |
| `/api/auth/register` | `POST` | Public | `auth.routes.ts` | `register/page.tsx` | Verified (`auth-rbac.test.ts`) |
| `/api/auth/login` | `POST` | Public | `auth.routes.ts` | `login/page.tsx` | Verified (`200`) |
| `/api/auth/demo-login` | `POST` | Non-prod | `auth.routes.ts` | `login/page.tsx` | Verified (`200`) |
| `/api/auth/forgot-password` | `POST` | Public | `auth.routes.ts` | `forgot-password/page.tsx` | Verified |
| `/api/auth/reset-password` | `POST` | Public | `auth.routes.ts` | `forgot-password/page.tsx` | Verified |
| `/api/auth/refresh` | `POST` | Public | `auth.routes.ts` | Token rotation | Verified |
| `/api/auth/logout` | `POST` | Public | `auth.routes.ts` | `app-shell.tsx` | Verified |
| `/api/workspaces` | `GET/POST` | Auth | `workspace.routes.ts` | `auth-store.ts` | Verified (`auth-rbac.test.ts`) |
| `/api/workspaces/:id` | `GET` | `VIEWER` | `workspace.routes.ts` | `team/page.tsx` | Verified (`auth-rbac.test.ts`) |
| `/api/workspaces/:id/invitations` | `POST` | `ADMIN` | `workspace.routes.ts` | `team/page.tsx` | Verified (`auth-rbac.test.ts`) |
| `/api/logs/upload` | `POST` | `DEVELOPER` | `log.routes.ts` | `logs/page.tsx` | Verified |
| `/api/logs/ingest` | `POST` | `DEVELOPER` | `log.routes.ts` | `logs/page.tsx` | Verified (`logs.test.ts`) |
| `/api/logs/simulate` | `POST` | `DEVELOPER` | `log.routes.ts` | `logs/page.tsx` | Verified (`logs.test.ts`) |
| `/api/logs` | `GET` | `VIEWER` | `log.routes.ts` | `logs`, `events`, `traces`, `timeline` | Verified (`logs.test.ts`) |
| `/api/logs/:id` | `GET` | `VIEWER` | `log.routes.ts` | `investigations/[id]/page.tsx` | Verified |
| `/api/incidents` | `GET` | `VIEWER` | `incident.routes.ts` | `incidents/page.tsx`, `investigations/page.tsx` | Verified (`incidents-dashboard.test.ts`) |
| `/api/incidents/:id` | `GET/PATCH` | `VIEWER`/`DEV` | `incident.routes.ts` | `incidents/page.tsx` | Verified |
| `/api/dashboard/metrics` | `GET` | `VIEWER` | `dashboard.routes.ts` | `page.tsx` | Verified (`incidents-dashboard.test.ts`) |
| `/api/services` | `GET` | `VIEWER` | `service.routes.ts` | `services/page.tsx` | Verified |
| `/api/investigations` | `POST/GET` | `DEV`/`VIEWER` | `investigation.routes.ts` | `investigations/page.tsx` | Verified (`ai-investigation.test.ts`) |
| `/api/investigations/:id` | `GET` | `VIEWER` | `investigation.routes.ts` | `investigations/[id]/page.tsx`, `rca`, `recommendations`, `verification` | Verified (`ai-investigation.test.ts`) |
| `/api/investigations/ask` | `POST` | `VIEWER` | `investigation.routes.ts` | `investigations/page.tsx` | Verified |
| `/api/investigations/:id/recommendations/:recId` | `PATCH` | `DEVELOPER` | `investigation.routes.ts` | `investigations/[id]/page.tsx` | Verified |
| `/api/reports` | `GET` | `VIEWER` | `report.routes.ts` | `reports/page.tsx` | Verified |
| `/api/reports/:id/export` | `GET` | `VIEWER` | `report.routes.ts` | `reports/page.tsx`, `investigations/[id]/page.tsx` | Verified (`ai-investigation.test.ts`) |
| `/api/integrations` | `GET/POST/DEL` | `VIEWER`/`ADMIN` | `integration.routes.ts` | `integrations/page.tsx` | Verified (`AUD-003`) |
| `/api/billing/plans` | `GET` | Public | `billing.routes.ts` | `pricing/page.tsx` | Verified |
