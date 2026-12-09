import { EmailLog } from '../../../models/EmailLog.js';
import { NotificationPreference } from '../../../models/NotificationPreference.js';
import { deliverViaProvider, getEmailConfig, type EmailProviderConfig } from './email.config.js';
import { renderEmailTemplate } from './email.templates.js';
import type { EmailEventType, EmailTemplateId, EmailTriggerInput } from './email.types.js';

const EVENT_TEMPLATE_MAP: Partial<Record<EmailEventType, EmailTemplateId>> = {
  USER_REGISTERED: 'welcome',
  EMAIL_VERIFICATION_REQUESTED: 'verify-email',
  EMAIL_VERIFICATION_COMPLETED: 'verify-email',
  LOGIN_FROM_NEW_DEVICE: 'login-alert',
  SUSPICIOUS_LOGIN_DETECTED: 'login-alert',
  PASSWORD_RESET_REQUESTED: 'password-reset',
  PASSWORD_CHANGED: 'password-changed',
  EMAIL_ADDRESS_CHANGED: 'system-alert',
  ACCOUNT_DEACTIVATED: 'system-alert',
  ACCOUNT_DELETED: 'system-alert',
  LOG_UPLOAD_STARTED: 'system-alert',
  LOG_UPLOAD_COMPLETED: 'system-alert',
  LOG_UPLOAD_FAILED: 'investigation-failed',
  TRACE_INGESTION_COMPLETED: 'system-alert',
  INCIDENT_ANALYSIS_STARTED: 'system-alert',
  INCIDENT_ANALYSIS_COMPLETED: 'incident-completed',
  CRITICAL_INCIDENT_DETECTED: 'critical-incident',
  ROOT_CAUSE_IDENTIFIED: 'incident-completed',
  REPORT_GENERATED: 'report-ready',
  REPORT_EXPORT_COMPLETED: 'report-ready',
  INVESTIGATION_FAILED: 'investigation-failed',
  INVESTIGATION_PARTIALLY_COMPLETED: 'incident-completed',
  AI_AGENT_EXECUTION_FAILED: 'investigation-failed',
  LLM_PROVIDER_UNAVAILABLE: 'system-alert',
  RAG_INDEXING_FAILED: 'system-alert',
  MCP_CONNECTION_FAILED: 'system-alert',
  MCP_TOOL_EXECUTION_FAILED: 'system-alert',
  AI_USAGE_LIMIT_REACHED: 'system-alert',
  TEAM_INVITATION_SENT: 'team-invitation',
  TEAM_INVITATION_ACCEPTED: 'team-invitation',
  INVESTIGATION_ASSIGNED: 'team-invitation',
  INVESTIGATION_SHARED: 'team-invitation',
  TEAM_MEMBER_ADDED: 'team-invitation',
  SERVICE_DEGRADATION_DETECTED: 'critical-incident',
  BACKGROUND_JOB_FAILED: 'system-alert',
  DATABASE_CONNECTION_FAILED: 'critical-incident',
  STORAGE_SERVICE_UNAVAILABLE: 'system-alert',
  SECURITY_EVENT_DETECTED: 'login-alert',
  SCHEDULED_MAINTENANCE_ANNOUNCED: 'system-alert',
  SYSTEM_RECOVERED: 'system-alert',
};

const SECURITY_MANDATORY_EVENTS = new Set<EmailEventType>([
  'PASSWORD_RESET_REQUESTED',
  'PASSWORD_CHANGED',
  'SUSPICIOUS_LOGIN_DETECTED',
  'LOGIN_FROM_NEW_DEVICE',
  'EMAIL_VERIFICATION_REQUESTED',
  'EMAIL_ADDRESS_CHANGED',
  'SECURITY_EVENT_DETECTED',
]);

async function isEventAllowedForUser(
  eventType: EmailEventType,
  userId?: string,
): Promise<boolean> {
  if (SECURITY_MANDATORY_EVENTS.has(eventType)) return true;
  if (!userId) return true;

  const pref = await NotificationPreference.findOne({ userId }).lean();
  if (!pref) return true;
  if (pref.unsubscribedOptional) return false;

  if (eventType === 'INCIDENT_ANALYSIS_COMPLETED' || eventType === 'ROOT_CAUSE_IDENTIFIED') {
    return pref.incidentCompleted;
  }
  if (eventType === 'CRITICAL_INCIDENT_DETECTED') return pref.criticalIncidents;
  if (eventType === 'REPORT_GENERATED' || eventType === 'REPORT_EXPORT_COMPLETED') {
    return pref.reportReady;
  }
  if (eventType.startsWith('AI_') || eventType.startsWith('LLM_') || eventType.startsWith('MCP_')) {
    return pref.aiExecution;
  }
  if (eventType.startsWith('TEAM_') || eventType.startsWith('INVESTIGATION_')) {
    return pref.teamNotifications;
  }
  return pref.systemAnnouncements;
}

