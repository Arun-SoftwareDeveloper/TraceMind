import { Router } from 'express';
import {
  type AuthenticatedRequest,
  requireAuth,
  requireWorkspaceRole,
} from '../middleware/auth.middleware.js';
import { Service } from '../models/Service.js';

export const serviceRouter = Router();

serviceRouter.use(requireAuth);

serviceRouter.get(
  '/',
  requireWorkspaceRole('VIEWER'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const services = await Service.find({ workspaceId: req.workspace!.id })
        .sort({ errorCount: -1, name: 1 })
        .lean();

      res.json({
        data: services.map((s) => ({
          id: s._id.toString(),
          name: s.name,
          healthStatus: s.healthStatus,
          errorCount: s.errorCount,
          lastSeenAt: s.lastSeenAt.toISOString(),
        })),
      });
    } catch (err) {
      next(err);
    }
  },
);
