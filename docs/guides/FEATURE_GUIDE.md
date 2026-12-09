# TraceMind Complete Feature Guide

1. **Overview (`/`):** Incident Health Score, Active/Resolved KPIs, Severity Distribution chart, Service Health matrix, and Recent Incidents.
2. **Incidents (`/incidents`):** Triage table with severity filters and lifecycle transitions (`OPEN` → `INVESTIGATING` → `RESOLVED`).
3. **Log Explorer (`/logs`):** Multipart upload (`.json`, `.txt`, `.csv`), Paste Raw Logs, 1-Click Incident Simulator (Scenarios A–F), secret redaction, and searchable viewer.
4. **Event Explorer (`/events`):** Anomaly & system events with `traceId` / `requestId` correlation.
5. **Trace Explorer (`/traces`):** Distributed Trace Waterfall with span latency bars and Correlation Path.
6. **Incident Timeline (`/timeline`):** Chronological event reconstruction with expandable stack traces.
7. **AI Investigation (`/investigations` & `/investigations/[id]`):** Conversational evidence-backed Q&A + 6-Agent Investigation Workspace.
8. **Root Cause Analysis (`/rca`):** Ranked hypotheses with confidence badges and clickable `LOG-xxxx` evidence.
9. **Service Map (`/services`):** Interactive React Flow topology showing service health and failure propagation.
10. **Fix Recommendations (`/recommendations`) & Verification Center (`/verification`):** Approve/reject fixes and track post-remediation checklists.
11. **Reports (`/reports`):** Export structured post-mortems in `.md` and `.json`.
