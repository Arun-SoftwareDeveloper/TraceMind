# TraceMind Design System

**Version:** 1.0  
**Identity:** Digital Forensics & Incident Command Center  
**Owner:** Design System Architect & UI/UX Organization  

---

## 1. Design Philosophy

TraceMind is an **evidence-first incident intelligence platform**. Every visual decision serves three engineering goals:
1. **Signal over Noise:** Dense telemetry (logs, traces, timelines, graphs) must remain scannable during high-stress production outages.
2. **Forensic Precision:** Monospace identifiers (`LOG-1004`, `TRC-102`, `REQ-8871`), crisp `1px` hairline borders, and tabular numbers align columns effortlessly.
3. **Truthfulness:** Visual hierarchy clearly separates **Confirmed Telemetry** (logs, spans, metrics) from **AI Hypotheses** (ranked confidence badges + clickable evidence links).

---

## 2. Token Architecture

All colors, surfaces, borders, typography, and motion curves are defined centrally as CSS custom properties in `apps/web/src/app/globals.css` and mapped into Tailwind CSS via `apps/web/tailwind.config.ts`. Components **must** reference semantic tokens (`bg-card`, `text-foreground`, `border-border`, `text-primary`) and never hardcode raw hex values.

---

## 3. Navigation Architecture (14 Core Sections)

Grouped into 4 logical operational domains in the left command rail:
- **Command:** Overview, Incidents
- **Telemetry & Forensics:** Log Explorer, Event Explorer, Trace Explorer, Incident Timeline
- **Intelligence & Remediation:** AI Investigation, Root Cause Analysis, Service Map, Fix Recommendations, Verification Center
- **Governance:** Reports, Integrations, Settings
