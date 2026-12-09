# TraceMind — Sprint Backlog

**Owner:** COO & Product Manager  
**Statuses:** `Backlog` | `Ready` | `In Progress` | `Code Review` | `QA Testing` | `Blocked` | `Completed`  

---

## Sprint 0 — Product Discovery & Architecture
| Task ID | Department | Priority | Description | Acceptance Criteria | Dependencies | Status | Test Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TM-001** | Executive / PM | P0 | Org structure, kickoff, Project Charter & Roadmap | `PROJECT_CHARTER.md` & `PRODUCT_ROADMAP.md` complete | None | Completed | N/A |
| **TM-002** | Business / Research | P0 | Customer discovery (3 personas), BRD, PRD & User Stories | `BUSINESS_REQUIREMENTS.md`, `PRODUCT_REQUIREMENTS.md`, `USER_STORIES.md` complete | TM-001 | Completed | N/A |
| **TM-003** | CTO / DBA / Security | P0 | Tech stack, Architecture, DB Schema, API, Security & Testing docs | All architecture & engineering docs complete | TM-002 | Completed | N/A |

---

## Sprint 1 — Foundation (Code Implemented — Pending Local Node/Docker Verification)
| Task ID | Department | Priority | Description | Acceptance Criteria | Dependencies | Status | Test Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TM-101** | DevOps / CTO | P0 | Initialize monorepo (`apps/web`, `apps/api`, `apps/worker`, `packages/*`), TypeScript configs, ESLint/Prettier, `.env.example` | Root workspace builds & typechecks cleanly | TM-003 | QA Testing | Pending |
| **TM-102** | DevOps / DBA | P0 | Docker Compose for MongoDB, Redis, MinIO + health check endpoints | `docker-compose up` starts infra; `/api/health` returns 200 | TM-101 | QA Testing | Pending |
| **TM-103** | Backend / Security | P0 | Express API + Mongoose models (Users, Orgs, Workspaces, Members) + JWT Auth + RBAC middleware | Register, login, refresh, logout, workspace creation & role guards tested via Supertest | TM-102 | QA Testing | Pending |
| **TM-104** | Frontend / Design | P0 | Next.js App Router shell, Tailwind + shadcn/ui theme (Dark/Light), Auth pages, App Sidebar & Workspace Switcher | User can register, login, switch workspaces, and navigate shell | TM-103 | QA Testing | Pending |

---

## Sprint 2 — Log Management (Code Implemented — Pending Local Node/Docker Verification)
| Task ID | Department | Priority | Description | Acceptance Criteria | Dependencies | Status | Test Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TM-201** | Backend / Security | P0 | Log upload (`POST /api/logs/upload`, `/ingest`) + MinIO storage + Secret Redactor | Secrets masked; invalid types/sizes rejected | TM-103 | QA Testing | Pending |
| **TM-202** | Backend / DBA | P0 | BullMQ `log-ingestion` worker + JSON/TXT/CSV parsers + `log_entries` persistence | 10k lines normalized < 5s; malformed lines quarantined | TM-201 | QA Testing | Pending |
| **TM-203** | SRE / QA | P0 | Deterministic Incident Simulator (Scenarios A–F) + `POST /api/logs/simulate` | 6 scenarios produce labeled `[SIMULATED]` logs | TM-202 | QA Testing | Pending |
| **TM-204** | Frontend | P0 | Logs page: Upload/Paste modal, Simulator launcher, Searchable/Filterable Log Viewer | Filter by level, service, traceId, search text | TM-202 | QA Testing | Pending |

---

## Sprint 3 — Incident Detection & Dashboard (Code Implemented — Pending Local Node/Docker Verification)
| Task ID | Department | Priority | Description | Acceptance Criteria | Dependencies | Status | Test Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TM-301** | Backend / SRE | P0 | Detection Engine worker (error spikes, 5xx, DB, timeouts, OOM, latency) & Incident grouping | Incidents created with severity & affected services | TM-202 | QA Testing | Pending |
| **TM-302** | Frontend | P0 | Overview Dashboard (KPI cards, Recharts severity/health charts, recent investigations, filters) | Real metrics rendered with loading/empty states | TM-301 | QA Testing | Pending |

---

## Sprint 4 — AI Investigation Engine (Code Implemented — Pending Local Node/Docker Verification)
| Task ID | Department | Priority | Description | Acceptance Criteria | Dependencies | Status | Test Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TM-401** | AI Lead | P0 | Modular `AIProvider` (Ollama, Gemini, OpenAI-compat, Deterministic Fallback) + Zod output contracts | Provider swappable via env/config | TM-101 | QA Testing | Pending |
| **TM-402** | AI Devs | P0 | 6-Agent Investigation Pipeline in BullMQ `ai-investigation` worker with stage checkpoints | All 6 agents run, persist outputs, and handle resume/retry | TM-401, TM-301 | QA Testing | Pending |
| **TM-403** | AI / Security | P0 | Evidence Grounding Verifier & Prompt Injection Defense tests | 0 hallucinated IDs; injection test passes | TM-402 | QA Testing | Pending |

---

## Sprint 5 — Investigation Workspace UX (Code Implemented — Pending Local Node/Docker Verification)
| Task ID | Department | Priority | Description | Acceptance Criteria | Dependencies | Status | Test Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TM-501** | Backend / Frontend | P0 | Socket.IO live investigation progress updates | UI updates stage stepper in real time | TM-402 | QA Testing | Pending |
| **TM-502** | Frontend / Design | P0 | Split-panel Investigation Workspace, Clickable Evidence Explorer, React Flow Dependency Graph | Clicking evidence highlights exact log entry | TM-501 | QA Testing | Pending |
| **TM-503** | Frontend / Backend | P0 | Resolution approval/rejection, Verification checklist, Report Markdown/JSON export | State persists; `.md`/`.json` downloads cleanly | TM-502 | QA Testing | Pending |

---

## Sprint 6 & 7 — Production Readiness & SaaS Polish (Code Implemented — Pending Local Node/Docker Verification)
| Task ID | Department | Priority | Description | Acceptance Criteria | Dependencies | Status | Test Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TM-601** | QA / Security | P0 | Full Vitest, Supertest, Playwright E2E & Tenant Isolation test suite | All tests pass in CI | TM-503 | QA Testing | Pending |
| **TM-602** | DevOps / SRE | P1 | Production Dockerfiles, Nginx config, Prometheus `/metrics`, GitHub Actions CI | CI pipeline green; `docker-compose` prod build works | TM-601 | QA Testing | Pending |
| **TM-701** | Marketing / Frontend | P1 | SaaS Landing Page (`/welcome`), Pricing Tiers (`/pricing` + Razorpay Test Mode), Demo Seed & Final Docs | Complete 5-min portfolio demo ready | TM-602 | QA Testing | Pending |
