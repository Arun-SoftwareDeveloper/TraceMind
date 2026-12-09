import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { EmailLog } from '../models/EmailLog.js';
import { NotificationPreference } from '../models/NotificationPreference.js';
import { sanitizeEmailHeader } from '../modules/notifications/email/email.config.js';
import {
  retryFailedEmail,
  triggerEmailNotification,
} from '../modules/notifications/email/email.service.js';
import { clearTestDb, setupTestDb, teardownTestDb } from './test-db.js';

const app = createApp();

describe('Email Automation, Preferences, Security & Monitoring Tests', () => {
  beforeAll(async () => {
    await setupTestDb();
  });

  afterAll(async () => {
    await teardownTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
  });

  it('sends welcome email on registration and prevents duplicate idempotency keys', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Email Tester',
      email: 'emailtester@example.com',
      password: 'Password123!',
    });
    expect(reg.status).toBe(201);

    // Wait briefly for fire-and-forget trigger
    await new Promise((r) => setTimeout(r, 150));
    const logs = await EmailLog.find({ recipientEmail: 'emailtester@example.com' }).lean();
    expect(logs.length).toBeGreaterThanOrEqual(1);
    expect(logs[0]?.eventType).toBe('USER_REGISTERED');
    expect(logs[0]?.status).toBe('ACCEPTED');

    // Duplicate idempotency key must not create a second email
    const dup = await triggerEmailNotification({
      eventType: 'USER_REGISTERED',
      recipientEmail: 'emailtester@example.com',
      idempotencyKey: logs[0]!.idempotencyKey,
      data: { workspaceName: 'Dup' },
    });
    expect(dup.skippedReason).toContain('idempotency');
  });

  it('respects unsubscribed optional preferences while keeping security emails active', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Pref User',
      email: 'pref@example.com',
      password: 'Password123!',
    });
    const userId = reg.body.user.id as string;

    await NotificationPreference.create({
      userId,
      unsubscribedOptional: true,
    });

    const optionalRes = await triggerEmailNotification({
      eventType: 'REPORT_GENERATED',
      recipientEmail: 'pref@example.com',
      userId,
      idempotencyKey: 'report_opt_1',
      data: { reportTitle: 'Test Report' },
    });
    expect(optionalRes.status).toBe('SKIPPED');

    const securityRes = await triggerEmailNotification({
      eventType: 'PASSWORD_RESET_REQUESTED',
      recipientEmail: 'pref@example.com',
      userId,
      idempotencyKey: 'pwd_reset_1',
      data: {},
    });
    expect(securityRes.status).toBe('ACCEPTED');
  });

  it('sanitizes header injection, tracks SMTP auth failure, and retries cleanly', async () => {
    expect(sanitizeEmailHeader("user@example.com\r\nBcc: evil@attacker.com")).not.toContain('\n');

    const failed = await triggerEmailNotification(
      {
        eventType: 'CRITICAL_INCIDENT_DETECTED',
        recipientEmail: 'sre@example.com',
        idempotencyKey: 'smtp_fail_1',
        data: { service: 'payment-service', title: 'Pool Exhausted' },
      },
      {
        provider: 'smtp',
        host: 'smtp.gmail.com',
        port: 587,
        secure: false,
        user: 'nexusoperations001@gmail.com',
        pass: '', // missing password triggers failure
        fromEmail: 'nexusoperations001@gmail.com',
        fromName: 'TraceMind',
      },
    );
    expect(failed.status).toBe('FAILED');

    const retried = await retryFailedEmail(failed.emailLogId!, {
      provider: 'sandbox',
      host: 'localhost',
      port: 587,
      secure: false,
      user: 'nexusoperations001@gmail.com',
      pass: '',
      fromEmail: 'nexusoperations001@gmail.com',
      fromName: 'TraceMind',
    });
    expect(retried.status).toBe('ACCEPTED');
    expect(retried.retryCount).toBe(1);
  });
});
