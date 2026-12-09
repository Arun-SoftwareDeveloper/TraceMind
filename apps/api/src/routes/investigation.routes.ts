import { Router } from 'express';
import { NotFoundError, ValidationError } from '@tracemind/shared';
import { z } from 'zod';
import { runInvestigationPipeline } from '../ai/investigation-pipeline.js';
import {
  type AuthenticatedRequest,
  requireAuth,
  requireWorkspaceRole,
} from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { Incident } from '../models/Incident.js';
import { IncidentReport } from '../models/IncidentReport.js';
import { IncidentTimeline } from '../models/IncidentTimeline.js';
import { Investigation } from '../models/Investigation.js';
import { InvestigationFinding } from '../models/InvestigationFinding.js';
import { ResolutionRecommendation } from '../models/ResolutionRecommendation.js';
import { RootCauseHypothesis } from '../models/RootCauseHypothesis.js';
import { LogEntry, type ILogEntry } from '../models/LogEntry.js';
import { verifyAndBuildEvidenceRefs } from '../ai/investigation-pipeline.js';

export const investigationRouter = Router();

const startInvestigationSchema = z.object({
  incidentId: z.string().min(1),
});

const updateRecommendationSchema = z.object({
  approvalStatus: z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional(),
  toggleVerificationStepId: z.string().optional(),
});

investigationRouter.use(requireAuth);

investigationRouter.post(
  '/',
  requireWorkspaceRole('DEVELOPER'),
  validateBody(startInvestigationSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const workspaceId = req.workspace!.id;
      const incident = await Incident.findOne({
        _id: req.body.incidentId,
        workspaceId,
      });
      if (!incident) throw new NotFoundError('Incident');

      const investigation = await Investigation.create({
        workspaceId,
        incidentId: incident._id,
        logFileId: incident.logFileId,
        status: 'UPLOADED',
        currentStage: 'INIT',
      });

      const io = req.app.get('io') as
        | { to: (room: string) => { emit: (ev: string, data: unknown) => void } }
        | undefined;

      await runInvestigationPipeline(investigation.id, {
        emitStatus: (payload) => {
          io?.to(`workspace:${payload.workspaceId}`).emit('investigation:status', payload);
        },
      });

      const completed = await Investigation.findById(investigation.id).lean();
      res.status(201).json({ data: completed });
    } catch (err) {
      next(err);
    }
  },
);

investigationRouter.get(
  '/',
  requireWorkspaceRole('VIEWER'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const list = await Investigation.find({ workspaceId: req.workspace!.id })
        .populate('incidentId', 'title severity status affectedServices isSimulated')
        .sort({ createdAt: -1 })
        .limit(50)
        .lean();
      res.json({ data: list });
    } catch (err) {
      next(err);
    }
  },
);

investigationRouter.get(
  '/:id',
  requireWorkspaceRole('VIEWER'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const investigation = await Investigation.findOne({
        _id: req.params.id,
        workspaceId: req.workspace!.id,
      })
        .populate('incidentId')
        .lean();

      if (!investigation) throw new NotFoundError('Investigation');

      const [findings, timeline, hypotheses, recommendations, report] = await Promise.all([
        InvestigationFinding.find({ investigationId: investigation._id }).lean(),
        IncidentTimeline.find({ investigationId: investigation._id })
          .sort({ timestamp: 1 })
          .lean(),
        RootCauseHypothesis.find({ investigationId: investigation._id })
          .sort({ rank: 1 })
          .lean(),
        ResolutionRecommendation.find({ investigationId: investigation._id }).lean(),
        IncidentReport.findOne({ investigationId: investigation._id }).lean(),
      ]);

      res.json({
        data: {
          investigation,
          findings,
          timeline,
          hypotheses,
          recommendations,
          report,
        },
      });
    } catch (err) {
      next(err);
    }
  },
);

