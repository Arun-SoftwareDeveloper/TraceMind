import mongoose, { type Document, Schema, type Types } from 'mongoose';
import type { IncidentSeverity, IncidentStatus } from '@tracemind/types';

export interface IIncident extends Document {
  workspaceId: Types.ObjectId;
  logFileId: Types.ObjectId;
  title: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  affectedServices: string[];
  errorCount: number;
  warningCount: number;
  matchedRules: string[];
  startedAt: Date;
  endedAt: Date;
  resolvedAt?: Date;
  isSimulated: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const incidentSchema = new Schema<IIncident>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    logFileId: { type: Schema.Types.ObjectId, ref: 'LogFile', required: true },
    title: { type: String, required: true, trim: true },
    severity: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
      required: true,
    },
    status: {
      type: String,
      enum: ['OPEN', 'INVESTIGATING', 'RESOLVED', 'IGNORED'],
      default: 'OPEN',
    },
    affectedServices: { type: [String], default: [] },
    errorCount: { type: Number, default: 0 },
    warningCount: { type: Number, default: 0 },
    matchedRules: { type: [String], default: [] },
    startedAt: { type: Date, required: true },
    endedAt: { type: Date, required: true },
    resolvedAt: { type: Date },
    isSimulated: { type: Boolean, default: false },
  },
  { timestamps: true },
);

incidentSchema.index({ workspaceId: 1, status: 1, severity: 1, createdAt: -1 });
incidentSchema.index({ workspaceId: 1, logFileId: 1 });

export const Incident = mongoose.model<IIncident>('Incident', incidentSchema);
