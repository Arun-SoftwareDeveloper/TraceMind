# TraceMind Investigation Workflow Guide

## Workflow A — First Incident Investigation
`Overview` → Select Incident → Review Severity & Affected Services → `Timeline` → `Log Explorer` → `Trace Explorer` → `Root Cause Analysis` → `Fix Recommendations` → `Verification Center`.

## Workflow B — Service Failure Investigation
`Service Map` → Identify `CRITICAL` or `DEGRADED` node → Inspect upstream/downstream edges → Inspect correlated logs & traces → Export Investigation Report.

## Workflow C — AI Investigation
Select Incident → `Run AI Detective` → Watch 6-agent pipeline (`Log Analyst`, `Timeline`, `Root Cause`, `Service Dependency`, `Resolution`, `Report`) → Verify clickable `LOG-xxxx` evidence citations → Review confidence (`HIGH`/`MEDIUM`/`LOW`/`INCONCLUSIVE`).

## Workflow D — Fix Verification
Open Investigation Workspace → `Resolutions & Checklist` tab → Approve recommended fix → Check off verification steps → Export final `.md` or `.json` Incident Report.