investigationRouter.post(
  '/:id/retry',
  requireWorkspaceRole('DEVELOPER'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const investigation = await Investigation.findOne({
        _id: req.params.id,
        workspaceId: req.workspace!.id,
      });
      if (!investigation) throw new NotFoundError('Investigation');

      const io = req.app.get('io') as
        | { to: (room: string) => { emit: (ev: string, data: unknown) => void } }
        | undefined;

      await runInvestigationPipeline(investigation.id, {
        emitStatus: (payload) => {
          io?.to(`workspace:${payload.workspaceId}`).emit('investigation:status', payload);
        },
      });

      const updated = await Investigation.findById(investigation.id).lean();
      res.json({ data: updated });
    } catch (err) {
      next(err);
    }
  },
);

investigationRouter.patch(
  '/:id/recommendations/:recId',
  requireWorkspaceRole('DEVELOPER'),
  validateBody(updateRecommendationSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const rec = await ResolutionRecommendation.findOne({
        _id: req.params.recId,
        investigationId: req.params.id,
        workspaceId: req.workspace!.id,
      });
      if (!rec) throw new NotFoundError('Recommendation');

      if (req.body.approvalStatus) {
        rec.approvalStatus = req.body.approvalStatus;
      }
      if (req.body.toggleVerificationStepId) {
        rec.verificationSteps = rec.verificationSteps.map((step) =>
          step.id === req.body.toggleVerificationStepId
            ? { ...step, completed: !step.completed }
            : step,
        );
      }

      await rec.save();
      res.json({ data: rec });
    } catch (err) {
      next(err);
    }
  },
);

const askSchema = z.object({
  question: z.string().trim().min(2).max(500),
  service: z.string().trim().optional(),
});

investigationRouter.post(
  '/ask',
  requireWorkspaceRole('VIEWER'),
  validateBody(askSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const workspaceId = req.workspace!.id;
      const { question, service } = req.body as { question: string; service?: string };

      const keywords = question
        .toLowerCase()
        .split(/\W+/)
        .filter((w) => w.length >= 3);

      const filter: Record<string, unknown> = { workspaceId };
      if (service) filter.service = service;

      const logs = await LogEntry.find(filter)
        .sort({ timestamp: -1 })
        .limit(120)
        .lean<ILogEntry[]>();

      if (logs.length === 0) {
        res.json({
          data: {
            answer:
              'No telemetry is currently ingested in this workspace. Upload logs or run an Incident Simulator scenario first so I can cite real evidence.',
            confidence: 'INCONCLUSIVE',
            evidenceRefs: [],
          },
        });
        return;
      }

      const scored = logs
        .map((entry) => {
          const hay = `${entry.service} ${entry.level} ${entry.message} ${entry.traceId ?? ''}`.toLowerCase();
          let score = entry.level === 'FATAL' ? 3 : entry.level === 'ERROR' ? 2 : entry.level === 'WARN' ? 1 : 0;
          for (const kw of keywords) {
            if (hay.includes(kw)) score += 3;
          }
          return { entry, score };
        })
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 5);

      if (scored.length === 0) {
        res.json({
          data: {
            answer:
              'Insufficient matching evidence found in the current workspace logs for that question. Try narrowing the service name or uploading additional logs.',
            confidence: 'INCONCLUSIVE',
            evidenceRefs: [],
          },
        });
        return;
      }

      const entryMap = new Map(scored.map((s) => [s.entry.entryCode, s.entry]));
      const refs = verifyAndBuildEvidenceRefs(
        scored.map((s) => s.entry.entryCode),
        entryMap,
      );
      const services = Array.from(new Set(scored.map((s) => s.entry.service)));

      res.json({
        data: {
          answer: `Based on ${refs.length} matching log records across ${services.join(', ')}, the strongest signals are: ${refs
            .slice(0, 2)
            .map((r) => `[${r.entryCode} - ${r.service}] "${r.excerpt}"`)
            .join(' and ')}.`,
          confidence: refs.length >= 2 ? 'HIGH' : 'MEDIUM',
          evidenceRefs: refs,
        },
      });
    } catch (err) {
      next(err);
    }
  },
);
