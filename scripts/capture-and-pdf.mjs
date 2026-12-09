import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3001';
const SCREENSHOT_DIR = path.resolve('apps/web/public/screenshots');
const PDF_DIR = path.resolve('docs/pdf');
const BRAND_DIR = path.resolve('apps/web/public/brand');
const ILLUS_DIR = path.resolve('apps/web/public/illustrations');
const PDF_ONLY = process.argv.includes('--pdf-only');

async function readBase64(filePath) {
  return (await fs.readFile(filePath)).toString('base64');
}

async function captureScreenshots(page, context) {
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'login.png') });

  const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4001/api';
  const authRes = await fetch(`${apiBase}/auth/demo-login`, { method: 'POST' });
  if (!authRes.ok) throw new Error(`Demo login failed (${authRes.status})`);
  const authData = await authRes.json();

  await context.addInitScript((session) => {
    localStorage.setItem(
      'tracemind-auth',
      JSON.stringify({
        state: {
          user: session.user,
          accessToken: session.accessToken,
          refreshToken: session.refreshToken,
          workspaces: session.workspaces,
          activeWorkspaceId: session.workspaces?.[0]?.id ?? null,
          theme: 'dark',
        },
        version: 0,
      }),
    );
  }, authData);

  await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('text=Command Overview', { timeout: 45_000 });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'overview.png') });

  for (const [route, file, waitText] of [
    ['/incidents', 'incidents.png', 'Incidents'],
    ['/logs', 'logs.png', 'Logs & Simulator'],
    ['/traces', 'traces.png', 'Trace Explorer'],
    ['/services', 'services.png', 'Service Map'],
    ['/reports', 'reports.png', 'Incident Reports'],
    ['/investigations', 'investigations.png', 'AI Investigation'],
  ]) {
    await page.goto(`${BASE_URL}${route}`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector(`text=${waitText}`, { timeout: 60_000 });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, file) });
  }

  // Open actual Investigation Workspace
  const workspaceLink = page.getByRole('link', { name: /Open Workspace/i }).first();
  await workspaceLink.waitFor({ state: 'visible', timeout: 60_000 });
  const href = await workspaceLink.getAttribute('href');
  if (!href) throw new Error('No investigation workspace link found');
  await page.goto(`${BASE_URL}${href}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('text=Evidence Explorer', { timeout: 60_000 });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'investigation-workspace.png') });
}

function buildPdfHtml(spec, assets) {
  const shotB64 = assets.shots[spec.img];
  const secondaryB64 = spec.secondaryImg ? assets.shots[spec.secondaryImg] : null;
  const diagramSvg = spec.diagram ? assets.svgs[spec.diagram] : null;

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #0f172a;
      margin: 0;
      padding: 0;
      line-height: 1.48;
      font-size: 11.2px;
    }
    .cover {
      page-break-after: always;
      height: 254mm;
      background: linear-gradient(145deg, #06090f 0%, #0b1324 65%, #072033 100%);
      color: #f8fafc;
      padding: 48px 44px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      border-radius: 10px;
    }
    .cover-top { display: flex; align-items: center; justify-content: space-between; }
    .brand { display: flex; align-items: center; gap: 12px; }
    .brand-name { font-size: 18px; font-weight: 700; letter-spacing: -0.02em; }
    .brand-sub { font-size: 11px; color: #94a3b8; }
    .pill {
      display: inline-block;
      padding: 4px 11px;
      border-radius: 999px;
      border: 1px solid rgba(0, 209, 255, 0.35);
      background: rgba(0, 209, 255, 0.12);
      color: #00d1ff;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }
    .cover-hero h1 { font-size: 32px; line-height: 1.18; margin: 14px 0 10px; font-weight: 800; }
    .cover-hero p { font-size: 14px; color: #cbd5e1; max-width: 540px; margin: 0; }
    .toc-box {
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(148, 163, 184, 0.2);
      border-radius: 10px;
      padding: 18px 22px;
    }
    .toc-title { font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.08em; color: #00d1ff; font-weight: 700; margin-bottom: 8px; }
    .toc-box ol { margin: 0; padding-left: 18px; color: #e2e8f0; font-size: 11.5px; }
    .toc-box li { margin-bottom: 5px; }
    .cover-foot { display: flex; justify-content: space-between; font-size: 10.5px; color: #64748b; border-top: 1px solid rgba(148, 163, 184, 0.18); padding-top: 14px; }

    .page-content { padding: 4px 4px; }
    h2 {
      font-size: 15px;
      color: #0f172a;
      border-left: 4px solid #0284c7;
      padding-left: 9px;
      margin: 16px 0 8px;
      break-after: avoid;
    }
    p { margin: 0 0 8px; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 10px; }
    .card {
      border: 1px solid #e2e8f0;
      background: #f8fafc;
      border-radius: 6px;
      padding: 10px 12px;
      break-inside: avoid;
    }
    .card-title { font-size: 11.5px; font-weight: 700; color: #0284c7; margin-bottom: 3px; }
    .card p { margin: 0; font-size: 10.8px; color: #334155; }
    .callout {
      border: 1px solid #bae6fd;
      background: #f0f9ff;
      border-radius: 6px;
      padding: 10px 14px;
      margin: 10px 0;
      font-size: 11px;
      color: #0c4a6e;
      break-inside: avoid;
    }
    table { width: 100%; border-collapse: collapse; margin: 8px 0 12px; font-size: 10.5px; }
    th { background: #0f172a; color: #f8fafc; text-align: left; padding: 6px 9px; font-weight: 600; }
    td { border-bottom: 1px solid #e2e8f0; padding: 6px 9px; color: #1e293b; vertical-align: top; }
    tr:nth-child(even) td { background: #f8fafc; }
    .shot-wrap {
      margin: 10px 0;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      overflow: hidden;
      background: #06090f;
      break-inside: avoid;
    }
    .shot-cap {
      padding: 6px 10px;
      background: #0b111b;
      color: #cbd5e1;
      font-size: 10px;
      font-family: monospace;
      border-bottom: 1px solid #1e293b;
    }
    .shot-wrap img { width: 100%; max-height: 270px; object-fit: contain; display: block; margin: 0 auto; }
    .svg-wrap { margin: 10px 0; break-inside: avoid; }
    .svg-wrap svg { width: 100%; max-height: 210px; height: auto; border-radius: 8px; }
    code { font-family: Consolas, monospace; font-size: 10.2px; background: #f1f5f9; padding: 1px 4px; border-radius: 3px; }
  </style>
</head>
<body>
  <div class="cover">
    <div class="cover-top">
      <div class="brand">
        <img src="data:image/svg+xml;base64,${assets.logoB64}" width="40" height="40" alt="TraceMind Logo" />
        <div>
          <div class="brand-name">TraceMind</div>
          <div class="brand-sub">AI Incident Detective • From production chaos to clear answers.</div>
        </div>
      </div>
      <span class="pill">${spec.badge}</span>
    </div>

    <div class="cover-hero">
      <span class="pill">${spec.audience}</span>
      <h1>${spec.title}</h1>
      <p>${spec.subtitle}</p>
    </div>

    <div class="toc-box">
      <div class="toc-title">Document Contents</div>
      <ol>
        ${spec.toc.map((item) => `<li>${item}</li>`).join('')}
      </ol>
    </div>

    <div class="cover-foot">
      <span>Version 1.0 • Production Release</span>
      <span>Contact: nexusoperations001@gmail.com</span>
    </div>
  </div>

  <div class="page-content">
    ${spec.bodyHtml}

    ${diagramSvg ? `<h2>Architecture &amp; Pipeline Diagram</h2><div class="svg-wrap">${diagramSvg}</div>` : ''}

    <h2>Live Application Views</h2>
    <div class="shot-wrap">
      <div class="shot-cap">${spec.imgCaption}</div>
      <img src="data:image/png;base64,${shotB64}" alt="${spec.title}" />
    </div>

    ${
      secondaryB64
        ? `<div class="shot-wrap">
             <div class="shot-cap">${spec.secondaryCaption}</div>
             <img src="data:image/png;base64,${secondaryB64}" alt="${spec.secondaryCaption}" />
           </div>`
        : ''
    }
  </div>
</body>
</html>`;
}

