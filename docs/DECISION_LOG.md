# TraceMind — Architecture Decision Log (ADR)

**Owner:** CTO  

---

## ADR-001: TypeScript Monorepo (`apps/*` + `packages/*`)
- **Decision:** Use a single repository with `apps/web`, `apps/api`, `apps/worker`, and shared `packages/types`, `packages/validation`, `packages/shared`.
- **Rationale:** Sharing Zod schemas and TypeScript interfaces between Next.js, Express, and BullMQ workers eliminates contract drift and speeds up full-stack iteration.

## ADR-002: MongoDB + MinIO Separation for Logs
- **Decision:** Store raw uploaded log files in MinIO (S3-compatible) and normalized queryable `log_entries` in MongoDB with compound indexes and TTL expiration.
- **Rationale:** Prevents MongoDB 16MB BSON document limits on large uploads while keeping indexed search and evidence-linking fast.

## ADR-003: BullMQ + Redis for Async Ingestion & AI Pipelines
- **Decision:** Offload log parsing, incident detection, and the 6-agent AI workflow to BullMQ workers rather than running them in Express HTTP request handlers.
- **Rationale:** AI investigations can take 10–60+ seconds; BullMQ provides stage checkpointing, automatic retries, backpressure, and Socket.IO progress streaming.

## ADR-004: Modular AI Provider with Deterministic Rule-Assisted Fallback
- **Decision:** Abstract LLM calls behind an `AIProvider` interface supporting Ollama, Gemini, OpenAI-compatible, and Hugging Face, plus a deterministic Rule-Assisted Fallback engine.
- **Rationale:** Guarantees zero vendor lock-in, zero mandatory API cost for local evaluation, and reproducible CI tests when external LLM keys are absent.

## ADR-005: Evidence-Grounding Post-Processor
- **Decision:** Validate every AI-cited `logEntryId` against the actual `log_entries` IDs in the investigation window before persisting to MongoDB.
- **Rationale:** Eliminates fabricated log citations and enforces the core product promise (*"Unknown/Inconclusive"* when evidence is insufficient).
