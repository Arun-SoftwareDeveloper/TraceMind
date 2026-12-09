import crypto from 'node:crypto';
import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import {
  NotFoundError,
  SIMULATION_SCENARIOS,
  ValidationError,
  generateSimulatedLogs,
} from '@tracemind/shared';
import type { LogFormat, SimulationScenarioId } from '@tracemind/types';
import {
  ingestLogsSchema,
  logQuerySchema,
  simulateScenarioSchema,
} from '@tracemind/validation';
import {
  type AuthenticatedRequest,
  requireAuth,
  requireWorkspaceRole,
} from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { LogEntry } from '../models/LogEntry.js';
import { LogFile } from '../models/LogFile.js';
import { enqueueLogIngestion } from '../services/queue.service.js';
import { storeRawLogObject } from '../services/storage.service.js';

export const logRouter = Router();

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB default (Free tier)
const ALLOWED_EXT = new Set(['.json', '.ndjson', '.txt', '.log', '.csv']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES },
});

function detectFormat(filename: string): LogFormat {
  const ext = path.extname(filename).toLowerCase();
  if (ext === '.json' || ext === '.ndjson') return 'json';
  if (ext === '.csv') return 'csv';
  return 'txt';
}

logRouter.use(requireAuth);

logRouter.get('/scenarios', (_req, res) => {
  res.json({ data: SIMULATION_SCENARIOS });
});

logRouter.post(
  '/upload',
  requireWorkspaceRole('DEVELOPER'),
  upload.single('file'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!req.file) {
        throw new ValidationError('A log file (.json, .txt, .csv) is required');
      }

      const ext = path.extname(req.file.originalname).toLowerCase();
      if (!ALLOWED_EXT.has(ext)) {
        throw new ValidationError(`Unsupported file extension: ${ext}`);
      }

      const format = detectFormat(req.file.originalname);
      const workspaceId = req.workspace!.id;
      const storageKey = `raw/${workspaceId}/${crypto.randomUUID()}-${path.basename(req.file.originalname)}`;

      await storeRawLogObject(storageKey, req.file.buffer);

      const logFile = await LogFile.create({
        workspaceId,
        uploadedBy: req.user!.id,
        filename: req.file.originalname,
        format,
        sizeBytes: req.file.size,
        storageKey,
        status: 'UPLOADED',
        isSimulated: false,
      });

      const { queued } = await enqueueLogIngestion({
        logFileId: logFile.id,
        workspaceId,
        format,
        storageKey,
        isSimulated: false,
      });

      const updated = await LogFile.findById(logFile.id).lean();
      res.status(201).json({ data: updated, queued });
    } catch (err) {
      next(err);
    }
  },
);

logRouter.post(
  '/ingest',
  requireWorkspaceRole('DEVELOPER'),
  validateBody(ingestLogsSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { filename, format, content, deduplicate } = req.body;
      const workspaceId = req.workspace!.id;
      const buffer = Buffer.from(content, 'utf-8');
      if (buffer.byteLength > MAX_UPLOAD_BYTES) {
        throw new ValidationError('Payload exceeds 5 MB limit');
      }

      const storageKey = `raw/${workspaceId}/${crypto.randomUUID()}-${path.basename(filename)}`;
      await storeRawLogObject(storageKey, buffer);

      const logFile = await LogFile.create({
        workspaceId,
        uploadedBy: req.user!.id,
        filename,
        format,
        sizeBytes: buffer.byteLength,
        storageKey,
        status: 'UPLOADED',
        isSimulated: false,
      });

      const { queued } = await enqueueLogIngestion({
        logFileId: logFile.id,
        workspaceId,
        format,
        storageKey,
        isSimulated: false,
        deduplicate,
      });

      const updated = await LogFile.findById(logFile.id).lean();
      res.status(201).json({ data: updated, queued });
    } catch (err) {
      next(err);
    }
  },
);

