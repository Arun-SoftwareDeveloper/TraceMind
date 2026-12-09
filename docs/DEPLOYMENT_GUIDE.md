# TraceMind — Deployment Guide

**Owner:** Infrastructure & DevOps Engineer, SRE Engineer  

---

## 1. Local Development (Docker Compose — Zero Cost)

### Prerequisites
- Node.js 20+
- Docker & Docker Compose
- (Optional) Ollama installed locally for local LLM inference, or a Gemini/OpenAI API key, or use the built-in Deterministic Rule-Assisted AI Fallback.

### Services in `docker-compose.yml`
- `web`: Next.js frontend (`:3000`)
- `api`: Express API + Socket.IO (`:4000`)
- `worker`: BullMQ background worker
- `mongodb`: MongoDB 7 (`:27017`)
- `redis`: Redis 7 (`:6379`)
- `minio`: MinIO S3-compatible object storage (`:9000`, console `:9001`)
- `nginx`: Reverse proxy (`:80`)

---

## 2. Low-Cost Cloud Deployment (MVP Stage)
- **Compute:** Single AWS EC2 `t3.small` or `t3.medium` running Docker Compose (`web`, `api`, `worker`, `nginx`).
- **Database:** MongoDB Atlas Free Tier (M0) or managed instance.
- **Cache/Queue:** Upstash Redis or local Redis container with AOF persistence.
- **Storage:** AWS S3 bucket with lifecycle rule matching plan retention.
- **Monitoring:** Prometheus scraping `/metrics` + Grafana dashboard + `/api/health` uptime probe.

*Future Scaling Note:* Kubernetes (EKS/GKE) is intentionally deferred until horizontal autoscaling of independent `worker` pools is required by production traffic.
