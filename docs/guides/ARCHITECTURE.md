# TraceMind Architecture Guide

See also [TECHNICAL_ARCHITECTURE.md](../architecture/TECHNICAL_ARCHITECTURE.md) and [DATABASE_DESIGN.md](../architecture/DATABASE_DESIGN.md).

- **Frontend (`apps/web`):** Next.js 15 App Router, React, TypeScript, Tailwind CSS, TanStack Query, Zustand, Recharts, React Flow.
- **API (`apps/api`):** Express, TypeScript, Mongoose (18 collections), JWT Access/Refresh rotation, 4-tier RBAC, Socket.IO, Prometheus `/metrics`.
- **Workers (`apps/worker`):** BullMQ + Redis async ingestion & processing (with inline fallback when Redis is absent).
- **AI Pipeline:** Modular `AIProvider` (`ollama`, `gemini`, `openai`, `fallback`) + `<UNTRUSTED_LOG_DATA>` prompt-injection delimiters + `verifyAndBuildEvidenceRefs()` grounding verifier.
