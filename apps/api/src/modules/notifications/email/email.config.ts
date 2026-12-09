import nodemailer from 'nodemailer';

export type EmailProvider = 'smtp' | 'sandbox';

export interface EmailProviderConfig {
  provider: EmailProvider;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  fromEmail: string;
  fromName: string;
}

export interface SendMailPayload {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface SendMailResult {
  provider: EmailProvider;
  messageId: string;
  status: 'ACCEPTED';
}

/**
 * Resolve email configuration.
 * Test environment uses sandbox.
 * Other environments require an explicit provider.
 */
export function getEmailConfig(): EmailProviderConfig {
  const provider = process.env.NODE_ENV === 'test' ? 'sandbox' : process.env.EMAIL_PROVIDER;

  if (provider !== 'smtp' && provider !== 'sandbox') {
    throw new Error('Invalid EMAIL_PROVIDER. Set it to smtp or sandbox.');
  }

  return {
    provider,
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASSWORD || '',
    fromEmail: process.env.SMTP_FROM_EMAIL || '',
    fromName: process.env.SMTP_FROM_NAME || 'TraceMind',
  };
}

/**
 * Prevent email header injection.
 */
export function sanitizeEmailHeader(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

/**
 * Validate SMTP configuration.
 */
function validateSMTPConfig(cfg: EmailProviderConfig): void {
  if (!cfg.host || !cfg.user || !cfg.pass || !cfg.fromEmail) {
    throw new Error(
      'SMTP configuration incomplete. Check SMTP_HOST, SMTP_USER, SMTP_PASSWORD and SMTP_FROM_EMAIL.',
    );
  }

  if (!Number.isInteger(cfg.port) || cfg.port <= 0) {
    throw new Error('Invalid SMTP_PORT.');
  }

  if (cfg.port === 587 && cfg.secure) {
    throw new Error('SMTP_SECURE must be false when using Gmail port 587.');
  }
}

/**
 * Verify SMTP connection independently.
 */
export async function verifyEmailConnection(): Promise<boolean> {
  const cfg = getEmailConfig();

  if (cfg.provider === 'sandbox') {
    console.log('[EMAIL] Sandbox provider active.');
    return true;
  }

  validateSMTPConfig(cfg);

  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 30000,
  });

  try {
    await transporter.verify();
    console.log('[EMAIL] SMTP connection verified successfully.');
    return true;
  } catch (error) {
    console.error('[EMAIL] SMTP verification failed:', error);
    throw error;
  } finally {
    transporter.close();
  }
}

/**
 * Deliver email using the configured provider.
 */
export async function deliverViaProvider(
  payload: SendMailPayload,
  overrideConfig?: EmailProviderConfig,
): Promise<SendMailResult> {
  const cfg = overrideConfig ?? getEmailConfig();

  const safeTo = sanitizeEmailHeader(payload.to);
  const safeSubject = sanitizeEmailHeader(payload.subject);
  const safeFrom = sanitizeEmailHeader(cfg.fromEmail);
  const safeFromName = sanitizeEmailHeader(cfg.fromName);

  if (!safeTo || !safeSubject) {
    throw new Error('Recipient and subject are required.');
  }

  if (cfg.provider === 'sandbox') {
    const result = {
      provider: 'sandbox' as const,
      messageId: `sandbox_${Date.now()}`,
      status: 'ACCEPTED' as const,
    };

    console.log('[EMAIL] Sandbox email simulated:', {
      to: safeTo,
      subject: safeSubject,
    });

    return result;
  }

  validateSMTPConfig(cfg);

  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 30000,
  });

  try {
    const info = await transporter.sendMail({
      from: `"${safeFromName}" <${safeFrom}>`,
      to: safeTo,
      subject: safeSubject,
      html: payload.html,
      text: payload.text,
    });

    console.log('[EMAIL] SMTP accepted email:', {
      messageId: info.messageId,
      recipient: safeTo,
      response: info.response,
    });

    return {
      provider: 'smtp',
      messageId: info.messageId || `smtp_${Date.now()}`,
      status: 'ACCEPTED',
    };
  } catch (error) {
    console.error('[EMAIL] SMTP delivery failed:', {
      recipient: safeTo,
      subject: safeSubject,
      error,
    });

    throw error;
  } finally {
    transporter.close();
  }
}
