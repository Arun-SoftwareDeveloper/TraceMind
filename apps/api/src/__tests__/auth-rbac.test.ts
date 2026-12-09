import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { clearTestDb, setupTestDb, teardownTestDb } from './test-db.js';

const app = createApp();

describe('Auth & Workspace RBAC Integration Tests', () => {
  beforeAll(async () => {
    await setupTestDb();
  });

  afterAll(async () => {
    await teardownTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
  });

  it('registers a user, creates default workspace, and enforces tenant isolation', async () => {
    const resA = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
      workspaceName: 'Alpha Prod',
    });

    expect(resA.status).toBe(201);
    expect(resA.body.accessToken).toBeDefined();
    expect(resA.body.workspace.role).toBe('OWNER');

    const resB = await request(app).post('/api/auth/register').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'Password123!',
      workspaceName: 'Beta Prod',
    });
    expect(resB.status).toBe(201);

    // Bob cannot read Alice's workspace
    const forbiddenRes = await request(app)
      .get(`/api/workspaces/${resA.body.workspace.id}`)
      .set('Authorization', `Bearer ${resB.body.accessToken}`);

    expect(forbiddenRes.status).toBe(403);

    // Alice invites Bob as VIEWER
    const inviteRes = await request(app)
      .post(`/api/workspaces/${resA.body.workspace.id}/invitations`)
      .set('Authorization', `Bearer ${resA.body.accessToken}`)
      .send({ email: 'bob@example.com', role: 'VIEWER' });

    expect(inviteRes.status).toBe(201);

    // Bob can now read Alice's workspace, but cannot invite others (requires ADMIN)
    const allowedRead = await request(app)
      .get(`/api/workspaces/${resA.body.workspace.id}`)
      .set('Authorization', `Bearer ${resB.body.accessToken}`);
    expect(allowedRead.status).toBe(200);

    const blockedInvite = await request(app)
      .post(`/api/workspaces/${resA.body.workspace.id}/invitations`)
      .set('Authorization', `Bearer ${resB.body.accessToken}`)
      .send({ email: 'charlie@example.com', role: 'VIEWER' });
    expect(blockedInvite.status).toBe(403);
  });
});
