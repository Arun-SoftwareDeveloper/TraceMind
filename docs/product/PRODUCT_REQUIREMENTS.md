# TraceMind — Product Requirements Document (PRD)

**Owner:** Product Manager  
**Version:** 1.0  

---

## 1. Product Overview

TraceMind is an AI-powered incident investigation SaaS platform. It ingests application logs and trace metadata, detects anomalous failure patterns, runs a 6-agent AI investigation workflow, and presents an interactive Investigation Workspace with clickable evidence, service dependency graphs, ranked root cause hypotheses, resolution steps, and exportable incident reports.

---

## 2. MVP Scope vs. Future Releases

### MVP (Sprints 1–5)
- **Auth & Workspaces:** Register, login, JWT access/refresh tokens, workspace creation, member invitations, 4-role RBAC (`Owner`, `Admin`, `Developer`, `Viewer`), strict tenant isolation.
- **Main Dashboard:** KPI cards (Total, Active, Resolved, Critical Errors, Avg Investigation Duration), severity distribution chart, service health summary, recent investigations, filters (date, severity, service, status).
- **Log Ingestion:** Upload `.json`, `.txt`, `.csv`, paste raw logs, `POST /api/logs/ingest`, or trigger 1-click sample scenarios. Normalization pipeline with secret redaction and malformed-input handling.
- **Incident Detection Engine:** Configurable rules for error spikes, HTTP 5xx, DB connection failures, timeouts, OOM/memory errors, auth failures, dependency failures, abnormal latency. Groups events into Incidents.
- **AI Incident Detective (6 Agents):**
  1. Log Analyst Agent
  2. Timeline Reconstruction Agent
  3. Root Cause Investigation Agent
  4. Service Dependency Agent
  5. Resolution Recommendation Agent
  6. Incident Report Agent
- **Investigation Workspace UI:** Split-panel layout with Incident Overview, Severity badge, Live AI Status (Socket.IO), Chronological Event Timeline, Suspicious Logs viewer, Root Cause Hypotheses (with confidence & clickable evidence links), Service Dependency Graph (React Flow), Resolution & Verification Checklist (approve/reject), and Exportable Incident Report.
- **Incident Simulator:** 6 deterministic synthetic scenarios (DB Pool Exhaustion, Payment Timeout, Redis Cache Failure, Auth Token Expiration, Memory Leak & Latency, Third-Party API Unavailability).

### Post-MVP / Production Polish (Sprints 6–7)
- **Integrations:** Slack/Discord/Email notifications, GitHub/OpenTelemetry/Prometheus hooks, optional Razorpay Test Mode billing.
- **Production Hardening:** Rate limiting, audit logs, Playwright E2E, AI hallucination/grounding test suite, CI/CD, Nginx reverse proxy, SaaS Landing & Pricing pages.

---

## 3. Functional Requirements

### FR-1: Authentication & Multi-Tenancy
- Passwords hashed with `bcryptjs` / `argon2`.
- Short-lived JWT Access Token (15m) + HttpOnly/rotating Refresh Token (7d).
- Every workspace-scoped resource (`log_files`, `log_entries`, `incidents`, `investigations`, `reports`, `integrations`) MUST include `workspaceId` and enforce membership + role checks.

### FR-2: Log Ingestion & Normalization
- Supported formats: JSON array/NDJSON, plain text/syslog-style lines, CSV with headers, raw pasted text.
- Normalized schema fields: `timestamp`, `level` (`DEBUG|INFO|WARN|ERROR|FATAL`), `service`, `environment`, `requestId`, `traceId`, `spanId`, `message`, `stackTrace`, `statusCode`, `latencyMs`, `metadata`, `rawRef`.
- Must gracefully handle missing timestamps (fallback to ingestion time + flag), malformed JSON lines (quarantine/parse error count without crashing), duplicate entries (content hash deduplication option), and oversized files.
- **Security:** Never `eval` or execute uploaded content; redact secrets (Bearer tokens, API keys, passwords, connection strings) before persistence and LLM prompts.

### FR-3: Incident Detection
- Group normalized logs within a time window by `service`, `traceId`, or error signature.
- Compute severity (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`) based on error rate, HTTP 5xx ratio, and critical keyword/rule matches.
- Allow workspace admins to configure detection thresholds.

### FR-4: AI Investigation Workflow & State Machine
- Investigation statuses: `UPLOADED` -> `PROCESSING` -> `DETECTING` -> `INVESTIGATING` -> `GENERATING_REPORT` -> `COMPLETED` (or `FAILED` with retry support).
- Persist intermediate agent outputs in MongoDB so interrupted BullMQ jobs can resume safely from the last completed stage.
- Emit real-time progress events over Socket.IO to the workspace room.

### FR-5: Evidence-Backed Reasoning Contract
- Every finding/hypothesis must include:
  - `title` and `summary`
  - `evidenceRefs[]`: `{ logEntryId, timestamp, service, level, excerpt, requestId?, traceId? }`
  - `confidence`: `HIGH | MEDIUM | LOW | INCONCLUSIVE`
  - `confidenceReason`: explicit explanation of why confidence is at that level
  - `recommendedActions[]` and `verificationSteps[]`
- Clicking any `evidenceRef` in the UI must scroll/highlight or open the exact `log_entries` record.
- If no supporting log entries exist or signals are ambiguous, the agent must output `INCONCLUSIVE` and list what telemetry is missing.

---

## 4. Non-Functional Requirements

- **Performance:** Normalize and store 10,000 log lines in < 5 seconds; initial detection in < 2 seconds; full AI investigation (excluding external LLM latency) with < 500ms orchestration overhead.
- **Reliability:** BullMQ exponential backoff retries (3 attempts), dead-letter handling, graceful degradation when an external LLM is unreachable (clear error or optional local fallback).
- **Accessibility & UX:** WCAG AA contrast, keyboard navigation, responsive desktop/tablet/mobile layouts, dark & light themes, skeleton loaders, empty/error states.
- **Security:** Strict tenant isolation, Zod validation on all inputs, Helmet headers, CORS allowlist, rate limiting, prompt-injection delimiters treating log text strictly as untrusted data.
