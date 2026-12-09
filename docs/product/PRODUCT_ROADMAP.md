# TraceMind — Product Roadmap

**Owner:** Product Manager & COO  
**Sprint Cadence:** 1-Week Sprints  

---

| Sprint | Phase | Core Deliverables | Exit Criteria |
| :--- | :--- | :--- | :--- |
| **Sprint 0** | Discovery & Architecture | Org structure, kickoff, personas, PRD, BRD, Architecture, DB Schema, Sprint Backlog | Architecture & MVP approved by user |
| **Sprint 1** | Foundation | Monorepo setup, Next.js + Tailwind/shadcn UI shell, Express API, MongoDB + Redis + MinIO Docker Compose, Auth (JWT + RBAC), Workspaces | User can register, login, switch workspaces, and view authenticated shell |
| **Sprint 2** | Log Management | File upload (JSON/TXT/CSV/paste), MinIO storage, BullMQ ingestion worker, normalization & secret redaction, Log Viewer with search/filters, 6 Simulator datasets | Logs upload, normalize, redact secrets, and display in searchable Log Viewer |
| **Sprint 3** | Incident Detection | Configurable detection rules, event grouping, severity classification, Main Dashboard KPIs & Recharts, Incident list & detail | Ingested logs automatically generate classified Incidents visible on Dashboard |
| **Sprint 4** | AI Investigation Engine | Modular AI Provider (Ollama, Gemini, OpenAI-compat, Deterministic Fallback), 6-Agent workflow, Evidence grounding validation, Prompt injection defense | End-to-end AI investigation produces persisted timeline, hypotheses, and report |
| **Sprint 5** | Investigation Workspace UX | Split-panel Investigation Workspace, Socket.IO live progress, Clickable Evidence Explorer, React Flow dependency graph, Verification checklist, Report export | Complete 5-minute interactive demo working end-to-end |
| **Sprint 6** | Production Readiness | Tenant isolation & security audit, Vitest/Supertest/Playwright suite, AI grounding evals, Prometheus/health endpoints, GitHub Actions CI, Nginx | All automated tests & CI checks pass; Docker production build verified |
| **Sprint 7** | SaaS Polish & Launch | SaaS Landing page, Pricing tiers & optional Razorpay Test Mode, Onboarding flow, Final README & walkthrough docs | Portfolio-ready SaaS product |
