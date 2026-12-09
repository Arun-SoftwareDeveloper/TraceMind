# TraceMind — User Stories & Acceptance Criteria

**Owner:** Business Analyst & Product Manager  

---

## Epic 1: Authentication & Workspace Management
- **US-101:** *As a new user, I want to register an account and create my first workspace so I can start investigating incidents.*
  - **AC:** Email/password validated via Zod; password hashed; default workspace created with user as `Owner`; JWT issued; redirects to Overview Dashboard.
- **US-102:** *As a Workspace Owner, I want to invite team members with specific roles (Admin, Developer, Viewer) so we can collaborate safely.*
  - **AC:** Invitations scoped to workspace; `Viewer` cannot upload logs or delete resources; `Developer` can upload/investigate; `Admin/Owner` can manage members and settings.

## Epic 2: Log Ingestion & Normalization
- **US-201:** *As a Developer, I want to upload JSON, TXT, or CSV log files (or paste raw logs) so TraceMind can parse them into a searchable format.*
  - **AC:** File type and size validated; uploaded file stored in MinIO/local storage; background worker normalizes entries into `log_entries`; malformed lines counted and reported without failing valid lines; secrets redacted.
- **US-202:** *As an Evaluator/User, I want a 1-click Incident Simulator with 6 realistic scenarios so I can test TraceMind without preparing production logs.*
  - **AC:** Selecting any of Scenarios A–F generates deterministic logs labeled `[SIMULATED]`, ingests them, triggers detection, and starts an AI investigation.

## Epic 3: Incident Detection & Dashboard
- **US-301:** *As an SRE, I want TraceMind to automatically detect error spikes, timeouts, DB failures, and 5xx bursts from ingested logs and group them into an Incident.*
  - **AC:** Detection rules run post-normalization; incidents created with severity (`CRITICAL`/`HIGH`/`MEDIUM`/`LOW`), affected services, and error counts.
- **US-302:** *As an Engineering Manager, I want a main dashboard showing incident KPIs, severity distribution, service health, and filters.*
  - **AC:** Dashboard displays live counts, Recharts visualizations, recent investigations, and working filters for date range, severity, service, and status.

## Epic 4: AI Incident Detective & Investigation Workspace
- **US-401:** *As a Developer, I want to watch the 6 AI agents investigate an incident in real time so I know what stage is running.*
  - **AC:** Socket.IO pushes status transitions (`PROCESSING` -> `DETECTING` -> `INVESTIGATING` -> `GENERATING_REPORT` -> `COMPLETED`) and agent step updates without page refresh.
- **US-402:** *As an SRE, I want every AI root cause hypothesis to link directly to the underlying log entries so I can verify the AI's reasoning.*
  - **AC:** Each finding renders clickable evidence badges (`LOG-xxxx`, timestamp, service); clicking navigates to/highlights the exact log entry in the Evidence Explorer.
- **US-403:** *As an SRE, I want a visual service dependency graph showing upstream/downstream impact.*
  - **AC:** React Flow renders service nodes (healthy/degraded/critical) and directed edges derived from trace/request correlations.
- **US-404:** *As a Developer, I want to approve or reject AI resolution recommendations and check off verification steps.*
  - **AC:** User can mark recommendations as `Approved`/`Rejected` and toggle verification checklist items; state persists in MongoDB.

## Epic 5: Incident Reports & Export
- **US-501:** *As an Engineering Manager, I want to view and export a structured Incident Report in Markdown or JSON.*
  - **AC:** Report includes Executive Summary, Timeline, Root Cause Hypotheses, Evidence Citations, Affected Services, Resolution Steps, and Preventive Measures; downloadable as `.md` or `.json`.
