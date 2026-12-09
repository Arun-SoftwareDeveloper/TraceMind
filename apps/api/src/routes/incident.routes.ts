import { Router } from 'express';
import { NotFoundError, ValidationError } from '@tracemind/shared';
import { incidentQuerySchema, updateIncidentSchema } from '@tracemind/validation';
import {
  type AuthenticatedRequest,
  requireAuth,
  requireWorkspaceRole,
} from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { Incident } from '../models/Incident.js';

export const incidentRouter = Router();

incidentRouter.use(requireAuth);

incidentRouter.get(
  '/',
  requireWorkspaceRole('VIEWER'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const parsed = incidentQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        throw new ValidationError('Invalid query parameters', parsed.error.flatten());
      }
      const { page, limit, status, severity, service, from, to } = parsed.data;
      const filter: Record<string, unknown> = { workspaceId: req.workspace!.id };
      if (status) filter.status = status;
      if (severity) filter.severity = severity;
      if (service) filter.affectedServices = service;
      if (from || to) {
        const range: Record<string, Date> = {};
        if (from) range.$gte = new Date(from);
        if (to) range.$lte = new Date(to);
        filter.createdAt = range;
      }

      const [items, total] = await Promise.all([
        Incident.find(filter)
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        Incident.countDocuments(filter),
      ]);

      res.json({
        data: items.map((i) => ({
          id: i._id.toString(),
          workspaceId: i.workspaceId.toString(),
          logFileId: i.logFileId.toString(),
          title: i.title,
          severity: i.severity,
          status: i.status,
          affectedServices: i.affectedServices,
          errorCount: i.errorCount,
          warningCount: i.warningCount,
          matchedRules: i.matchedRules,
          startedAt: i.startedAt.toISOString(),
          endedAt: i.endedAt.toISOString(),
          resolvedAt: i.resolvedAt?.toISOString(),
          isSimulated: i.isSimulated,
          createdAt: i.createdAt.toISOString(),
        })),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      });
    } catch (err) {
      next(err);
    }
  },
);

incidentRouter.get(
  '/:id',
  requireWorkspaceRole('VIEWER'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const incident = await Incident.findOne({
        _id: req.params.id,
        workspaceId: req.workspace!.id,
      }).lean();
      if (!incident) throw new NotFoundError('Incident');

      res.json({
        data: {
          id: incident._id.toString(),
          workspaceId: incident.workspaceId.toString(),
          logFileId: incident.logFileId.toString(),
          title: incident.title,
          severity: incident.severity,
          status: incident.status,
          affectedServices: incident.affectedServices,
          errorCount: incident.errorCount,
          warningCount: incident.warningCount,
          matchedRules: incident.matchedRules,
          startedAt: incident.startedAt.toISOString(),
          endedAt: incident.endedAt.toISOString(),
          resolvedAt: incident.resolvedAt?.toISOString(),
          isSimulated: incident.isSimulated,
          createdAt: incident.createdAt.toISOString(),
        },
      });
    } catch (err) {
      next(err);
    }
  },
);

incidentRouter.patch(
  '/:id',
  requireWorkspaceRole('DEVELOPER'),
  validateBody(updateIncidentSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { status } = req.body;
      const update: Record<string, unknown> = { status };
      if (status === 'RESOLVED') {
        update.resolvedAt = new Date();
      }
      const updated = await Incident.findOneAndUpdate(
        { _id: req.params.id, workspaceId: req.workspace!.id },
        { $set: update },
        { new: true },
      ).lean();

      if (!updated) throw new NotFoundError('Incident');
      res.json({
        data: {
          id: updated._id.toString(),
          status: updated.status,
          resolvedAt: updated.resolvedAt?.toISOString(),
        },
      });
    } catch (err) {
      next(err);
    }
  },
);
