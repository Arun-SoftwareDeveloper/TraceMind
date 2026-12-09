<div align="center">

<img src="apps/web/public/brand/logo-mark.svg" alt="TraceMind Logo" width="72" height="72" />

# TraceMind — AI Incident Detective

### *From production chaos to clear answers.*

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![Express](https://img.shields.io/badge/Express-4.21-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Redis](https://img.shields.io/badge/Redis-BullMQ-DC382D?style=for-the-badge&logo=redis&logoColor=white)](https://redis.io/)
[![Vitest](https://img.shields.io/badge/Vitest-Passing-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)](https://vitest.dev/)

**An AI-powered incident investigation & observability SaaS platform** that ingests application logs, reconstructs chronological timelines, maps cascading microservice failures, and produces **evidence-backed root cause analyses**—never fabricating log IDs or guessing when evidence is missing.

[5-Minute Demo](#-5-minute-recruiter--user-walkthrough) • [Screenshots](#-product-showcase) • [Architecture](#-system--ai-architecture) • [Quick Start](#-quick-start-local-development) • [PDF Guides](docs/pdf)

</div>

---

## Why TraceMind?

| For First-Time Users | For On-Call Engineers & SREs | For Recruiters & Technical Reviewers |
| :--- | :--- | :--- |
| **Plain-language onboarding** (`/onboarding`) explaining Logs, Events, Traces & Metrics | **6-Agent AI Detective** with clickable `LOG-xxxx` evidence citations | **Full-Stack TypeScript Monorepo** (`apps/web`, `apps/api`, `apps/worker`, `packages/*`) |
| **1-Click Incident Simulator** (Scenarios A–F) — zero production setup required | **Distributed Trace Waterfall** & **React Flow Service Dependency Map** | **Zero-Trust Security:** RBAC, JWT refresh rotation, secret redaction, prompt-injection defense |
| **Dark & Light Themes** + `Ctrl+K` Command Menu | **Exportable Post-Mortems** in Markdown (`.md`) and JSON (`.json`) | **Verified Tests:** Vitest + Supertest integration, AI grounding & hallucination resistance |

---

## Product Showcase

<table>
  <tr>
    <td width="50%">
      <strong>Command Overview Dashboard</strong><br/>
      <sub>Incident Health Score, KPIs, Severity Distribution &amp; Service Health</sub>
      <img src="apps/web/public/screenshots/overview.png" alt="TraceMind Overview Dashboard" />
    </td>
    <td width="50%">
      <strong>Split-Panel Investigation Workspace</strong><br/>
      <sub>Ranked AI Hypotheses, Clickable Evidence Explorer &amp; Verification Checklist</sub>
      <img src="apps/web/public/screenshots/investigation-workspace.png" alt="TraceMind Investigation Workspace" />
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>Distributed Trace Waterfall</strong><br/>
      <sub>Cross-service span latency bars &amp; Correlation Path</sub>
      <img src="apps/web/public/screenshots/traces.png" alt="TraceMind Trace Explorer" />
    </td>
    <td width="50%">
      <strong>Log Explorer &amp; 1-Click Simulator</strong><br/>
      <sub>JSON/NDJSON/CSV/TXT ingestion, secret redaction &amp; Scenarios A–F</sub>
      <img src="apps/web/public/screenshots/logs.png" alt="TraceMind Log Explorer" />
    </td>
  </tr>
</table>

---

## System & AI Architecture

<p align="center">
  <img src="apps/web/public/illustrations/ai-detective-pipeline.svg" alt="6-Agent Evidence-Backed AI Investigation Pipeline" width="85%" />
</p>

<p align="center">
  <img src="apps/web/public/illustrations/service-cascade.svg" alt="Distributed Failure Cascade Correlation" width="85%" />
</p>

### Engineering Highlights
- **Modular AI Provider (`apps/api/src/ai/ai-provider.ts`):** Supports **Ollama** (local), **Google Gemini**, **OpenAI-compatible APIs**, and a **Deterministic Rule-Assisted Fallback** so demos & CI run at \$0 cost.
- **Evidence Grounding Verifier (`verifyAndBuildEvidenceRefs`):** Cross-checks every AI-cited `LOG-xxxx` against MongoDB `log_entries`; strips unverified IDs and downgrades unsupported claims to `INCONCLUSIVE`.
- **Prompt Injection & Secret Defense:** Redacts Bearer tokens, AWS keys, and DB URIs during normalization and wraps log context in `<UNTRUSTED_LOG_DATA>` delimiters.
- **Multi-Tenant RBAC & Storage:** 19 Mongoose models with workspace isolation (`OWNER`, `ADMIN`, `DEVELOPER`, `VIEWER`), MinIO/S3 raw log storage (with local fallback), BullMQ + Redis async workers, Socket.IO live updates, and Prometheus `/metrics`.
- **Event-Driven Email Engine (`apps/api/src/modules/notifications/email/`):** Transactional SMTP (`nodemailer`) & sandbox inbox with idempotency keys, user preferences, and admin delivery monitoring.

---

## 5-Minute Recruiter & User Walkthrough

1. Open **Sign In** (`http://localhost:3001/login`) and click **1-Click Recruiter Demo Sign In** (`nexusoperations001@gmail.com`).
2. Inspect **Command Overview** (`/`) — preloaded with **Scenario A** (`OPEN`, `CRITICAL` DB Pool Exhaustion) and **Scenario C** (`RESOLVED`, `HIGH` Redis Cache Failure).
3. Click **Investigate** on Scenario A → click any `LOG-100x` evidence pill to highlight the exact log entry in the **Evidence Explorer**.
4. Switch to **Trace Explorer** (`/traces`) and **Service Map** (`/services`) to inspect the distributed waterfall and cascading failure graph.
5. Approve a remediation, tick off the **Verification Checklist**, and export the **Incident Report** (`.md` or `.json`).

---

## Quick Start (Local Development)

### Prerequisites
- **Node.js 20+**
- **MongoDB** (local `mongodb://localhost:27017/tracemind`, MongoDB Atlas, or Docker Compose)
- *(Optional)* Docker Desktop for Redis & MinIO (`docker compose up -d`)

### Setup & Run
```powershell
cp .env.example .env
# Set DEMO_RECRUITER_PASSWORD in .env

npm install
npm run build --workspace=packages/types
npm run build --workspace=packages/validation
npm run build --workspace=packages/shared

# Seed recruiter demo account & preloaded incidents
npx tsx scripts/seed/seed-demo.ts

# Run API & Web (and optionally Worker)
npm run dev:api
npm run dev:web
```

### Run Verification & Tests
```powershell
npm run typecheck
npm test
npm run build
```

---

## Documentation & PDF Guides

- **Polished PDF Guides:** [docs/pdf/](docs/pdf) (`Product Overview`, `First-Time User Guide`, `Complete Feature Guide`, `Investigation Workflow Guide`, `Technical Architecture Guide`, `Recruiter Demo Guide`)
- **User & Recruiter Guides:** [QUICK_START.md](docs/guides/QUICK_START.md) • [USER_GUIDE.md](docs/guides/USER_GUIDE.md) • [RECRUITER_GUIDE.md](docs/guides/RECRUITER_GUIDE.md) • [FEATURE_GUIDE.md](docs/guides/FEATURE_GUIDE.md) • [WORKFLOW_GUIDE.md](docs/guides/WORKFLOW_GUIDE.md) • [FAQ.md](docs/guides/FAQ.md)
- **Architecture & Security:** [TECHNICAL_ARCHITECTURE.md](docs/architecture/TECHNICAL_ARCHITECTURE.md) • [DATABASE_DESIGN.md](docs/architecture/DATABASE_DESIGN.md) • [API_DOCUMENTATION.md](docs/api/API_DOCUMENTATION.md) • [SECURITY_REQUIREMENTS.md](docs/security/SECURITY_REQUIREMENTS.md)
- **Audit & Sign-Off:** [AUDIT_MASTER_SUMMARY.md](docs/audit/AUDIT_MASTER_SUMMARY.md) • [FINAL_RELEASE_READINESS.md](docs/audit/FINAL_RELEASE_READINESS.md)
