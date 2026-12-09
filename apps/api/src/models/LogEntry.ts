import mongoose, { type Document, Schema, type Types } from 'mongoose';
import type { LogLevel } from '@tracemind/types';

export interface ILogEntry extends Document {
  workspaceId: Types.ObjectId;
  logFileId: Types.ObjectId;
  entryCode: string;
  timestamp: Date;
  timestampMissing: boolean;
  level: LogLevel;
  service: string;
  environment: string;
  requestId?: string;
  traceId?: string;
  spanId?: string;
  message: string;
  stackTrace?: string;
  statusCode?: number;
  latencyMs?: number;
  metadata: Record<string, unknown>;
  contentHash: string;
  isSimulated: boolean;
  expiresAt: Date;
}

const logEntrySchema = new Schema<ILogEntry>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    logFileId: { type: Schema.Types.ObjectId, ref: 'LogFile', required: true },
    entryCode: { type: String, required: true },
    timestamp: { type: Date, required: true },
    timestampMissing: { type: Boolean, default: false },
    level: { type: String, enum: ['DEBUG', 'INFO', 'WARN', 'ERROR', 'FATAL'], required: true },
    service: { type: String, required: true, trim: true },
    environment: { type: String, default: 'production' },
    requestId: { type: String, trim: true },
    traceId: { type: String, trim: true },
    spanId: { type: String, trim: true },
    message: { type: String, required: true },
    stackTrace: { type: String },
    statusCode: { type: Number },
    latencyMs: { type: Number },
    metadata: { type: Schema.Types.Mixed, default: {} },
    contentHash: { type: String, required: true },
    isSimulated: { type: Boolean, default: false },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: false },
);

logEntrySchema.index({ workspaceId: 1, timestamp: -1 });
logEntrySchema.index({ workspaceId: 1, level: 1, service: 1, timestamp: -1 });
logEntrySchema.index({ workspaceId: 1, traceId: 1 });
logEntrySchema.index({ workspaceId: 1, logFileId: 1 });
logEntrySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const LogEntry = mongoose.model<ILogEntry>('LogEntry', logEntrySchema);