export async function triggerEmailNotification(
  input: EmailTriggerInput,
  overrideConfig?: EmailProviderConfig,
): Promise<{ status: string; skippedReason?: string; emailLogId?: string }> {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(input.recipientEmail)) {
    return { status: 'REJECTED', skippedReason: 'Invalid recipient email' };
  }

  const allowed = await isEventAllowedForUser(input.eventType, input.userId);
  if (!allowed) {
    return { status: 'SKIPPED', skippedReason: 'Disabled by user notification preferences' };
  }

  // Idempotency check
  const existing = await EmailLog.findOne({ idempotencyKey: input.idempotencyKey }).lean();
  if (existing) {
    return {
      status: existing.status,
      skippedReason: 'Duplicate event prevented by idempotency key',
      emailLogId: existing._id.toString(),
    };
  }

  const templateId = EVENT_TEMPLATE_MAP[input.eventType] ?? 'system-alert';
  const rendered = renderEmailTemplate(templateId, input.recipientName, input.data);
  const cfg = overrideConfig ?? getEmailConfig();

  const logDoc = await EmailLog.create({
    workspaceId: input.workspaceId,
    recipientEmail: input.recipientEmail.toLowerCase(),
    eventType: input.eventType,
    templateId,
    subject: rendered.subject,
    idempotencyKey: input.idempotencyKey,
    status: 'PROCESSING',
    provider: cfg.provider,
    payloadSnapshot: input.data,
  });

  try {
    const result = await deliverViaProvider(
      {
        to: input.recipientEmail,
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
      },
      overrideConfig,
    );

    logDoc.status = result.status;
    logDoc.providerMessageId = result.messageId;
    await logDoc.save();

    return { status: result.status, emailLogId: logDoc.id };
  } catch (err) {
    logDoc.status = 'FAILED';
    logDoc.errorMessage = err instanceof Error ? err.message : 'Email delivery failed';
    await logDoc.save();
    return { status: 'FAILED', emailLogId: logDoc.id };
  }
}

export async function retryFailedEmail(
  emailLogId: string,
  overrideConfig?: EmailProviderConfig,
): Promise<{ status: string; retryCount: number }> {
  const logDoc = await EmailLog.findById(emailLogId);
  if (!logDoc) throw new Error('Email log not found');

  const rendered = renderEmailTemplate(
    logDoc.templateId as EmailTemplateId,
    undefined,
    logDoc.payloadSnapshot || {},
  );

  logDoc.retryCount += 1;
  logDoc.status = 'PROCESSING';
  await logDoc.save();

  try {
    const result = await deliverViaProvider(
      {
        to: logDoc.recipientEmail,
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
      },
      overrideConfig,
    );
    logDoc.status = result.status;
    logDoc.providerMessageId = result.messageId;
    logDoc.errorMessage = undefined;
    await logDoc.save();
    return { status: result.status, retryCount: logDoc.retryCount };
  } catch (err) {
    logDoc.status = 'FAILED';
    logDoc.errorMessage = err instanceof Error ? err.message : 'Retry failed';
    await logDoc.save();
    return { status: 'FAILED', retryCount: logDoc.retryCount };
  }
}

export async function getEmailMonitoringStats(workspaceId?: string) {
  const filter = workspaceId ? { workspaceId } : {};
  const [queued, accepted, delivered, failed, bounced, recent] = await Promise.all([
    EmailLog.countDocuments({ ...filter, status: { $in: ['QUEUED', 'PROCESSING'] } }),
    EmailLog.countDocuments({ ...filter, status: 'ACCEPTED' }),
    EmailLog.countDocuments({ ...filter, status: 'DELIVERED' }),
    EmailLog.countDocuments({ ...filter, status: 'FAILED' }),
    EmailLog.countDocuments({ ...filter, status: 'BOUNCED' }),
    EmailLog.find(filter)
      .select('eventType templateId status retryCount errorMessage provider createdAt')
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
  ]);

  return {
    counts: { queued, accepted, delivered, failed, bounced },
    recent: recent.map((r) => ({
      id: r._id.toString(),
      eventType: r.eventType,
      templateId: r.templateId,
      status: r.status,
      retryCount: r.retryCount,
      errorMessage: r.errorMessage,
      provider: r.provider,
      createdAt: r.createdAt.toISOString(),
    })),
  };
}
