# TraceMind — AWS Hosting & Container Orchestration Guide

## Option A: Low-Cost AWS EC2 (Docker Compose — Recommended MVP)
1. Launch an Ubuntu 24.04 EC2 instance (`t3.small` or `t3.medium`), open ports `80` and `443`.
2. Install Docker & Docker Compose.
3. Clone your GitHub repo and configure `.env` (using MongoDB Atlas + strong `JWT_*` secrets).
4. Start all orchestrated containers (`mongodb`, `redis`, `minio`, `api`, `worker`, `web`, `nginx`):
   ```bash
   docker compose up -d --build
   ```

## Option B: Production AWS EKS (Kubernetes + ECR + ALB)
1. Create ECR repositories (`tracemind-api`, `tracemind-worker`, `tracemind-web`).
2. Create an EKS cluster (`tracemind-prod-eks`) with AWS Load Balancer Controller.
3. Create the Kubernetes secret (never commit secrets to Git):
   ```bash
   kubectl create namespace tracemind
   kubectl create secret generic tracemind-secrets -n tracemind \
     --from-literal=MONGODB_URI="mongodb+srv://..." \
     --from-literal=JWT_ACCESS_SECRET="..." \
     --from-literal=JWT_REFRESH_SECRET="..." \
     --from-literal=S3_ACCESS_KEY="..." \
     --from-literal=S3_SECRET_KEY="..." \
     --from-literal=SMTP_PASSWORD="..."
   ```
4. Apply Kustomize manifests:
   ```bash
   kubectl apply -k infrastructure/k8s
   ```
5. In GitHub → **Settings → Secrets → Actions**, add `AWS_ROLE_ARN` so `.github/workflows/cd-aws.yml` builds, pushes to ECR, and rolls out to EKS automatically on release tags (`v*`) or manual dispatch.
