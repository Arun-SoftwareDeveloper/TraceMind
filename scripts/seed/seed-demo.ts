import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { generateSimulatedLogs } from '../../packages/shared/src/simulator.js';
import { runInvestigationPipeline } from '../../apps/api/src/ai/investigation-pipeline.js';
import { connectDatabase, disconnectDatabase } from '../../apps/api/src/config/db.js';
import { Incident } from '../../apps/api/src/models/Incident.js';
import { Investigation } from '../../apps/api/src/models/Investigation.js';
import { LogFile } from '../../apps/api/src/models/LogFile.js';
import { Organization } from '../../apps/api/src/models/Organization.js';
import { User } from '../../apps/api/src/models/User.js';
import { Workspace } from '../../apps/api/src/models/Workspace.js';
import { WorkspaceMember } from '../../apps/api/src/models/WorkspaceMember.js';
import { processLogFileIngestion } from '../../apps/api/src/services/log-ingestion.service.js';
import { storeRawLogObject } from '../../apps/api/src/services/storage.service.js';

dotenv.config({ path: '.env' });
dotenv.config({ path: '../../.env' });

async function seedRecruiterDemoWorkspace() {
  const email = (process.env.DEMO_RECRUITER_EMAIL || 'nexusoperations001@gmail.com').toLowerCase();
  const password = process.env.DEMO_RECRUITER_PASSWORD;
  if (!password) {
    throw new Error('DEMO_RECRUITER_PASSWORD must be set in .env before seeding');
  }

  let user = await User.findOne({ email });
  let workspaceId: string;

  if (!user) {
    const passwordHash = await bcrypt.hash(password, 12);
    user = await User.create({
      name: 'Nexus Operations (Demo)',
      email,
      passwordHash,
    });

    const org = await Organization.create({
      name: 'Nexus Operations Demo Org',
      slug: 'nexus-operations-demo-org',
      ownerId: user._id,
      planTier: 'TEAM',
    });

    const ws = await Workspace.create({
      organizationId: org._id,
      name: 'Production SRE Demo',
      slug: 'nexus-prod-sre-demo',
    });

    await WorkspaceMember.create({
      workspaceId: ws._id,
      userId: user._id,
      role: 'OWNER',
    });

    workspaceId = ws.id;
    console.log(`[seed] Created recruiter demo account: ${email}`);
  } else {
    const membership = await WorkspaceMember.findOne({ userId: user._id }).lean();
    workspaceId = membership!.workspaceId.toString();
    console.log(`[seed] Recruiter demo account already exists: ${email}`);
  }

  // Preload Scenario A (Unresolved CRITICAL) & Scenario C (Resolved HIGH) if empty
  const existingIncidents = await Incident.countDocuments({ workspaceId });
  if (existingIncidents === 0) {
    for (const scenarioId of ['A', 'C'] as const) {
      const content = generateSimulatedLogs(scenarioId);
      const storageKey = `raw/${workspaceId}/${crypto.randomUUID()}-demo-${scenarioId}.ndjson`;
      await storeRawLogObject(storageKey, content);

      const logFile = await LogFile.create({
        workspaceId,
        uploadedBy: user._id,
        filename: `demo-scenario-${scenarioId.toLowerCase()}.ndjson`,
        format: 'json',
        sizeBytes: Buffer.byteLength(content),
        storageKey,
        status: 'UPLOADED',
        isSimulated: true,
        scenarioId,
      });

      await processLogFileIngestion({
        logFileId: logFile.id,
        workspaceId,
        format: 'json',
        storageKey,
        isSimulated: true,
      });
    }

    const incidents = await Incident.find({ workspaceId }).sort({ createdAt: 1 });
    if (incidents[0]) {
      const inv = await Investigation.create({
        workspaceId,
        incidentId: incidents[0]._id,
        logFileId: incidents[0].logFileId,
        status: 'UPLOADED',
        currentStage: 'INIT',
      });
      await runInvestigationPipeline(inv.id);
    }
    if (incidents[1]) {
      incidents[1].status = 'RESOLVED';
      incidents[1].resolvedAt = new Date();
      await incidents[1].save();
    }

    console.log('[seed] Preloaded Scenario A (OPEN + AI Investigation) & Scenario C (RESOLVED)');
  }
}

async function seed() {
  await connectDatabase();
  await seedRecruiterDemoWorkspace();
  await disconnectDatabase();
}

seed().catch((err) => {
  console.error('[seed] error:', err);
  process.exit(1);
});
