# AI Engineering, LLM, Agent, RAG & MCP Audit

## 1. LLM Integration (`apps/api/src/ai/ai-provider.ts`)
- **Providers Supported:** `ollama`, `gemini`, `openai` (OpenAI-compatible), and `fallback` (Deterministic Rule-Assisted Engine).
- **Structured Output:** All external LLM outputs are parsed and validated through Zod (`hypothesisAgentOutputSchema`).
- **Live Key Status:** No paid external OpenAI/Gemini API keys are configured in `.env`, so runtime defaults to `fallback` (or local `ollama` if started).

## 2. 6-Agent Investigation Pipeline (`apps/api/src/ai/investigation-pipeline.ts`)
- **Agents:** `LOG_ANALYST`, `TIMELINE_RECONSTRUCTION`, `ROOT_CAUSE_ANALYSIS`, `SERVICE_DEPENDENCY`, `RESOLUTION_RECOMMENDATION`, `INCIDENT_REPORT`.
- **Stage Checkpointing:** Each stage updates `investigations.status`, `currentStage`, and `completedStages` and emits `investigation:status` over Socket.IO.
- **Evidence Grounding:** `verifyAndBuildEvidenceRefs()` strips any cited `entryCode` not present in MongoDB `log_entries`; if zero verified citations remain, confidence is downgraded to `INCONCLUSIVE`.

## 3. RAG / Retrieval (`POST /api/investigations/ask`)
- Performs keyword & severity relevance scoring over real MongoDB `LogEntry` documents in the active workspace and returns grounded `evidenceRefs`.
- Does **not** use a vector database (e.g., Pinecone/Qdrant); documented as lexical/relevance retrieval over MongoDB.

## 4. MCP Integration
- **Status:** Not used / not present in TraceMind. No mocked MCP servers or fake tool results exist.
