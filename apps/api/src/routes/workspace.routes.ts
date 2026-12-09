import crypto from 'node:crypto';
import { Router } from 'express';
import { ConflictError, NotFoundError, slugify } from '@tracemind/shared';
import {
  createWorkspaceSchema,
  inviteMemberSchema,
  updateMemberRoleSchema,
} from '@tracemind/validation';
import {
  type AuthenticatedRequest,
  requireAuth,
  requireWorkspaceRole,
} from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { Organization } from '../models/Organization.js';
import { Workspace } from '../models/Workspace.js';
import { WorkspaceMember } from '../models/WorkspaceMember.js';
import { User } from '../models/User.js';
import { triggerEmailNotification } from '../modules/notifications/email/email.service.js';

export const workspaceRouter = Router();

workspaceRouter.use(requireAuth);

workspaceRouter.get('/', async (req: AuthenticatedRequest, res, next) => {
  try {
    const memberships = await WorkspaceMember.find({ userId: req.user!.id })
      .populate('workspaceId')
      .lean();

    const data = memberships
      .filter((m) => m.workspaceId)
      .map((m) => {
        const ws = m.workspaceId as unknown as {
          _id: { toString(): string };
          organizationId: { toString(): string };
          name: string;
          slug: string;
          createdAt: Date;
        };
        return {
          id: ws._id.toString(),
          organizationId: ws.organizationId.toString(),
          name: ws.name,
          slug: ws.slug,
          role: m.role,
          createdAt: ws.createdAt,
        };
      });

    res.json({ data });
  } catch (err) {
    next(err);
  }
});

workspaceRouter.post(
  '/',
  validateBody(createWorkspaceSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { name } = req.body;
      let org = await Organization.findOne({ ownerId: req.user!.id });
      if (!org) {
        org = await Organization.create({
          name: `${name} Org`,
          slug: `${slugify(name)}-${crypto.randomBytes(3).toString('hex')}`,
          ownerId: req.user!.id,
        });
      }

      const workspace = await Workspace.create({
        organizationId: org._id,
        name,
        slug: `${slugify(name)}-${crypto.randomBytes(3).toString('hex')}`,
      });

      await WorkspaceMember.create({
        workspaceId: workspace._id,
        userId: req.user!.id,
        role: 'OWNER',
      });

      res.status(201).json({
        data: {
          id: workspace.id,
          organizationId: org.id,
          name: workspace.name,
          slug: workspace.slug,
          role: 'OWNER',
          createdAt: workspace.createdAt,
        },
      });
    } catch (err) {
      next(err);
    }
  },
);

workspaceRouter.get(
  '/:id',
  requireWorkspaceRole('VIEWER'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const workspace = await Workspace.findById(req.params.id).lean();
      if (!workspace) throw new NotFoundError('Workspace');

      const members = await WorkspaceMember.find({ workspaceId: workspace._id })
        .populate('userId', 'name email')
        .lean();

      res.json({
        data: {
          id: workspace._id.toString(),
          organizationId: workspace.organizationId.toString(),
          name: workspace.name,
          slug: workspace.slug,
          settings: workspace.settings,
          role: req.workspace!.role,
          members: members.map((m) => {
            const u = m.userId as unknown as {
              _id: { toString(): string };
              name: string;
              email: string;
            };
            return {
              userId: u._id.toString(),
              name: u.name,
              email: u.email,
              role: m.role,
            };
          }),
        },
      });
    } catch (err) {
      next(err);
    }
  },
);

workspaceRouter.post(
  '/:id/invitations',
  requireWorkspaceRole('ADMIN'),
  validateBody(inviteMemberSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { email, role } = req.body;
      const targetUser = await User.findOne({ email });
      if (!targetUser) {
        throw new NotFoundError('User with that email');
      }

      const existing = await WorkspaceMember.findOne({
        workspaceId: req.params.id,
        userId: targetUser._id,
      });
      if (existing) {
        throw new ConflictError('User is already a member of this workspace');
      }

      const ws = await Workspace.findById(req.params.id).lean();
      await WorkspaceMember.create({
        workspaceId: req.params.id,
        userId: targetUser._id,
        role,
      });

      void triggerEmailNotification({
        eventType: 'TEAM_INVITATION_SENT',
        recipientEmail: targetUser.email,
        recipientName: targetUser.name,
        userId: targetUser.id,
        workspaceId: String(req.params.id),
        idempotencyKey: `team_invite:${String(req.params.id)}:${targetUser.id}`,
        data: { workspaceName: ws?.name || 'TraceMind Workspace', role },
      });

      res.status(201).json({
        data: {
          userId: targetUser.id,
          name: targetUser.name,
          email: targetUser.email,
          role,
        },
      });
    } catch (err) {
      next(err);
    }
  },
);

workspaceRouter.patch(
  '/:id/members/:userId',
  requireWorkspaceRole('ADMIN'),
  validateBody(updateMemberRoleSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const updated = await WorkspaceMember.findOneAndUpdate(
        { workspaceId: req.params.id, userId: req.params.userId },
        { $set: { role: req.body.role } },
        { new: true },
      );
      if (!updated) throw new NotFoundError('Workspace member');
      res.json({ data: { userId: req.params.userId, role: updated.role } });
    } catch (err) {
      next(err);
    }
  },
);
