# TraceMind Design Decisions

| ID | Decision | Rationale |
| :--- | :--- | :--- |
| **DD-01** | Precision Cyan (`192 95% 48%`) on Obsidian Slate (`220 42% 5%`) | High-legibility forensic contrast distinct from Datadog purple or Grafana orange |
| **DD-02** | 4-Domain Grouped Sidebar (14 routes) | Keeps deep investigation tools (Traces, Timelines, RCA, Verification) 1 click away without clutter |
| **DD-03** | Neutral `UserSilhouette` instead of initial-circles | Enforces enterprise seriousness and avoids decorative letter-avatar noise |
| **DD-04** | Split-panel Evidence Explorer + Trace Waterfall | Lets engineers jump directly from AI hypotheses to exact `LOG-xxxx` / span records |
