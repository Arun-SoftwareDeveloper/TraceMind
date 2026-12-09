# TraceMind — Business Requirements Document (BRD)

**Owner:** Business Analyst, Client Requirements Manager, Market Research Analyst, CFO  
**Version:** 1.0  

---

## 1. Customer Discovery Exercise

We conducted structured discovery interviews across three core target personas.

### Persona 1: Alex Rivera — Senior Backend Developer (Series A SaaS Startup)
- **Context:** Works on a 12-microservice Node.js/PostgreSQL/Redis backend. On-call rotation every 3 weeks.
- **Current Workflow:** Gets paged at 2:00 AM, opens CloudWatch/ELK, downloads 50MB of JSON logs, writes ad-hoc `jq` scripts to filter by `requestId`, manually stitches together timestamps across `api-gateway` and `payment-service`.
- **Pain Points:**
  1. *"I spend 45 minutes just finding which service failed first."*
  2. *"Stack traces alone don't show the upstream timeout or connection pool exhaustion that caused them."*
  3. *"Writing the post-mortem the next morning takes another hour."*
- **Desired Outcome:** Paste or upload logs from the incident window and get a chronological timeline of what broke first, with links to the exact log lines.

### Persona 2: Priya Nair — DevOps / Site Reliability Engineer (Mid-Size Fintech)
- **Context:** Manages Kubernetes/EC2 workloads, Prometheus, Grafana, and incident response SLAs.
- **Current Workflow:** Coordinates war rooms in Slack, tracks cascading failures across payment gateways, Redis caches, and auth services.
- **Pain Points:**
  1. *"Junior devs jump to conclusions during outages without checking downstream dependencies."*
  2. *"We need confidence levels and verification steps—not a black-box AI saying 'restart the server'."*
  3. *"Sensitive customer tokens and API keys sometimes leak into logs; we cannot send raw unredacted logs to random third-party LLMs."*
- **Desired Outcome:** Automatic secret redaction before AI analysis, a visual service dependency impact graph, ranked hypotheses with confidence scores, and a verification checklist.

### Persona 3: Marcus Chen — Engineering Manager (Growth-Stage Tech Company)
- **Context:** Leads 3 product squads (25 engineers). Accountable for MTTR, uptime SLAs, and executive incident summaries.
- **Current Workflow:** Reviews incident Slack channels and asks engineers to summarize root causes in Notion/Confluence.
- **Pain Points:**
  1. *"Every engineer writes incident reports differently; half of them lack evidence or preventive action items."*
  2. *"I need a single dashboard showing active vs. resolved incidents, severity distribution, and average investigation time."*
  3. *"We need role-based access so viewers/stakeholders can read reports without modifying workspace settings."*
- **Desired Outcome:** Standardized, exportable incident reports, workspace RBAC (Owner, Admin, Developer, Viewer), and executive KPI metrics.

---

## 2. Market Research & Competitive Differentiation

| Competitor | Strengths | Gaps TraceMind Exploits |
| :--- | :--- | :--- |
| **Datadog / New Relic** | Deep APM, metrics, live log streaming | Expensive; requires heavy instrumentation; minimal autonomous root-cause synthesis |
| **Sentry** | Great exception grouping & stack traces | Focused on single-app errors; weak on cross-service log timeline reconstruction |
| **PagerDuty / Incident.io** | Incident alerting, Slack war-room workflows | Coordinates *people*, does not investigate *logs/traces* |
| **Generic ChatGPT / LLM Paste** | Quick ad-hoc Q&A | Token limits, no log normalization, hallucinates IDs, no secret redaction, no persistence/RBAC |

**TraceMind Positioning:** *"The AI Incident Detective that bridges raw telemetry and structured post-mortems—with strict evidence grounding, secret redaction, and zero vendor lock-in."*

---

## 3. Prioritized Business Requirements

| ID | Requirement | Priority | Source Persona |
| :--- | :--- | :--- | :--- |
| **BR-01** | Multi-format log ingestion (JSON, TXT, CSV, paste, API) with automatic normalization | P0 (MVP) | Backend Dev |
| **BR-02** | Automated secret redaction & safe parsing before storage/LLM processing | P0 (MVP) | SRE |
| **BR-03** | Multi-agent AI investigation producing evidence-linked findings (clickable log IDs) | P0 (MVP) | Backend Dev, SRE |
| **BR-04** | Chronological incident timeline reconstruction & service dependency graph | P0 (MVP) | Backend Dev, SRE |
| **BR-05** | Multi-tenant workspace isolation with RBAC (Owner, Admin, Developer, Viewer) | P0 (MVP) | Eng Manager |
| **BR-06** | Built-in Incident Simulator (6 deterministic scenarios) for zero-setup demos | P0 (MVP) | All / GTM |
| **BR-07** | Real-time investigation progress updates via WebSockets (Socket.IO) | P0 (MVP) | Backend Dev |
| **BR-08** | Exportable structured Incident Reports (Markdown / JSON) + Verification Checklist | P0 (MVP) | Eng Manager, SRE |
| **BR-09** | Pluggable AI providers (Ollama local, Gemini, OpenAI-compatible, Hugging Face) | P0 (MVP) | CTO / CFO |
| **BR-10** | Optional SaaS subscription tiers & Razorpay Test Mode billing demonstration | P2 (Post-Core) | CFO / Sales |

---

## 4. SaaS Business Model & Cost Controls (CFO)

### Subscription Tiers (Feature & Quota Gating)
| Feature / Limit | Free | Developer | Team | Enterprise |
| :--- | :--- | :--- | :--- | :--- |
| Workspaces | 1 | 3 | 10 | Unlimited |
| Investigations / month | 20 | 200 | 1,000 | Unlimited |
| Max Log File Size | 5 MB | 25 MB | 100 MB | 500 MB |
| Log Retention | 7 days | 30 days | 90 days | Custom |
| Team Members & RBAC | 2 users | 5 users | 25 users | Unlimited |
| Integrations (Slack/Discord/Webhooks) | Basic | Full | Full | Custom + Audit Logs |

*Note: Local development and the built-in Demo Simulator are never artificially blocked by billing.*

### Infrastructure Cost Strategy
- **Local & Portfolio Deployment:** \$0/month using Docker Compose (MongoDB, Redis, MinIO, Ollama or Gemini free tier).
- **Low-Cost Cloud Deployment:** Single AWS EC2 `t3.small`/`t3.medium` + MongoDB Atlas Free Tier (M0) + Upstash Redis Free Tier + S3/MinIO (~ \$15–\$30/month).
- **Cost Controls:** Token budgets per investigation, log chunking/summarization before LLM calls, and deterministic rule-based pre-filtering so LLMs only analyze relevant error windows rather than 100% of healthy `INFO` logs.
