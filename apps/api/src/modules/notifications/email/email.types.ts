export type EmailEventType =
  // A. Authentication events
  | 'USER_REGISTERED'
  | 'EMAIL_VERIFICATION_REQUESTED'
  | 'EMAIL_VERIFICATION_COMPLETED'
  | 'LOGIN_FROM_NEW_DEVICE'
  | 'SUSPICIOUS_LOGIN_DETECTED'
  | 'PASSWORD_RESET_REQUESTED'
  | 'PASSWORD_CHANGED'
  | 'EMAIL_ADDRESS_CHANGED'
  | 'ACCOUNT_DEACTIVATED'
  | 'ACCOUNT_DELETED'
  // B. Incident investigation events
  | 'LOG_UPLOAD_STARTED'
  | 'LOG_UPLOAD_COMPLETED'
  | 'LOG_UPLOAD_FAILED'
  | 'TRACE_INGESTION_COMPLETED'
  | 'INCIDENT_ANALYSIS_STARTED'
  | 'INCIDENT_ANALYSIS_COMPLETED'
  | 'CRITICAL_INCIDENT_DETECTED'
  | 'ROOT_CAUSE_IDENTIFIED'
  | 'REPORT_GENERATED'
  | 'REPORT_EXPORT_COMPLETED'
  | 'INVESTIGATION_FAILED'
  | 'INVESTIGATION_PARTIALLY_COMPLETED'
  // C. AI engineering events
  | 'AI_AGENT_EXECUTION_STARTED'
  | 'AI_AGENT_EXECUTION_COMPLETED'
  | 'AI_AGENT_EXECUTION_FAILED'
  | 'LLM_PROVIDER_UNAVAILABLE'
  | 'RAG_INDEXING_COMPLETED'
  | 'RAG_INDEXING_FAILED'
  | 'MCP_CONNECTION_ESTABLISHED'
  | 'MCP_CONNECTION_FAILED'
  | 'MCP_TOOL_EXECUTION_FAILED'
  | 'AI_USAGE_LIMIT_REACHED'
  // D. Team collaboration events
  | 'TEAM_INVITATION_SENT'
  | 'TEAM_INVITATION_ACCEPTED'
  | 'INVESTIGATION_ASSIGNED'
  | 'INVESTIGATION_SHARED'
  | 'INVESTIGATION_STATUS_CHANGED'
  | 'TEAM_MEMBER_ADDED'
  | 'TEAM_MEMBER_REMOVED'
  | 'ACCESS_PERMISSION_CHANGED'
  // E. System administration events
  | 'SERVICE_DEGRADATION_DETECTED'
  | 'BACKGROUND_JOB_FAILED'
  | 'DATABASE_CONNECTION_FAILED'
  | 'STORAGE_SERVICE_UNAVAILABLE'
  | 'SECURITY_EVENT_DETECTED'
  | 'SCHEDULED_MAINTENANCE_ANNOUNCED'
  | 'SYSTEM_RECOVERED';

export type EmailTemplateId =
  | 'welcome'
  | 'verify-email'
  | 'login-alert'
  | 'password-reset'
  | 'password-changed'
  | 'incident-completed'
  | 'critical-incident'
  | 'report-ready'
  | 'investigation-failed'
  | 'team-invitation'
  | 'system-alert';

export interface EmailTriggerInput {
  eventType: EmailEventType;
  recipientEmail: string;
  recipientName?: string;
  userId?: string;
  workspaceId?: string;
  idempotencyKey: string;
  data: Record<string, unknown>;
}
