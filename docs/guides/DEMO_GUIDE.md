# TraceMind Demo Guide

## Demo Account & Environment Security
- **Configured Demo Email:** `nexusoperations001@gmail.com`
- **Password Management:** The demo password is configured strictly via `DEMO_RECRUITER_PASSWORD` in `.env` (never hardcoded in frontend code, public READMEs, or source control). Its bcrypt hash is stored in MongoDB by `scripts/seed/seed-demo.ts`.
- **Owner Password Reset:** To rotate the demo password, update `DEMO_RECRUITER_PASSWORD` in `.env` or use the `/forgot-password` flow in development mode.

## Preloaded Demo Data (`[SIMULATED]`)
1. **Scenario A (Unresolved `CRITICAL`):** Database Connection Pool Exhaustion across `api-gateway` and `payment-service`, complete with a 6-agent AI Investigation, ranked hypothesis, timeline, and report.
2. **Scenario C (Resolved `HIGH`):** Redis Cache Failure across `catalog-service` and `api-gateway`.