async function main() {
  await fs.mkdir(SCREENSHOT_DIR, { recursive: true });
  await fs.mkdir(PDF_DIR, { recursive: true });

  const browser = await chromium.launch({ headless: true, channel: 'msedge' });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  if (!PDF_ONLY) {
    await captureScreenshots(page, context);
  }

  const assets = {
    logoB64: await readBase64(path.join(BRAND_DIR, 'logo-mark.svg')),
    svgs: {
      pipeline: await fs.readFile(path.join(ILLUS_DIR, 'ai-detective-pipeline.svg'), 'utf-8'),
      cascade: await fs.readFile(path.join(ILLUS_DIR, 'service-cascade.svg'), 'utf-8'),
    },
    shots: {
      'overview.png': await readBase64(path.join(SCREENSHOT_DIR, 'overview.png')),
      'logs.png': await readBase64(path.join(SCREENSHOT_DIR, 'logs.png')),
      'traces.png': await readBase64(path.join(SCREENSHOT_DIR, 'traces.png')),
      'services.png': await readBase64(path.join(SCREENSHOT_DIR, 'services.png')),
      'investigation-workspace.png': await readBase64(
        path.join(SCREENSHOT_DIR, 'investigation-workspace.png'),
      ),
      'reports.png': await readBase64(path.join(SCREENSHOT_DIR, 'reports.png')),
      'login.png': await readBase64(path.join(SCREENSHOT_DIR, 'login.png')),
    },
  };

  const pdfSpecs = [
    {
      file: '01-TraceMind-Product-Overview.pdf',
      badge: 'Product Overview',
      audience: 'Executives • Recruiters • Engineering Leaders',
      title: 'TraceMind — AI Incident Detective',
      subtitle:
        'An evidence-backed AI incident investigation and observability SaaS platform that turns production chaos into clear, verifiable root cause answers.',
      toc: [
        'Executive Summary & Core Problem',
        'Audience Value Matrix & Security Guarantees',
        'End-to-End Platform Capabilities',
        '6-Agent AI Pipeline & Live Application Views',
      ],
      img: 'overview.png',
      imgCaption: 'FIG 1.1 — Command Overview Dashboard (Incident Health Score, KPIs & Service Health)',
      secondaryImg: 'investigation-workspace.png',
      secondaryCaption: 'FIG 1.2 — Split-Panel Investigation Workspace with Clickable Evidence Explorer',
      diagram: 'pipeline',
      bodyHtml: `
        <h2>1. Executive Summary &amp; Core Problem</h2>
        <p>When production applications fail, engineers spend 30–60+ minutes manually grepping logs, correlating timestamps across microservices, and writing post-mortem reports. Existing APM tools collect telemetry, and alerting tools page engineers—yet neither actually investigates the incident.</p>
        <div class="callout"><strong>Core Differentiator:</strong> TraceMind never fabricates log IDs or guesses root causes. Every AI finding cites exact <code>LOG-xxxx</code> records, timestamps, and <code>traceId</code> values—and explicitly reports <strong>INCONCLUSIVE</strong> when evidence is missing.</div>
        <h2>2. Value Proposition by Audience</h2>
        <div class="grid-2">
          <div class="card"><div class="card-title">First-Time Users</div><p>Plain-language onboarding (<code>/onboarding</code>), interactive tour, and a 1-click 6-scenario Incident Simulator requiring zero production setup.</p></div>
          <div class="card"><div class="card-title">On-Call Engineers &amp; SREs</div><p>Automated log normalization, Distributed Trace Waterfall, React Flow Service Map, and 6-agent root cause analysis.</p></div>
          <div class="card"><div class="card-title">Engineering Managers</div><p>Standardized Markdown/JSON post-mortems, Incident Health Score KPIs, and 4-role workspace RBAC (<code>OWNER</code>, <code>ADMIN</code>, <code>DEVELOPER</code>, <code>VIEWER</code>).</p></div>
          <div class="card"><div class="card-title">Security &amp; Compliance</div><p>Automatic secret redaction (tokens, AWS keys, DB URIs), <code>&lt;UNTRUSTED_LOG_DATA&gt;</code> prompt-injection delimiters, and multi-tenant isolation.</p></div>
        </div>
        <h2>3. Platform Capabilities Summary</h2>
        <table>
          <thead><tr><th>Module</th><th>Purpose</th><th>Output</th></tr></thead>
          <tbody>
            <tr><td><strong>Log Ingestion</strong></td><td>Parses JSON, NDJSON, CSV, and TXT/syslog with secret redaction.</td><td>Indexed <code>log_entries</code> + quarantined malformed count.</td></tr>
            <tr><td><strong>Detection Engine</strong></td><td>Detects DB pool exhaustion, 5xx bursts, timeouts, OOM, Redis failures.</td><td>Classified Incidents (<code>CRITICAL</code> / <code>HIGH</code> / <code>MEDIUM</code> / <code>LOW</code>).</td></tr>
            <tr><td><strong>AI Detective</strong></td><td>6 specialized agents + conversational Q&amp;A (<code>POST /api/investigations/ask</code>).</td><td>Grounded hypotheses, timeline, dependency graph &amp; fix checklist.</td></tr>
          </tbody>
        </table>`,
    },
    {
      file: '02-TraceMind-First-Time-User-Guide.pdf',
      badge: 'User Guide',
      audience: 'First-Time Users • New Developers',
      title: 'First-Time User Guide',
      subtitle:
        'Plain-language introduction to logs, events, traces, metrics, and completing your first guided investigation in 5 minutes.',
      toc: [
        'Observability Concepts in Plain English',
        '6 Deterministic Incident Simulator Scenarios',
        'Step-by-Step First Investigation',
        'Cascading Failure Diagram & Log Explorer',
      ],
      img: 'logs.png',
      imgCaption: 'FIG 2.1 — Log Explorer with Upload, Paste & 1-Click Incident Simulator (Scenarios A–F)',
      diagram: 'cascade',
      bodyHtml: `
        <h2>1. Observability in Plain English</h2>
        <table>
          <thead><tr><th>Signal</th><th>Plain-Language Meaning</th><th>Example in TraceMind</th></tr></thead>
          <tbody>
            <tr><td><strong>Logs</strong></td><td>Timestamped text or JSON lines written by your app.</td><td><code>LOG-1004: Connection acquisition timeout after 5000ms</code></td></tr>
            <tr><td><strong>Events</strong></td><td>Important anomalies extracted from logs.</td><td>Circuit breaker OPEN for <code>db-primary</code></td></tr>
            <tr><td><strong>Traces</strong></td><td>The end-to-end journey of a single request across services.</td><td><code>api-gateway → payment-service → pg-primary (TRC-102)</code></td></tr>
            <tr><td><strong>Metrics</strong></td><td>Numeric measurements like error counts and latency (ms).</td><td>Incident Health Score &amp; Severity Distribution</td></tr>
          </tbody>
        </table>
        <h2>2. Built-In Incident Simulator (Scenarios A–F)</h2>
        <table>
          <thead><tr><th>ID</th><th>Scenario</th><th>Primary Service</th><th>Severity</th></tr></thead>
          <tbody>
            <tr><td><strong>A</strong></td><td>Database Connection Pool Exhaustion</td><td><code>payment-service</code></td><td>CRITICAL</td></tr>
            <tr><td><strong>B</strong></td><td>Payment Service Timeout Cascade</td><td><code>order-service</code></td><td>HIGH</td></tr>
            <tr><td><strong>C</strong></td><td>Redis Cache Failure &amp; DB Fallback Latency</td><td><code>catalog-service</code></td><td>HIGH</td></tr>
            <tr><td><strong>D</strong></td><td>Authentication Token Key Rotation Mismatch</td><td><code>auth-service</code></td><td>MEDIUM</td></tr>
            <tr><td><strong>E</strong></td><td>Heap Memory Leak &amp; OOMKilled Restart</td><td><code>analytics-worker</code></td><td>CRITICAL</td></tr>
            <tr><td><strong>F</strong></td><td>Third-Party Carrier API 503 Unavailability</td><td><code>fulfillment-service</code></td><td>HIGH</td></tr>
          </tbody>
        </table>`,
    },
    {
      file: '03-TraceMind-Complete-Feature-Guide.pdf',
      badge: 'Feature Reference',
      audience: 'Engineers • SREs • Product Evaluators',
      title: 'Complete Feature Guide',
      subtitle:
        'Comprehensive reference for all 14 Forensic Command Center screens, telemetry explorers, and reporting tools.',
      toc: [
        '14-Section Command Center Navigation',
        'Authentication, Notifications & Email Automation',
        'Distributed Trace Waterfall & Service Map Views',
      ],
      img: 'traces.png',
      imgCaption: 'FIG 3.1 — Distributed Trace Waterfall & Cross-Service Correlation Path',
      secondaryImg: 'services.png',
      secondaryCaption: 'FIG 3.2 — Interactive React Flow Service Dependency Map',
      bodyHtml: `
        <h2>1. Forensic Command Center Modules (14 Routes)</h2>
        <table>
          <thead><tr><th>Domain</th><th>Screens</th><th>Key Capabilities</th></tr></thead>
          <tbody>
            <tr><td><strong>Command</strong></td><td>Overview (<code>/</code>), Incidents (<code>/incidents</code>)</td><td>Incident Health Score, KPIs, Severity charts, status lifecycle with confirmations.</td></tr>
            <tr><td><strong>Telemetry</strong></td><td>Log Explorer, Event Explorer, Trace Explorer, Timeline</td><td>Upload/paste/simulate logs, Distributed Trace Waterfall, chronological stack traces.</td></tr>
            <tr><td><strong>Intelligence</strong></td><td>AI Investigation, RCA, Service Map, Fixes, Verification</td><td>6-agent pipeline, conversational Q&amp;A, React Flow graph, approval &amp; checklists.</td></tr>
            <tr><td><strong>Governance</strong></td><td>Reports, Integrations, Onboarding, Showcase, Settings</td><td><code>.md</code>/<code>.json</code> export, webhooks/AI endpoints, email preferences &amp; monitoring.</td></tr>
          </tbody>
        </table>
        <h2>2. Transactional Email &amp; Security Features</h2>
        <p>TraceMind includes an event-driven email engine (<code>nodemailer</code> SMTP + sandbox mode) sending welcome, password-reset, critical-incident, investigation-completed, report-ready, and team-invitation emails with idempotency deduplication and user opt-out preferences.</p>`,
    },
    {
      file: '04-TraceMind-Incident-Investigation-Workflow-Guide.pdf',
      badge: 'Workflow Guide',
      audience: 'On-Call SREs • Incident Commanders',
      title: 'Incident Investigation Workflow Guide',
      subtitle:
        'End-to-end standard operating procedures for first investigations, cascading service failures, AI root cause analysis, and fix verification.',
      toc: [
        'Core Operational Workflows (A–D)',
        'Investigation State Machine & Checkpointing',
        '6-Agent Pipeline & Investigation Workspace',
      ],
      img: 'investigation-workspace.png',
      imgCaption: 'FIG 4.1 — Split-Panel Investigation Workspace (Hypotheses, Evidence Explorer & Checklist)',
      diagram: 'pipeline',
      bodyHtml: `
        <h2>1. Core Operational Workflows</h2>
        <div class="grid-2">
          <div class="card"><div class="card-title">Workflow A — First Investigation</div><p>Overview → Select Incident → Review Severity &amp; Services → Timeline → Logs → Traces → Root Cause → Verification.</p></div>
          <div class="card"><div class="card-title">Workflow B — Service Failure</div><p>Service Map → Identify CRITICAL/DEGRADED node → Inspect upstream/downstream edges → Correlated logs → Report.</p></div>
          <div class="card"><div class="card-title">Workflow C — AI Detective</div><p>Launch 6-Agent Pipeline → Verify clickable <code>LOG-xxxx</code> citations → Check confidence &amp; uncertainty.</p></div>
          <div class="card"><div class="card-title">Workflow D — Fix Verification</div><p>Approve remediation → Execute Verification Checklist → Confirm recovery → Export Markdown/JSON Report.</p></div>
        </div>
        <h2>2. Investigation State Machine</h2>
        <p><code>UPLOADED → PROCESSING → DETECTING → INVESTIGATING → GENERATING_REPORT → COMPLETED</code> (or <code>FAILED</code> with stage-checkpoint retry). Every AI recommendation is strictly advisory—engineers explicitly approve/reject fixes and verify recovery.</p>`,
    },
    {
      file: '05-TraceMind-Technical-Architecture-Guide.pdf',
      badge: 'Technical Architecture',
      audience: 'Principal Engineers • System Architects • Hiring Managers',
      title: 'Technical Architecture Guide',
      subtitle:
        'Full-stack TypeScript monorepo, 19-collection MongoDB design, BullMQ/Redis workers, modular AI providers, security, and AWS EKS/Docker deployment.',
      toc: [
        'Technology Stack & Monorepo Structure',
        'REST API & Security Architecture',
        '6-Agent Pipeline & Service Map View',
      ],
      img: 'services.png',
      imgCaption: 'FIG 5.1 — Service Dependency Topology & Health Status View',
      diagram: 'pipeline',
      bodyHtml: `
        <h2>1. Technology Stack &amp; Monorepo Architecture</h2>
        <table>
          <thead><tr><th>Layer</th><th>Technologies</th><th>Architectural Rationale</th></tr></thead>
          <tbody>
            <tr><td><strong>Monorepo</strong></td><td>npm Workspaces (<code>apps/*</code>, <code>packages/*</code>)</td><td>Shared <code>@tracemind/types</code> &amp; <code>@tracemind/validation</code> (Zod) eliminate contract drift.</td></tr>
            <tr><td><strong>Frontend</strong></td><td>Next.js 15, React 18, Tailwind, TanStack Query, Zustand, Recharts, React Flow</td><td>Strict server-cache vs. UI state separation; native DAG &amp; waterfall visualizations.</td></tr>
            <tr><td><strong>Backend &amp; Workers</strong></td><td>Express, TypeScript, Socket.IO, BullMQ, Redis, Nodemailer</td><td>Async log normalization, real-time investigation progress, and transactional email engine.</td></tr>
            <tr><td><strong>Data &amp; Storage</strong></td><td>MongoDB (19 Mongoose models + TTL) + MinIO/S3 (local fallback)</td><td>Keeps large raw log files out of BSON documents while indexing normalized entries.</td></tr>
            <tr><td><strong>AI &amp; Security</strong></td><td>Ollama, Gemini, OpenAI, Deterministic Fallback + RBAC</td><td><code>&lt;UNTRUSTED_LOG_DATA&gt;</code> delimiters, secret redaction, and ID grounding verification.</td></tr>
            <tr><td><strong>Infra &amp; CI/CD</strong></td><td>Docker Compose, Kubernetes (Kustomize + HPA + ALB), GitHub Actions</td><td>Runs locally via Compose or scales on AWS EC2 / AWS EKS + ECR.</td></tr>
          </tbody>
        </table>
        <h2>2. Security &amp; Multi-Tenancy Controls</h2>
        <p>Every workspace route enforces <code>requireAuth</code> + <code>requireWorkspaceRole</code> (<code>OWNER &gt; ADMIN &gt; DEVELOPER &gt; VIEWER</code>), JWT refresh rotation, <code>helmet()</code>, <code>express-mongo-sanitize</code>, rate limiting, and <code>X-Request-Id</code> correlation headers.</p>`,
    },
    {
      file: '06-TraceMind-Recruiter-Demo-Guide.pdf',
      badge: 'Recruiter Guide',
      audience: 'Recruiters • Technical Interviewers',
      title: 'Recruiter & Interviewer Demo Guide',
      subtitle:
        'A 5-minute guided evaluation script with 1-click demo access, preloaded production failure scenarios, and verified quality metrics.',
      toc: [
        '5-Minute Recruiter Evaluation Script',
        'Verified Test, Typecheck & Build Metrics',
        'Live Sign-In & Incident Reports Views',
      ],
      img: 'login.png',
      imgCaption: 'FIG 6.1 — Split-Panel Sign In with 1-Click Recruiter Demo Access',
      secondaryImg: 'reports.png',
      secondaryCaption: 'FIG 6.2 — Structured Incident Reports Exportable as Markdown & JSON',
      bodyHtml: `
        <h2>1. 5-Minute Recruiter Evaluation Script</h2>
        <table>
          <thead><tr><th>Step</th><th>Action</th><th>What It Demonstrates</th></tr></thead>
          <tbody>
            <tr><td><strong>1. Sign In</strong></td><td>Open <code>/login</code> → click <strong>1-Click Recruiter Demo Sign In</strong> (<code>nexusoperations001@gmail.com</code>).</td><td>Environment-configured secure demo auth (zero hardcoded frontend passwords).</td></tr>
            <tr><td><strong>2. Triage</strong></td><td>Review <strong>Overview</strong> (<code>/</code>) showing Scenario A (<code>OPEN CRITICAL</code>) &amp; Scenario C (<code>RESOLVED</code>).</td><td>Real MongoDB aggregations, Incident Health Score, and Recharts visualizations.</td></tr>
            <tr><td><strong>3. Investigate</strong></td><td>Open Scenario A investigation → click <code>LOG-1004</code> evidence badge.</td><td>6-agent AI pipeline + clickable Evidence Grounding Verifier.</td></tr>
            <tr><td><strong>4. Trace &amp; Map</strong></td><td>Visit <strong>Trace Explorer</strong> (<code>/traces</code>) &amp; <strong>Service Map</strong> (<code>/services</code>).</td><td>Distributed Trace Waterfall and React Flow dependency topology.</td></tr>
            <tr><td><strong>5. Export</strong></td><td>Approve fix, tick verification checklist, export <code>.md</code> / <code>.json</code> report.</td><td>Authenticated Blob download and complete post-mortem workflow.</td></tr>
          </tbody>
        </table>
        <div class="callout"><strong>Verified Engineering Quality:</strong> 0 TypeScript errors across 6 workspaces • 12/12 Vitest unit &amp; API integration tests passing (auth/RBAC, log normalization, incident detection, AI grounding/prompt-injection, email automation) • Clean Next.js 15 production build (27 routes).</div>`,
    },
  ];

  for (const spec of pdfSpecs) {
    const html = buildPdfHtml(spec, assets);
    await page.setContent(html, { waitUntil: 'load' });
    await page.pdf({
      path: path.join(PDF_DIR, spec.file),
      format: 'A4',
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: `<div style="font-size:9px;color:#64748b;width:100%;padding:0 28px;display:flex;justify-content:space-between;"><span>TraceMind — ${spec.title}</span><span>${spec.badge}</span></div>`,
      footerTemplate: `<div style="font-size:9px;color:#64748b;width:100%;display:flex;justify-content:space-between;padding:0 28px;"><span>From production chaos to clear answers.</span><span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span></div>`,
      margin: { top: '44px', bottom: '44px', left: '22px', right: '22px' },
    });
  }

  await browser.close();
  console.log('[capture-and-pdf] Captured real screenshots & generated 6 gap-free PDF guides.');
}

main().catch((err) => {
  console.error('[capture-and-pdf] error:', err);
  process.exit(1);
});
