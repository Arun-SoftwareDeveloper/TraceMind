import { Router } from 'express';
import { z } from 'zod';
import {
  type AuthenticatedRequest,
  requireAuth,
  requireWorkspaceRole,
} from '../../../middleware/auth.middleware.js';
import { validateBody } from '../../../middleware/validate.middleware.js';
import { NotificationPreference } from '../../../models/NotificationPreference.js';
import { getEmailMonitoringStats, retryFailedEmail } from './email.service.js';

export const notificationRouter = Router();

const updatePreferencesSchema = z.object({
  securityAlerts: z.boolean().optional(),
  incidentCompleted: z.boolean().optional(),
  criticalIncidents: z.boolean().optional(),
  reportReady: z.boolean().optional(),
  aiExecution: z.boolean().optional(),
  teamNotifications: z.boolean().optional(),
  systemAnnouncements: z.boolean().optional(),
  frequency: z.enum(['INSTANT', 'DAILY_DIGEST']).optional(),
  unsubscribedOptional: z.boolean().optional(),
});

notificationRouter.use(requireAuth);

notificationRouter.get('/preferences', async (req: AuthenticatedRequest, res, next) => {
  try {
    const existing = await NotificationPreference.findOne({ userId: req.user!.id }).lean();
    const pref =
      existing ?? (await NotificationPreference.create({ userId: req.user!.id })).toObject();
    res.json({ data: pref });
  } catch (err) {
    next(err);
  }
});

notificationRouter.patch(
  '/preferences',
  validateBody(updatePreferencesSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const updated = await NotificationPreference.findOneAndUpdate(
        { userId: req.user!.id },
        { $set: req.body },
        { upsert: true, new: true },
      ).lean();
      res.json({ data: updated });
    } catch (err) {
      next(err);
    }
  },
);

notificationRouter.get(
  '/email/monitoring',
  requireWorkspaceRole('ADMIN'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const stats = await getEmailMonitoringStats(req.workspace!.id);
      res.json({ data: stats });
    } catch (err) {
      next(err);
    }
  },
);

notificationRouter.post(
  '/email/:id/retry',
  requireWorkspaceRole('ADMIN'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const result = await retryFailedEmail(String(req.params.id ?? ''));
      res.json({ data: result });
    } catch (err) {
      next(err);
    }
  },
);
