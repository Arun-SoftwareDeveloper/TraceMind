import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { clearTestDb, setupTestDb, teardownTestDb } from './test-db.js';

const app = createApp();

describe('Incident Detection & Dashboard Integration Tests', () => {
  beforeAll(async () => {
    await setupTestDb();
  });

  afterAll(async () => {
    await teardownTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
  });

  it('automatically detects incidents from simulated logs and populates dashboard metrics', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Marcus',
      email: 'marcus@example.com',
      password: 'Password123!',
    });
    const token = reg.body.accessToken as string;
    const workspaceId = reg.body.workspace.id as string;

    // Run Scenario A (DB Pool Exhaustion)
    await request(app)
      .post('/api/logs/simulate')
      .set('Authorization', `Bearer ${token}`)
      .set('X-Workspace-Id', workspaceId)
      .send({ scenarioId: 'A' });

    const incidentsRes = await request(app)
      .get('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .set('X-Workspace-Id', workspaceId);

    expect(incidentsRes.status).toBe(200);
    expect(incidentsRes.body.data).toHaveLength(1);
    expect(incidentsRes.body.data[0].severity).toBe('CRITICAL');
    expect(incidentsRes.body.data[0].matchedRules).toContain('DB_POOL_EXHAUSTION');

    const metricsRes = await request(app)
      .get('/api/dashboard/metrics')
      .set('Authorization', `Bearer ${token}`)
      .set('X-Workspace-Id', workspaceId);

    expect(metricsRes.status).toBe(200);
    expect(metricsRes.body.data.totalIncidents).toBe(1);
    expect(metricsRes.body.data.activeIncidents).toBe(1);
    expect(metricsRes.body.data.serviceHealth.length).toBeGreaterThanOrEqual(1);
  });
});
