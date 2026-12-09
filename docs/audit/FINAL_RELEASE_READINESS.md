# Security, Database, Performance & Release Readiness Audit

## 1. Database (`apps/api/src/models/`)
- **19 Mongoose Models** (including `Integration` and `PasswordResetToken`) with compound workspace indexes and MongoDB TTL indexes on `LogEntry.expiresAt`, `RefreshToken.expiresAt`, and `PasswordResetToken.expiresAt`.
- **Test Isolation:** Integration tests run against isolated `mongodb://localhost:27017/tracemind_test` via `test-db.ts`, never touching `tracemind` demo/prod data.

## 2. Security
- **RBAC Fix (`AUD-004`):** Fixed `requireWorkspaceRole` so `X-Workspace-Id` is always authoritative for non-workspace `:id` routes.
- **Sanitization & Headers:** `helmet()`, `cors()` allowlist, `express-mongo-sanitize`, `express-rate-limit`, `bcrypt` (cost 12), JWT refresh rotation, secret redaction before persistence/LLM calls, `<UNTRUSTED_LOG_DATA>` delimiters, and `X-Request-Id` correlation header.

## 3. Known Remaining Limitations
- Docker Desktop daemon is not running locally, so Redis (`BullMQ`) and MinIO (`S3`) use their built-in inline / local-disk `.data/uploads` fallbacks during local execution.
- Playwright E2E browser test (`apps/web/e2e/tracemind.spec.ts`) requires `npx playwright install` or `channel: 'msedge'` when running full E2E suite.
