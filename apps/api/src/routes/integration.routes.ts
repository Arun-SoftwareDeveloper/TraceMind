import { Router } from 'express';
import { NotFoundError } from '@tracemind/shared';
import { z } from 'zod';
import {
  type AuthenticatedRequest,
  requireAuth,
  requireWorkspaceRole,
} from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { Integration } from '../models/Integration.js';

export const integrationRouter = Router();

const createIntegrationSchema = z.object({
  type: z.enum(['OLLAMA', 'GEMINI', 'OPENAI', 'SLACK', 'DISCORD', 'WEBHOOK']),
  name: z.string().trim().min(2).max(80),
  endpointOrTarget: z.string().trim().min(3).max(300),
});

integrationRouter.use(requireAuth);

integrationRouter.get(
  '/',
  requireWorkspaceRole('VIEWER'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const items = await Integration.find({ workspaceId: req.workspace!.id })
        .sort({ createdAt: -1 })
        .lean();
      res.json({
        data: items.map((i) => ({
          id: i._id.toString(),
          type: i.type,
          name: i.name,
          endpointOrTarget: i.endpointOrTarget,
          isEnabled: i.isEnabled,
          createdAt: i.createdAt.toISOString(),
        })),
      });
    } catch (err) {
      next(err);
    }
  },
);

integrationRouter.post(
  '/',
  requireWorkspaceRole('ADMIN'),
  validateBody(createIntegrationSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const created = await Integration.create({
        workspaceId: req.workspace!.id,
        type: req.body.type,
        name: req.body.name,
        endpointOrTarget: req.body.endpointOrTarget,
        createdBy: req.user!.id,
      });

      res.status(201).json({
        data: {
          id: created.id,
          type: created.type,
          name: created.name,
          endpointOrTarget: created.endpointOrTarget,
          isEnabled: created.isEnabled,
          createdAt: created.createdAt.toISOString(),
        },
      });
    } catch (err) {
      next(err);
    }
  },
);

integrationRouter.delete(
  '/:id',
  requireWorkspaceRole('ADMIN'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const deleted = await Integration.findOneAndDelete({
        _id: req.params.id,
        workspaceId: req.workspace!.id,
      });
      if (!deleted) throw new NotFoundError('Integration');
      res.json({ success: true });
    } catch (err) {
      next(err);
    }
  },
);
