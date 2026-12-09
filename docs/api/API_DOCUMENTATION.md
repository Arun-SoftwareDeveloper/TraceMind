# TraceMind — API & Real-Time Documentation

**Owner:** Backend Lead & Technical Writer  
**Base URL:** `/api/v1` (aliased at `/api` for convenience)  

---

## 1. Conventions
- **Auth:** `Authorization: Bearer <accessToken>` + `X-Workspace-Id: <workspaceId>` header for workspace-scoped routes.
- **Validation:** All payloads validated via Zod (`packages/validation`). Invalid requests return `400 Bad Request` with structured field errors.
- **Pagination:** `?page=1&limit=50` returning `{ data, pagination: { page, limit, total, totalPages } }`.

---

## 2. REST Endpoints

### Authentication
- `POST /api/auth/register` — Register user, create default organization & workspace, return tokens.
- `POST /api/auth/login` — Authenticate user, return access & refresh tokens.
- `POST /api/auth/logout` — Revoke refresh token.
- `POST /api/auth/refresh` — Issue new access token.
- `GET /api/auth/me` — Get current user profile & workspaces.

### Workspaces & Team
- `GET /api/workspaces` — List user's workspaces.
- `POST /api/workspaces` — Create workspace.
- `GET /api/workspaces/:id` — Get workspace details & member list.
- `POST /api/workspaces/:id/invitations` — Invite member with role (`ADMIN|DEVELOPER|VIEWER`).
- `PATCH /api/workspaces/:id/members/:userId` — Update member role.

### Logs & Simulator
- `POST /api/logs/upload` — Multipart file upload (`.json`, `.txt`, `.csv`, max size by plan).
- `POST /api/logs/ingest` — Direct JSON/raw text log ingestion API.
- `POST /api/logs/simulate` — Trigger 1-click deterministic Incident Simulator (`scenarioId`: `A`–`F`).
- `GET /api/logs` — Paginated, filtered query (`level`, `service`, `traceId`, `search`, `from`, `to`, `logFileId`).
- `GET /api/logs/:id` — Single normalized log entry by ID or `entryCode`.

### Incidents & Dashboard
- `GET /api/dashboard/metrics` — Aggregated KPIs, severity distribution, service health, recent investigations.
- `GET /api/incidents` — List incidents with filters (`status`, `severity`, `service`, `from`, `to`).
- `GET /api/incidents/:id` — Incident details + linked investigations.
- `PATCH /api/incidents/:id` — Update incident status (`OPEN|INVESTIGATING|RESOLVED|IGNORED`).

### Investigations
- `POST /api/investigations` — Start investigation for a `logFileId` or `incidentId`.
- `GET /api/investigations` — List workspace investigations.
- `GET /api/investigations/:id` — Full investigation payload (findings, timeline, hypotheses, dependency graph, recommendations, report).
- `POST /api/investigations/:id/retry` — Resume/retry failed investigation from last checkpoint.
- `PATCH /api/investigations/:id/recommendations/:recId` — Approve/reject recommendation or toggle verification checklist item.

### Reports & Integrations
- `GET /api/reports` — List generated incident reports.
- `GET /api/reports/:id` — Get report details.
- `GET /api/reports/:id/export?format=md|json` — Download report as Markdown or JSON.
- `GET /api/integrations` / `POST /api/integrations` / `DELETE /api/integrations/:id` — Manage optional Slack/Discord/AI provider configs.

### Health & Observability
- `GET /api/health` — Liveness & readiness check (MongoDB, Redis, MinIO status).
- `GET /metrics` — Prometheus metrics endpoint.

---

## 3. Socket.IO Real-Time Events

Client joins room `workspace:{workspaceId}` after JWT handshake verification.

| Event | Payload | Purpose |
| :--- | :--- | :--- |
| `investigation:status` | `{ investigationId, status, currentStage, progressPct }` | Live pipeline progress bar |
| `investigation:agent_complete` | `{ investigationId, agentName, summary }` | Notify UI as each of the 6 agents finishes |
| `incident:created` | `{ incidentId, title, severity, affectedServices }` | Live dashboard toast & refresh |
| `investigation:failed` | `{ investigationId, stage, error }` | Surface actionable retry prompt |
