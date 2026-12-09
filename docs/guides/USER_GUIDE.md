# TraceMind First-Time User Guide

## What is TraceMind?
TraceMind is an **AI Incident Detective**. Instead of manually searching through thousands of log lines during an outage, TraceMind normalizes your logs, detects failure patterns, correlates distributed traces, and produces evidence-backed root cause hypotheses.

## Telemetry in Plain Language
- **Logs:** Timestamped messages written by your application (`LOG-1004: Connection acquisition timeout`).
- **Events:** Significant anomalies extracted from logs (HTTP 500s, OOM kills, circuit breakers).
- **Traces:** End-to-end request paths across microservices (`Trace ID: TRC-102`).
- **Metrics:** Aggregated counts, latency (`ms`), and Incident Health Score.

## Getting Started
1. Open `/onboarding` for the interactive 5-step guided tour.
2. Open `/logs` (**Log Explorer**) to upload `.json`, `.csv`, or `.txt` logs—or click **Scenario A–F** in the Simulator.
3. Review detected incidents on `/` (**Overview**) or `/incidents`, then click **Investigate**.
