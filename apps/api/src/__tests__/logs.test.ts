import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { clearTestDb, setupTestDb, teardownTestDb } from './test-db.js';

const app = createApp();

describe('Log Ingestion & Simulator Integration Tests', () => {
  beforeAll(async () => {
    await setupTestDb();
  });

  afterAll(async () => {
    await teardownTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
  });

  it('runs 1-click simulation, normalizes logs, redacts secrets, and supports filtering', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Priya',
      email: 'priya@example.com',
      password: 'Password123!',
    });
    const token = reg.body.accessToken as string;
    const workspaceId = reg.body.workspace.id as string;

    // Trigger Scenario A simulation
    const simRes = await request(app)
      .post('/api/logs/simulate')
      .set('Authorization', `Bearer ${token}`)
      .set('X-Workspace-Id', workspaceId)
      .send({ scenarioId: 'A' });

    expect(simRes.status).toBe(201);
    expect(simRes.body.data.isSimulated).toBe(true);
    expect(simRes.body.data.status).toBe('PROCESSED');

    // Query ERROR logs
    const listRes = await request(app)
      .get('/api/logs?level=ERROR')
      .set('Authorization', `Bearer ${token}`)
      .set('X-Workspace-Id', workspaceId);

    expect(listRes.status).toBe(200);
    expect(listRes.body.data.length).toBeGreaterThanOrEqual(2);
    expect(listRes.body.data[0].isSimulated).toBe(true);

    // Ingest raw log with secret
    const ingestRes = await request(app)
      .post('/api/logs/ingest')
      .set('Authorization', `Bearer ${token}`)
      .set('X-Workspace-Id', workspaceId)
      .send({
        filename: 'manual.txt',
        format: 'txt',
        content: '2026-12-04T12:00:00Z [ERROR] [auth-service] Failed Bearer supersecrettoken123',
      });
    expect(ingestRes.status).toBe(201);

    const searchRes = await request(app)
      .get('/api/logs?service=auth-service')
      .set('Authorization', `Bearer ${token}`)
      .set('X-Workspace-Id', workspaceId);
    expect(searchRes.body.data[0].message).toContain('[REDACTED_SECRET]');
    expect(searchRes.body.data[0].message).not.toContain('supersecrettoken123');
  });
});
