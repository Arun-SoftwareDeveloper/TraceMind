# TraceMind Quick Start Guide

## 1. Prerequisites
- Node.js 20+
- MongoDB (local or Docker Compose)
- (Optional) Redis & MinIO via `docker compose up -d`

## 2. Local Setup
```powershell
cp .env.example .env
# Set DEMO_RECRUITER_PASSWORD in .env
npm install
npm run build --workspace=packages/types
npm run build --workspace=packages/validation
npm run build --workspace=packages/shared
npx tsx scripts/seed/seed-demo.ts
npm run dev:api
npm run dev:web
```

## 3. Open TraceMind
Visit `http://localhost:3001/login` and click **1-Click Recruiter Demo Sign In** (`nexusoperations001@gmail.com`).