logRouter.post(
  '/simulate',
  requireWorkspaceRole('DEVELOPER'),
  validateBody(simulateScenarioSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const scenarioId = req.body.scenarioId as SimulationScenarioId;
      const scenario = SIMULATION_SCENARIOS.find((s) => s.id === scenarioId);
      if (!scenario) throw new NotFoundError('Simulation scenario');

      const workspaceId = req.workspace!.id;
      const content = generateSimulatedLogs(scenarioId);
      const buffer = Buffer.from(content, 'utf-8');
      const filename = `simulated-scenario-${scenarioId.toLowerCase()}.ndjson`;
      const storageKey = `raw/${workspaceId}/${crypto.randomUUID()}-${filename}`;

      await storeRawLogObject(storageKey, buffer);

      const logFile = await LogFile.create({
        workspaceId,
        uploadedBy: req.user!.id,
        filename,
        format: 'json',
        sizeBytes: buffer.byteLength,
        storageKey,
        status: 'UPLOADED',
        isSimulated: true,
        scenarioId,
      });

      await enqueueLogIngestion({
        logFileId: logFile.id,
        workspaceId,
        format: 'json',
        storageKey,
        isSimulated: true,
      });

      const updated = await LogFile.findById(logFile.id).lean();
      res.status(201).json({ data: updated, scenario });
    } catch (err) {
      next(err);
    }
  },
);

logRouter.get(
  '/files',
  requireWorkspaceRole('VIEWER'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const files = await LogFile.find({ workspaceId: req.workspace!.id })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean();
      res.json({ data: files });
    } catch (err) {
      next(err);
    }
  },
);

logRouter.get(
  '/',
  requireWorkspaceRole('VIEWER'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const parsed = logQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        throw new ValidationError('Invalid query parameters', parsed.error.flatten());
      }
      const { page, limit, level, service, traceId, logFileId, search, from, to } = parsed.data;

      const filter: Record<string, unknown> = { workspaceId: req.workspace!.id };
      if (level) filter.level = level;
      if (service) filter.service = service;
      if (traceId) filter.traceId = traceId;
      if (logFileId) filter.logFileId = logFileId;
      if (search) {
        filter.message = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
      }
      if (from || to) {
        const range: Record<string, Date> = {};
        if (from) range.$gte = new Date(from);
        if (to) range.$lte = new Date(to);
        filter.timestamp = range;
      }

      const [items, total] = await Promise.all([
        LogEntry.find(filter)
          .sort({ timestamp: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        LogEntry.countDocuments(filter),
      ]);

      res.json({
        data: items.map((item) => ({
          id: item._id.toString(),
          workspaceId: item.workspaceId.toString(),
          logFileId: item.logFileId.toString(),
          entryCode: item.entryCode,
          timestamp: item.timestamp.toISOString(),
          timestampMissing: item.timestampMissing,
          level: item.level,
          service: item.service,
          environment: item.environment,
          requestId: item.requestId,
          traceId: item.traceId,
          spanId: item.spanId,
          message: item.message,
          stackTrace: item.stackTrace,
          statusCode: item.statusCode,
          latencyMs: item.latencyMs,
          metadata: item.metadata,
          isSimulated: item.isSimulated,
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

logRouter.get(
  '/:id',
  requireWorkspaceRole('VIEWER'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const idParam = String(req.params.id ?? '');
      const query = idParam.startsWith('LOG-')
        ? { workspaceId: req.workspace!.id, entryCode: idParam }
        : { workspaceId: req.workspace!.id, _id: idParam };

      const entry = await LogEntry.findOne(query).lean();
      if (!entry) throw new NotFoundError('Log entry');

      res.json({
        data: {
          id: entry._id.toString(),
          workspaceId: entry.workspaceId.toString(),
          logFileId: entry.logFileId.toString(),
          entryCode: entry.entryCode,
          timestamp: entry.timestamp.toISOString(),
          timestampMissing: entry.timestampMissing,
          level: entry.level,
          service: entry.service,
          environment: entry.environment,
          requestId: entry.requestId,
          traceId: entry.traceId,
          spanId: entry.spanId,
          message: entry.message,
          stackTrace: entry.stackTrace,
          statusCode: entry.statusCode,
          latencyMs: entry.latencyMs,
          metadata: entry.metadata,
          isSimulated: entry.isSimulated,
        },
      });
    } catch (err) {
      next(err);
    }
  },
);
