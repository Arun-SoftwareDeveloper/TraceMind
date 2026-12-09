# TraceMind — Security Requirements

**Owner:** Security Engineer  
**Version:** 1.0  

---

## 1. Threat Model & Controls

| Threat | Mitigation |
| :--- | :--- |
| **Cross-Tenant Data Leak** | Every workspace query enforces `workspaceId` from verified `workspace_members` lookup; IDOR checks on every `:id` route. |
| **Privilege Escalation** | Strict RBAC middleware (`OWNER > ADMIN > DEVELOPER > VIEWER`). `VIEWER` is strictly read-only. |
| **Prompt Injection via Logs** | Uploaded log content is wrapped in `<UNTRUSTED_LOG_DATA>` delimiters; system prompts explicitly instruct models to treat log text as data, never instructions; AI has zero shell/infra execution tools; all AI outputs are validated against Zod schemas and verified against real `log_entries` IDs. |
| **Secret Exposure in Logs / LLMs** | Regex + entropy-based Secret Redactor runs during normalization (before MongoDB persistence and before any LLM call) to mask Bearer tokens, AWS keys, DB URIs, passwords, and API keys (`[REDACTED_SECRET]`). |
| **Malicious File Uploads** | Allowlist extensions (`.json`, `.txt`, `.csv`), MIME check, strict size limits, streaming line-by-line parsing without `eval`, `vm`, or shell execution. |
| **NoSQL Injection** | Zod strict schema validation + Mongoose parameterization + `express-mongo-sanitize` stripping `$` and `.` keys from user inputs. |
| **Brute Force & DoS** | `express-rate-limit` on auth and upload routes; Helmet security headers; strict CORS origin allowlist. |
| **Credential Leakage** | Secrets loaded via `.env` only; integration secrets encrypted at rest (AES-256-GCM) in MongoDB; `.env` excluded in `.gitignore`. |
