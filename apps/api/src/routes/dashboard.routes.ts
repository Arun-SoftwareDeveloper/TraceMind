import { Router } from 'express';
import mongoose from 'mongoose';
import type { IncidentSeverity } from '@tracemind/types';
import {
  type AuthenticatedRequest,
  requireAuth,
  requireWorkspaceRole,
} from '../middleware/auth.middleware.js';
import { Incident } from '../models/Incident.js';
import { LogEntry } from '../models/LogEntry.js';
import { Service } from '../models/Service.js';

export const dashboardRouter = Router();

dashboardRouter.use(requireAuth);

dashboardRouter.get(
  '/metrics',
  requireWorkspaceRole('VIEWER'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const workspaceId = new mongoose.Types.ObjectId(req.workspace!.id);

      const [
        totalIncidents,
        activeIncidents,
        resolvedIncidents,
        criticalErrors,
        severityAgg,
        services,
        recentIncidents,
      ] = await Promise.all([
        Incident.countDocuments({ workspaceId }),
        Incident.countDocuments({ workspaceId, status: { $in: ['OPEN', 'INVESTIGATING'] } }),
        Incident.countDocuments({ workspaceId, status: 'RESOLVED' }),
        LogEntry.countDocuments({ workspaceId, level: { $in: ['ERROR', 'FATAL'] } }),
        Incident.aggregate<{ _id: IncidentSeverity; count: number }>([
          { $match: { workspaceId } },
          { $group: { _id: '$severity', count: { $sum: 1 } } },
        ]),
        Service.find({ workspaceId }).sort({ errorCount: -1 }).limit(12).lean(),
        Incident.find({ workspaceId }).sort({ createdAt: -1 }).limit(8).lean(),
      ]);

      const severityMap = new Map(severityAgg.map((s) => [s._id, s.count]));
      const severities: IncidentSeverity[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];

      res.json({
        data: {
          totalIncidents,
          activeIncidents,
          resolvedIncidents,
          criticalErrors,
          avgInvestigationDurationMs: 0,
          severityDistribution: severities.map((sev) => ({
            severity: sev,
            count: severityMap.get(sev) ?? 0,
          })),
          serviceHealth: services.map((s) => ({
            id: s._id.toString(),
            name: s.name,
            healthStatus: s.healthStatus,
            errorCount: s.errorCount,
            lastSeenAt: s.lastSeenAt.toISOString(),
          })),
          recentIncidents: recentIncidents.map((i) => ({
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
        },
      });
    } catch (err) {
      next(err);
    }
  },
);
