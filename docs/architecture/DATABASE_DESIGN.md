# TraceMind — Database & Storage Design

**Owner:** Database Administrator (DBA) & Backend Lead  
**Database:** MongoDB (Mongoose) + Redis (BullMQ) + MinIO/S3  

---

## 1. Storage Separation Strategy

- **Object Storage (MinIO / S3):** Stores raw uploaded log files (`raw/{workspaceId}/{logFileId}/{filename}`) so MongoDB never hits the 16MB BSON document limit.
- **MongoDB:** Stores normalized, queryable `log_entries` (paginated, indexed, TTL-managed) and structured incident/investigation artifacts.
- **Redis:** Stores BullMQ job queues (`log-ingestion`, `incident-detection`, `ai-investigation`) and Socket.IO pub/sub adapter state.

---

## 2. MongoDB Collections (18 Collections)

| # | Collection | Purpose | Key Fields | Primary Indexes |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `users` | User accounts | `email`, `passwordHash`, `name`, `isActive` | `{ email: 1 }` (unique) |
| 2 | `organizations` | Billing/org grouping | `name`, `slug`, `ownerId`, `planTier` | `{ slug: 1 }` (unique) |
| 3 | `workspaces` | Tenant isolation boundary | `organizationId`, `name`, `slug`, `settings` | `{ slug: 1 }` (unique), `{ organizationId: 1 }` |
| 4 | `workspace_members` | RBAC membership | `workspaceId`, `userId`, `role` (`OWNER\|ADMIN\|DEVELOPER\|VIEWER`) | `{ workspaceId: 1, userId: 1 }` (unique) |
| 5 | `projects` | Logical app grouping | `workspaceId`, `name`, `environment` | `{ workspaceId: 1, name: 1 }` |
| 6 | `services` | Discovered/registered services | `workspaceId`, `name`, `healthStatus`, `lastSeenAt` | `{ workspaceId: 1, name: 1 }` (unique) |
| 7 | `log_files` | Upload metadata & MinIO key | `workspaceId`, `filename`, `format`, `sizeBytes`, `storageKey`, `status`, `isSimulated`, `stats` | `{ workspaceId: 1, createdAt: -1 }` |
| 8 | `log_entries` | Normalized log records | `workspaceId`, `logFileId`, `entryCode` (`LOG-1001`), `timestamp`, `level`, `service`, `requestId`, `traceId`, `spanId`, `message`, `stackTrace`, `statusCode`, `latencyMs`, `metadata`, `expiresAt` | `{ workspaceId: 1, timestamp: -1 }`, `{ workspaceId: 1, level: 1, service: 1, timestamp: -1 }`, `{ workspaceId: 1, traceId: 1 }`, TTL on `expiresAt` |
| 9 | `incidents` | Grouped failure events | `workspaceId`, `title`, `severity`, `status`, `affectedServices`, `errorCount`, `startedAt`, `resolvedAt`, `isSimulated` | `{ workspaceId: 1, status: 1, severity: 1, createdAt: -1 }` |
| 10 | `investigations` | AI workflow state machine | `workspaceId`, `incidentId`, `logFileId`, `status`, `currentStage`, `completedStages`, `aiProvider`, `durationMs`, `error` | `{ workspaceId: 1, status: 1, createdAt: -1 }`, `{ incidentId: 1 }` |
| 11 | `investigation_findings` | Log Analyst anomalies | `workspaceId`, `investigationId`, `category`, `summary`, `evidenceRefs[]`, `severity` | `{ workspaceId: 1, investigationId: 1 }` |
| 12 | `incident_timeline` | Chronological reconstructed events | `workspaceId`, `investigationId`, `timestamp`, `service`, `eventType`, `description`, `logEntryId`, `traceId` | `{ workspaceId: 1, investigationId: 1, timestamp: 1 }` |
| 13 | `root_cause_hypotheses` | Ranked hypotheses + evidence | `workspaceId`, `investigationId`, `rank`, `title`, `explanation`, `confidence`, `confidenceReason`, `evidenceRefs[]` | `{ workspaceId: 1, investigationId: 1, rank: 1 }` |
| 14 | `resolution_recommendations` | Fixes & verification checklist | `workspaceId`, `investigationId`, `hypothesisId`, `action`, `debuggingSteps[]`, `verificationSteps[]`, `rollbackNote`, `approvalStatus` (`PENDING\|APPROVED\|REJECTED`) | `{ workspaceId: 1, investigationId: 1 }` |
| 15 | `incident_reports` | Final structured post-mortem | `workspaceId`, `investigationId`, `incidentId`, `summary`, `markdownContent`, `jsonPayload`, `exportedAt` | `{ workspaceId: 1, createdAt: -1 }` |
| 16 | `integrations` | Slack/Discord/AI/Webhook configs | `workspaceId`, `type`, `name`, `encryptedConfig`, `isEnabled` | `{ workspaceId: 1, type: 1 }` |
| 17 | `audit_logs` | Security & admin trail | `workspaceId`, `actorUserId`, `action`, `resourceType`, `resourceId`, `ip`, `createdAt` | `{ workspaceId: 1, createdAt: -1 }` |
| 18 | `subscriptions` | SaaS tier & Razorpay state | `organizationId`, `tier`, `status`, `razorpayCustomerId`, `razorpaySubId`, `currentPeriodEnd` | `{ organizationId: 1 }` (unique) |

---

## 3. Data Retention & Lifecycle Policies

- **`log_entries`:** MongoDB TTL index on `expiresAt` configured per workspace plan (default: 7 days Free, 30 days Developer, 90 days Team).
- **Raw `log_files` in MinIO:** Cleaned up asynchronously when `log_files` retention expires.
- **`audit_logs` & `incident_reports`:** Retained long-term (365 days+) for compliance and post-mortem history.
