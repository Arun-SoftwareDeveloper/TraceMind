import type { EmailTemplateId } from './email.types.js';

function escapeHtml(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const APP_BASE_URL = process.env.CORS_ORIGIN?.split(',')[0]?.trim() || 'http://localhost:3001';

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

function wrapLayout(params: {
  title: string;
  greeting: string;
  bodyHtml: string;
  actionUrl?: string;
  actionLabel?: string;
  securityNote?: string;
}): { html: string; textFooter: string } {
  const timestamp = new Date().toISOString();
  const actionBlock =
    params.actionUrl && params.actionLabel
      ? `<p style="margin:24px 0;"><a href="${escapeHtml(params.actionUrl)}" style="display:inline-block;background:#00d1ff;color:#06090f;font-weight:700;padding:10px 20px;border-radius:6px;text-decoration:none;font-size:13px;">${escapeHtml(params.actionLabel)}</a></p>`
      : '';

  const securityBlock = params.securityNote
    ? `<p style="margin-top:20px;padding:12px;border-radius:6px;background:#111827;border:1px solid #1e293b;color:#94a3b8;font-size:11px;">${escapeHtml(params.securityNote)}</p>`
    : '';

  const html = `<!doctype html>
<html>
<body style="margin:0;padding:24px;background:#06090f;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#f8fafc;">
  <table role="presentation" width="100%" style="max-width:600px;margin:0 auto;background:#0b111b;border:1px solid #1e293b;border-radius:10px;overflow:hidden;">
    <tr>
      <td style="padding:20px 24px;border-bottom:1px solid #1e293b;">
        <span style="font-size:16px;font-weight:700;color:#00d1ff;">TraceMind</span>
        <span style="font-size:12px;color:#94a3b8;margin-left:8px;">AI Incident Detective</span>
      </td>
    </tr>
    <tr>
      <td style="padding:24px;font-size:14px;line-height:1.6;color:#e2e8f0;">
        <h2 style="margin:0 0 12px;font-size:18px;color:#ffffff;">${escapeHtml(params.title)}</h2>
        <p style="margin:0 0 12px;">${escapeHtml(params.greeting)}</p>
        ${params.bodyHtml}
        ${actionBlock}
        ${securityBlock}
      </td>
    </tr>
    <tr>
      <td style="padding:16px 24px;border-top:1px solid #1e293b;font-size:11px;color:#64748b;">
        Timestamp: ${timestamp} • Support: nexusoperations001@gmail.com<br/>
        Manage notification preferences in TraceMind Settings.
      </td>
    </tr>
  </table>
</body>
</html>`;

  const textFooter = `\n\nTimestamp: ${timestamp}\nSupport: nexusoperations001@gmail.com`;
  return { html, textFooter };
}

export function renderEmailTemplate(
  templateId: EmailTemplateId,
  recipientName: string | undefined,
  data: Record<string, unknown>,
): RenderedEmail {
  const greeting = recipientName ? `Hello ${recipientName},` : 'Hello,';

  switch (templateId) {
    case 'welcome': {
      const subject = 'Welcome to TraceMind — Your Workspace is Ready';
      const { html, textFooter } = wrapLayout({
        title: 'Welcome to TraceMind',
        greeting,
        bodyHtml: `<p>Your TraceMind workspace <strong>${escapeHtml(data.workspaceName || 'Default Workspace')}</strong> has been created. Upload logs or launch the Incident Simulator to start your first AI investigation.</p>`,
        actionUrl: `${APP_BASE_URL}/onboarding`,
        actionLabel: 'Start Guided Tour',
      });
      return {
        subject,
        html,
        text: `${greeting}\n\nWelcome to TraceMind! Your workspace is ready: ${APP_BASE_URL}/onboarding${textFooter}`,
      };
    }

    case 'password-reset': {
      const subject = 'TraceMind Password Reset Request';
      const { html, textFooter } = wrapLayout({
        title: 'Reset Your Password',
        greeting,
        bodyHtml: `<p>We received a request to reset your TraceMind password. This single-use token expires in 30 minutes.</p>`,
        actionUrl: `${APP_BASE_URL}/forgot-password`,
        actionLabel: 'Reset Password',
        securityNote: 'If you did not request a password reset, you can safely ignore this email.',
      });
      return {
        subject,
        html,
        text: `${greeting}\n\nReset your password at ${APP_BASE_URL}/forgot-password. Token expires in 30 minutes.${textFooter}`,
      };
    }

    case 'password-changed': {
      const subject = 'Security Notice: Your TraceMind Password Was Changed';
      const { html, textFooter } = wrapLayout({
        title: 'Password Changed',
        greeting,
        bodyHtml: `<p>Your TraceMind account password was updated successfully.</p>`,
        actionUrl: `${APP_BASE_URL}/login`,
        actionLabel: 'Sign In',
        securityNote: 'If you did not make this change, reset your password immediately and contact support.',
      });
      return {
        subject,
        html,
        text: `${greeting}\n\nYour TraceMind password was changed.${textFooter}`,
      };
    }

    case 'critical-incident': {
      const subject = `[CRITICAL] Incident Detected: ${String(data.service || 'Application Service')}`;
      const { html, textFooter } = wrapLayout({
        title: 'Critical Incident Alert',
        greeting,
        bodyHtml: `<p><strong>Severity:</strong> ${escapeHtml(data.severity || 'CRITICAL')}<br/>
          <strong>Affected Service:</strong> ${escapeHtml(data.service || 'unknown')}<br/>
          <strong>Summary:</strong> ${escapeHtml(data.title || 'Error spike detected')}<br/>
          <strong>Recommended Immediate Action:</strong> Open the authenticated Investigation Workspace to inspect grounded log evidence.</p>`,
        actionUrl: `${APP_BASE_URL}/incidents`,
        actionLabel: 'Open Incident Command',
        securityNote: 'Raw logs, tokens, and stack traces are omitted from email for security.',
      });
      return {
        subject,
        html,
        text: `${greeting}\n\nCRITICAL incident on ${String(data.service || 'service')}: ${String(data.title || '')}. View at ${APP_BASE_URL}/incidents${textFooter}`,
      };
    }

    case 'incident-completed': {
      const subject = `Investigation Complete: ${String(data.incidentTitle || 'Incident')}`;
      const { html, textFooter } = wrapLayout({
        title: 'Incident Analysis Completed',
        greeting,
        bodyHtml: `<p><strong>Investigation:</strong> ${escapeHtml(data.incidentTitle || 'Incident')}<br/>
          <strong>Services:</strong> ${escapeHtml(data.services || 'N/A')}<br/>
          <strong>Severity:</strong> ${escapeHtml(data.severity || 'HIGH')}<br/>
          <strong>AI Hypothesis (${escapeHtml(data.confidence || 'INCONCLUSIVE')}):</strong> ${escapeHtml(data.hypothesisSummary || 'Review evidence in workspace')}<br/>
          <em>Note: AI-generated hypotheses are distinct from confirmed root causes until verified by an engineer.</em></p>`,
        actionUrl: `${APP_BASE_URL}/investigations/${escapeHtml(data.investigationId || '')}`,
        actionLabel: 'Review Evidence & Hypotheses',
      });
      return {
        subject,
        html,
        text: `${greeting}\n\nInvestigation completed for ${String(data.incidentTitle || '')}. Confidence: ${String(data.confidence || '')}. Open: ${APP_BASE_URL}/investigations/${String(data.investigationId || '')}${textFooter}`,
      };
    }

    case 'report-ready': {
      const subject = `Report Ready: ${String(data.reportTitle || 'Incident Post-Mortem')}`;
      const { html, textFooter } = wrapLayout({
        title: 'Incident Report Available',
        greeting,
        bodyHtml: `<p><strong>Report:</strong> ${escapeHtml(data.reportTitle || 'Incident Report')}<br/>
          <strong>Investigation ID:</strong> ${escapeHtml(data.investigationId || 'N/A')}<br/>
          <strong>Formats:</strong> Markdown (.md) and JSON (.json)</p>`,
        actionUrl: `${APP_BASE_URL}/reports`,
        actionLabel: 'Open Authenticated Reports',
        securityNote: 'Authentication is required to view or download incident reports.',
      });
      return {
        subject,
        html,
        text: `${greeting}\n\nYour incident report is ready. Sign in to view/export at ${APP_BASE_URL}/reports${textFooter}`,
      };
    }

    case 'investigation-failed': {
      const subject = `Investigation Failed: ${String(data.incidentTitle || 'Incident')}`;
      const { html, textFooter } = wrapLayout({
        title: 'Investigation Failed',
        greeting,
        bodyHtml: `<p>The AI investigation for <strong>${escapeHtml(data.incidentTitle || 'Incident')}</strong> encountered an error and could not complete.</p>`,
        actionUrl: `${APP_BASE_URL}/investigations`,
        actionLabel: 'Retry Investigation',
      });
      return {
        subject,
        html,
        text: `${greeting}\n\nInvestigation failed for ${String(data.incidentTitle || '')}. Retry at ${APP_BASE_URL}/investigations${textFooter}`,
      };
    }

    case 'team-invitation': {
      const subject = `You're invited to ${String(data.workspaceName || 'a TraceMind workspace')}`;
      const { html, textFooter } = wrapLayout({
        title: 'Workspace Invitation',
        greeting,
        bodyHtml: `<p>You have been added to workspace <strong>${escapeHtml(data.workspaceName || 'TraceMind')}</strong> with role <strong>${escapeHtml(data.role || 'DEVELOPER')}</strong>.</p>`,
        actionUrl: `${APP_BASE_URL}/login`,
        actionLabel: 'Open Workspace',
      });
      return {
        subject,
        html,
        text: `${greeting}\n\nYou were invited to ${String(data.workspaceName || 'TraceMind')} (${String(data.role || 'DEVELOPER')}).${textFooter}`,
      };
    }

    case 'login-alert':
    case 'verify-email':
    case 'system-alert':
    default: {
      const subject = String(data.subject || `TraceMind Notification: ${templateId}`);
      const { html, textFooter } = wrapLayout({
        title: String(data.title || 'TraceMind Notification'),
        greeting,
        bodyHtml: `<p>${escapeHtml(data.message || 'An application event occurred in your TraceMind workspace.')}</p>`,
        actionUrl: `${APP_BASE_URL}/`,
        actionLabel: 'Open TraceMind',
      });
      return {
        subject,
        html,
        text: `${greeting}\n\n${String(data.message || '')}${textFooter}`,
      };
    }
  }
}
