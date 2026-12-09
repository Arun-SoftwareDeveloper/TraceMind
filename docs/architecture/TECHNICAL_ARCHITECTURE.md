# TraceMind — Technical Architecture

**Owner:** CTO, Backend Lead, Frontend Lead, AI Engineering Lead  
**Version:** 1.0  

---

## 1. Minimum Practical Technology Stack

Selected for TypeScript-first consistency, open-source/free-tier friendliness, and production maintainability:

| Layer | Selected Stack | Justification |
| :--- | :--- | :--- |
| **Monorepo** | npm/pnpm Workspaces (`apps/*`, `packages/*`) | Zero-overhead shared `types`, `validation` (Zod), and `shared` utilities |
| **Frontend** | Next.js (App Router), React, TypeScript, Tailwind CSS, shadcn/ui, Lucide Icons | Industry-standard SSR/CSR React framework with accessible component primitives |
| **Frontend State & Viz** | TanStack Query, Zustand, React Hook Form + Zod, Recharts, React Flow | Clean server-cache vs. UI state separation; native DAG visualization for service dependencies |
| **Backend API** | Node.js, Express.js, TypeScript, Socket.IO, Zod, Helmet, CORS | Predictable REST + WebSocket architecture with shared Zod schemas |
| **Async Workers** | BullMQ + Redis | Reliable retries, backoff, job state persistence, and horizontal worker scaling |
| **Primary Database** | MongoDB + Mongoose | Flexible metadata/metadata-rich log entries & investigation documents with compound indexes |
| **Object Storage** | MinIO (local/S3-compatible) / AWS S3 | Keeps large raw log files out of MongoDB documents |
| **AI Abstraction** | Custom `AIProvider` interface + Zod structured output | Supports Ollama (local), Gemini API, OpenAI-compatible, Hugging Face, plus a deterministic Rule-Assisted Fallback for offline/CI tests |
| **Testing** | Vitest, Supertest, React Testing Library, Playwright | Fast unified TypeScript test runner + real browser E2E |
| **Infra & Monitoring** | Docker, Docker Compose, Nginx, GitHub Actions, Prometheus `/metrics` | Low-cost single-node or compose deployment without premature Kubernetes complexity |

---

## 2. System Architecture Diagram

```mermaid
flowchart LR
    User["Developer / SRE Browser"] -->|HTTPS / WSS| Nginx["Nginx Reverse Proxy"]
    Nginx --> Web["Next.js Web App (apps/web)"]
    Nginx --> API["Express API + Socket.IO (apps/api)"]

    API -->|Auth, Queries, Commands| Mongo["MongoDB (18 Collections)"]
    API -->|Raw Log Blobs| MinIO["MinIO / S3 Object Storage"]
    API -->|Enqueue Jobs| Redis["Redis + BullMQ"]

    Worker["Background Worker (apps/worker)"] -->|Consume Jobs| Redis
    Worker -->|Read Raw Files| MinIO
    Worker -->|Read/Write Normalized Logs & Findings| Mongo
    Worker -->|Progress Events via Redis PubSub| API

    Worker -->|6-Agent Pipeline| AIAdapter["Modular AI Provider Adapter"]
    AIAdapter -->|Local| Ollama["Ollama"]
    AIAdapter -->|Cloud Optional| Gemini["Gemini / OpenAI / HF"]
    AIAdapter -->|Offline/CI| Fallback["Deterministic Rule-Assisted Engine"]
```

---

## 3. Repository Structure

```text
tracemind/
  apps/
    web/                # Next.js App Router frontend
    api/                # Express REST API + Socket.IO server
    worker/             # BullMQ workers (ingestion, detection, AI agents)
  packages/
    types/              # Shared TypeScript interfaces & DTOs
    validation/         # Shared Zod schemas (API + forms + AI output contracts)
    shared/             # Logger, secret redactor, error classes, constants
    ui/                 # Shared UI primitives (optional or inside apps/web)
  infrastructure/
    docker/             # Dockerfiles (web, api, worker)
    nginx/              # Reverse proxy config
    monitoring/         # Prometheus & Grafana configs
  docs/
    architecture/       # TECHNICAL_ARCHITECTURE.md, DATABASE_DESIGN.md
    api/                # API_DOCUMENTATION.md
    product/            # Charter, PRD, BRD, User Stories, Roadmap
    security/           # SECURITY_REQUIREMENTS.md
  scripts/
    seed/               # Demo workspace & user seeding
    simulation/         # 6 deterministic incident scenarios
  docker-compose.yml
  .env.example
  README.md
```

---

## 4. AI Incident Detective — 6-Agent Pipeline

Instead of a single monolithic prompt, `apps/worker` executes a stateful 6-stage pipeline with Zod-validated structured outputs and strict evidence verification:

```mermaid
flowchart TD
    S0["Normalized Log Window + Context"] --> A1["1. Log Analyst Agent"]
    A1 -->|Error Clusters & Anomalies| A2["2. Timeline Reconstruction Agent"]
    A2 -->|Chronological Sequence & Trace Links| A3["3. Root Cause Investigation Agent"]
    A2 -->|Service Calls & Trace Hops| A4["4. Service Dependency Agent"]
    A3 -->|Ranked Hypotheses + Evidence Refs| A5["5. Resolution Recommendation Agent"]
    A4 -->|Impact Graph| A5
    A5 -->|Fixes & Verification Steps| A6["6. Incident Report Agent"]
    A6 -->|Ground-Truth Check against log_entries| DB["Persist to MongoDB & Emit Socket.IO"]
```

### Evidence Grounding Guardrail
Before persisting any finding, hypothesis, or timeline event:
1. Every `logEntryId` cited by an LLM is verified against the actual `log_entries` IDs passed in the investigation window.
2. Any hallucinated or non-existent `logEntryId` is stripped, and if a hypothesis loses all supporting evidence, its confidence is downgraded to `INCONCLUSIVE`.
3. Log messages are wrapped in explicit untrusted-data delimiters (`<UNTRUSTED_LOG_DATA>...</UNTRUSTED_LOG_DATA>`) to prevent prompt injection.

---

## 5. Investigation State Machine

`UPLOADED` -> `PROCESSING` -> `DETECTING` -> `INVESTIGATING` -> `GENERATING_REPORT` -> `COMPLETED` (or `FAILED` -> `RETRYING`).

Each stage writes a checkpoint to the `investigations` collection so a crashed worker can resume from the last completed agent stage without re-running completed LLM calls.

---

## 6. UI Layout & Wireframe Concept

- **App Shell:** Left collapsible sidebar (`Overview`, `Investigations`, `Logs`, `Services`, `Reports`, `Integrations`, `Team`, `Settings`), top bar with Workspace Switcher, Theme Toggle (Dark/Light), and `Simulate Incident` quick-action button.
- **Investigation Workspace (`/investigations/[id]`):**
  - **Header:** Incident title, severity badge, live AI stage stepper, `Export Report` button.
  - **Split-Panel Body:**
    - **Left/Main Pane (Tabs):** `Hypotheses & Evidence`, `Timeline`, `Service Graph (React Flow)`, `Resolutions & Checklist`, `Full Report`.
    - **Right/Drawer Pane:** **Evidence Explorer** — displays raw/normalized log entries; clicking any evidence pill in a hypothesis immediately focuses and highlights the exact log entry.
