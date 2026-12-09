# TraceMind Troubleshooting Guide

- **Port 3000 or 4000 already in use (`EADDRINUSE`):** Run `apps/api` on `4001` (`API_PORT=4001` in `.env`) and `apps/web` on `3001` (`npx next dev -p 3001`), with `apps/web/.env.local` pointing `NEXT_PUBLIC_API_URL=http://localhost:4001/api`.
- **MinIO (`localhost:9000`) `ECONNREFUSED`:** Expected when Docker MinIO is not running; `storage.service.ts` automatically falls back to local disk `.data/uploads/`.
- **Redis (`localhost:6379`) `ECONNREFUSED`:** `queue.service.ts` automatically falls back to inline ingestion processing when Redis is unavailable.
- **Demo login says "Demo account not seeded yet":** Run `npx tsx scripts/seed/seed-demo.ts` with `DEMO_RECRUITER_PASSWORD` set in `.env`.
