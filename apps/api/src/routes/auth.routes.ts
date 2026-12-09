import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import {
  ConflictError,
  UnauthorizedError,
  slugify,
} from '@tracemind/shared';
import {
  forgotPasswordSchema,
  loginSchema,
  refreshTokenSchema,
  registerSchema,
  resetPasswordSchema,
} from '@tracemind/validation';
import { User } from '../models/User.js';
import { Organization } from '../models/Organization.js';
import { Workspace } from '../models/Workspace.js';
import { WorkspaceMember } from '../models/WorkspaceMember.js';
import { PasswordResetToken } from '../models/PasswordResetToken.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { AuditLog } from '../models/AuditLog.js';
import { triggerEmailNotification } from '../modules/notifications/email/email.service.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { type AuthenticatedRequest, requireAuth } from '../middleware/auth.middleware.js';
import {
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../services/token.service.js';

export const authRouter = Router();

async function issueTokenPair(userId: string, email: string) {
  const accessToken = signAccessToken({ sub: userId, email });
  const refreshToken = signRefreshToken({ sub: userId, email });

  await RefreshToken.create({
    userId,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

  return { accessToken, refreshToken };
}

authRouter.post('/register', validateBody(registerSchema), async (req, res, next) => {
  try {
    const { name, email, password, workspaceName } = req.body;
    const existing = await User.findOne({ email }).lean();
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, passwordHash });

    const suffix = crypto.randomBytes(3).toString('hex');
    const orgName = `${name}'s Organization`;
    const org = await Organization.create({
      name: orgName,
      slug: `${slugify(orgName)}-${suffix}`,
      ownerId: user._id,
      planTier: 'FREE',
    });

    const wsName = workspaceName || 'Default Workspace';
    const workspace = await Workspace.create({
      organizationId: org._id,
      name: wsName,
      slug: `${slugify(wsName)}-${suffix}`,
    });

    await WorkspaceMember.create({
      workspaceId: workspace._id,
      userId: user._id,
      role: 'OWNER',
    });

    await AuditLog.create({
      workspaceId: workspace._id,
      actorUserId: user._id,
      action: 'USER_REGISTERED',
      resourceType: 'User',
      resourceId: user.id,
      ip: req.ip,
    });

    const tokens = await issueTokenPair(user.id, user.email);

    void triggerEmailNotification({
      eventType: 'USER_REGISTERED',
      recipientEmail: user.email,
      recipientName: user.name,
      userId: user.id,
      workspaceId: workspace.id,
      idempotencyKey: `user_registered:${user.id}`,
      data: { workspaceName: workspace.name },
    });

    res.status(201).json({
      user: { id: user.id, name: user.name, email: user.email },
      workspace: {
        id: workspace.id,
        organizationId: org.id,
        name: workspace.name,
        slug: workspace.slug,
        role: 'OWNER',
      },
      ...tokens,
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/login', validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const tokens = await issueTokenPair(user.id, user.email);
    const memberships = await WorkspaceMember.find({ userId: user._id })
      .populate('workspaceId')
      .lean();

    res.json({
      user: { id: user.id, name: user.name, email: user.email },
      workspaces: memberships
        .filter((m) => m.workspaceId)
        .map((m) => {
          const ws = m.workspaceId as unknown as {
            _id: { toString(): string };
            organizationId: { toString(): string };
            name: string;
            slug: string;
          };
          return {
            id: ws._id.toString(),
            organizationId: ws.organizationId.toString(),
            name: ws.name,
            slug: ws.slug,
            role: m.role,
          };
        }),
      ...tokens,
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/demo-login', async (_req, res, next) => {
  try {
    if (process.env.NODE_ENV === 'production' && process.env.ENABLE_DEMO_LOGIN !== 'true') {
      throw new UnauthorizedError('Demo login is disabled in production');
    }
    const demoEmail = (process.env.DEMO_RECRUITER_EMAIL || 'nexusoperations001@gmail.com').toLowerCase();
    const user = await User.findOne({ email: demoEmail });
    if (!user) {
      throw new UnauthorizedError('Demo account not seeded yet');
    }

    const tokens = await issueTokenPair(user.id, user.email);
    const memberships = await WorkspaceMember.find({ userId: user._id })
      .populate('workspaceId')
      .lean();

    res.json({
      user: { id: user.id, name: user.name, email: user.email },
      workspaces: memberships
        .filter((m) => m.workspaceId)
        .map((m) => {
          const ws = m.workspaceId as unknown as {
            _id: { toString(): string };
            organizationId: { toString(): string };
            name: string;
            slug: string;
          };
          return {
            id: ws._id.toString(),
            organizationId: ws.organizationId.toString(),
            name: ws.name,
            slug: ws.slug,
            role: m.role,
          };
        }),
      ...tokens,
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/refresh', validateBody(refreshTokenSchema), async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    let payload: { sub: string; email: string };
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      throw new UnauthorizedError('Invalid or expired refresh token');
    }

    const tokenHash = hashToken(refreshToken);
    const stored = await RefreshToken.findOne({ tokenHash, revokedAt: { $exists: false } });
    if (!stored || stored.expiresAt < new Date()) {
      throw new UnauthorizedError('Refresh token revoked or expired');
    }

    // Rotate refresh token
    stored.revokedAt = new Date();
    await stored.save();

    const tokens = await issueTokenPair(payload.sub, payload.email);
    res.json(tokens);
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout', validateBody(refreshTokenSchema), async (req, res, next) => {
  try {
    const tokenHash = hashToken(req.body.refreshToken);
    await RefreshToken.updateOne({ tokenHash }, { $set: { revokedAt: new Date() } });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/forgot-password', validateBody(forgotPasswordSchema), async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    let devResetToken: string | undefined;

    if (user) {
      const rawToken = crypto.randomBytes(24).toString('hex');
      const resetDoc = await PasswordResetToken.create({
        userId: user._id,
        tokenHash: hashToken(rawToken),
        expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      });
      void triggerEmailNotification({
        eventType: 'PASSWORD_RESET_REQUESTED',
        recipientEmail: user.email,
        recipientName: user.name,
        userId: user.id,
        idempotencyKey: `pwd_reset:${resetDoc.id}`,
        data: {},
      });
      if (process.env.NODE_ENV !== 'production') {
        devResetToken = rawToken;
      }
    }

    res.json({
      message: 'If an account with that email exists, a password reset token has been generated.',
      ...(devResetToken ? { devResetToken } : {}),
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/reset-password', validateBody(resetPasswordSchema), async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;
    const tokenHash = hashToken(token);
    const resetDoc = await PasswordResetToken.findOne({
      tokenHash,
      usedAt: { $exists: false },
    });

    if (!resetDoc || resetDoc.expiresAt < new Date()) {
      throw new UnauthorizedError('Invalid or expired password reset token');
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    const updatedUser = await User.findByIdAndUpdate(
      resetDoc.userId,
      { $set: { passwordHash } },
      { new: true },
    );
    resetDoc.usedAt = new Date();
    await resetDoc.save();

    if (updatedUser) {
      void triggerEmailNotification({
        eventType: 'PASSWORD_CHANGED',
        recipientEmail: updatedUser.email,
        recipientName: updatedUser.name,
        userId: updatedUser.id,
        idempotencyKey: `pwd_changed:${resetDoc.id}`,
        data: {},
      });
    }

    res.json({ success: true, message: 'Password updated successfully. You can now sign in.' });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const user = await User.findById(req.user!.id).select('-passwordHash').lean();
    if (!user) {
      throw new UnauthorizedError();
    }

    const memberships = await WorkspaceMember.find({ userId: user._id })
      .populate('workspaceId')
      .lean();

    res.json({
      user: { id: user._id.toString(), name: user.name, email: user.email },
      workspaces: memberships
        .filter((m) => m.workspaceId)
        .map((m) => {
          const ws = m.workspaceId as unknown as {
            _id: { toString(): string };
            organizationId: { toString(): string };
            name: string;
            slug: string;
          };
          return {
            id: ws._id.toString(),
            organizationId: ws.organizationId.toString(),
            name: ws.name,
            slug: ws.slug,
            role: m.role,
          };
        }),
    });
  } catch (err) {
    next(err);
  }
});
