# Changelog

All notable changes to TraceMind are documented in this file.

## [1.0.0] - Sprints 6 & 7 (Production Readiness & SaaS Launch)
### Added
- Prometheus `/metrics` endpoint and `infrastructure/monitoring/prometheus.yml`.
- Playwright E2E suite (`apps/web/playwright.config.ts`, `apps/web/e2e/tracemind.spec.ts`) and demo seed script (`scripts/seed/seed-demo.ts`).
- Optional SaaS Billing & Plan Catalog (`apps/api/src/routes/billing.routes.ts`) with Razorpay Test Mode checkout demo and HMAC webhook verification.
- SaaS Landing Page (`/welcome`) and Pricing Page (`/pricing`).

## [0.5.0] - Sprints 4 & 5 (AI Investigation Engine & Investigation Workspace UX)
### Added
- Modular `AIProvider` (`ollama`, `gemini`, `openai`, `fallback`) in `apps/api/src/ai/ai-provider.ts`.
- 6-Agent Investigation Pipeline (`apps/api/src/ai/investigation-pipeline.ts`) with `<UNTRUSTED_LOG_DATA>` prompt-injection delimiters, stage checkpointing, Evidence Grounding Verifier, and `INCONCLUSIVE` fallback.
- Mongoose models: `Investigation`, `InvestigationFinding`, `IncidentTimeline`, `RootCauseHypothesis`, `ResolutionRecommendation`, `IncidentReport`.
- REST endpoints: `POST/GET /api/investigations`, `/:id`, `/:id/retry`, `/:id/recommendations/:recId`, and `GET /api/reports`, `/:id/export?format=md|json`.
- Investigation Workspace UI (`/investigations`, `/investigations/[id]`) with split-panel Evidence Explorer, React Flow Service Dependency Graph, Timeline, Verification Checklist, and Report Export, plus `/reports`, `/integrations`, `/team`, `/settings`.
- AI Grounding, Insufficient Evidence & Prompt Injection tests in `apps/api/src/__tests__/ai-investigation.test.ts`.

## [0.4.0] - Sprint 3 (Incident Detection & Main Dashboard)
### Added
- `Incident` and `Service` Mongoose models with compound indexes.
- Automated Incident Detection Engine (`detection.service.ts`) detecting DB Pool Exhaustion, Memory OOM, Redis Cache Failure, Upstream Timeout Cascades, Third-Party 5xx, Auth Failure Bursts, and HTTP 5xx spikes.
- REST endpoints: `GET/PATCH /api/incidents`, `GET /api/dashboard/metrics`, `GET /api/services`.
- Overview Dashboard (`apps/web/src/app/page.tsx`) with live KPIs, Recharts Severity Distribution chart, Service Health panel, Recent Incidents list, and filters.
- Services directory (`apps/web/src/app/services/page.tsx`) and integration test `incidents-dashboard.test.ts`.

## [0.3.0] - Sprint 2 (Log Management & Incident Simulator)
### Added
- Log normalization & parsing engine (`JSON`/`NDJSON`, `CSV`, `TXT`/syslog) with secret redaction, malformed-line quarantine, and SHA-256 deduplication in `packages/shared`.
- Deterministic Incident Simulator (`Scenarios A–F`) generating `[SIMULATED]` synthetic microservice failure logs.
- `LogFile` & `LogEntry` Mongoose models with compound & TTL indexes, S3/MinIO storage service with local fallback, and BullMQ `log-ingestion` queue + `apps/worker`.
- REST endpoints: `POST /api/logs/upload`, `/ingest`, `/simulate`, `GET /api/logs`, `/files`, `/scenarios`, `/:id`.
- Frontend `/logs` page with file upload, paste-logs modal, 1-click Incident Simulator cards, filterable Log Viewer, and entry detail drawer.
- Unit & integration tests in `packages/shared/src/__tests__/log-parser.test.ts` and `apps/api/src/__tests__/logs.test.ts`.

## [0.2.0] - Sprint 1 (Foundation)
### Added
- TypeScript monorepo (`apps/web`, `apps/api`, `packages/types`, `packages/validation`, `packages/shared`).
- Docker Compose configuration for MongoDB, Redis, and MinIO, plus API and Web Dockerfiles.
- Express API with Mongoose models (`User`, `Organization`, `Workspace`, `WorkspaceMember`, `RefreshToken`, `AuditLog`), JWT auth with refresh rotation, RBAC middleware, and `/api/health`.
- Vitest + Supertest integration test for registration, tenant isolation, and RBAC enforcement.
- Next.js App Router frontend with Dark/Light theme, `/login`, `/register`, App Shell sidebar, and Workspace Switcher.

## [0.1.0] - Sprint 0 (Discovery & Architecture)
### Added
- Organizational structure and executive kickoff alignment (`PROJECT_CHARTER.md`).
- Customer discovery personas, competitive analysis, and SaaS pricing model (`BUSINESS_REQUIREMENTS.md`).
- Product requirements, user stories, and 7-sprint roadmap (`PRODUCT_REQUIREMENTS.md`, `USER_STORIES.md`, `PRODUCT_ROADMAP.md`).
- Technical architecture, 6-agent AI pipeline, and 18-collection MongoDB schema (`TECHNICAL_ARCHITECTURE.md`, `DATABASE_DESIGN.md`).
- API contracts, security threat model, testing strategy, deployment guide, decision log, and sprint backlog.
