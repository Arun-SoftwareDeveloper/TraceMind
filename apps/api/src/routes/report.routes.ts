import { Router } from 'express';
import { NotFoundError } from '@tracemind/shared';
import {
  type AuthenticatedRequest,
  requireAuth,
  requireWorkspaceRole,
} from '../middleware/auth.middleware.js';
import { IncidentReport } from '../models/IncidentReport.js';

export const reportRouter = Router();

reportRouter.use(requireAuth);

reportRouter.get(
  '/',
  requireWorkspaceRole('VIEWER'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const reports = await IncidentReport.find({ workspaceId: req.workspace!.id })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean();
      res.json({ data: reports });
    } catch (err) {
      next(err);
    }
  },
);

reportRouter.get(
  '/:id',
  requireWorkspaceRole('VIEWER'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const report = await IncidentReport.findOne({
        _id: req.params.id,
        workspaceId: req.workspace!.id,
      }).lean();
      if (!report) throw new NotFoundError('Incident report');
      res.json({ data: report });
    } catch (err) {
      next(err);
    }
  },
);

reportRouter.get(
  '/:id/export',
  requireWorkspaceRole('VIEWER'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const report = await IncidentReport.findOne({
        _id: req.params.id,
        workspaceId: req.workspace!.id,
      }).lean();
      if (!report) throw new NotFoundError('Incident report');

      const format = req.query.format === 'json' ? 'json' : 'md';
      if (format === 'json') {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="tracemind-report-${report._id.toString()}.json"`,
        );
        res.send(JSON.stringify(report.jsonPayload, null, 2));
        return;
      }

      res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="tracemind-report-${report._id.toString()}.md"`,
      );
      res.send(report.markdownContent);
    } catch (err) {
      next(err);
    }
  },
);
