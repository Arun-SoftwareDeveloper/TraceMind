import mongoose, { type Document, Schema, type Types } from 'mongoose';
import type { InvestigationStatus } from '@tracemind/types';

export interface IDependencyNode {
  id: string;
  label: string;
  status: 'HEALTHY' | 'DEGRADED' | 'CRITICAL';
}

export interface IDependencyEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
}

export interface IInvestigation extends Document {
  workspaceId: Types.ObjectId;
  incidentId: Types.ObjectId;
  logFileId: Types.ObjectId;
  status: InvestigationStatus;
  currentStage: string;
  completedStages: string[];
  aiProvider: string;
  dependencyGraph: {
    nodes: IDependencyNode[];
    edges: IDependencyEdge[];
  };
  durationMs: number;
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

const investigationSchema = new Schema<IInvestigation>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    incidentId: { type: Schema.Types.ObjectId, ref: 'Incident', required: true },
    logFileId: { type: Schema.Types.ObjectId, ref: 'LogFile', required: true },
    status: {
      type: String,
      enum: [
        'UPLOADED',
        'PROCESSING',
        'DETECTING',
        'INVESTIGATING',
        'GENERATING_REPORT',
        'COMPLETED',
        'FAILED',
      ],
      default: 'UPLOADED',
    },
    currentStage: { type: String, default: 'INIT' },
    completedStages: { type: [String], default: [] },
    aiProvider: { type: String, default: 'fallback' },
    dependencyGraph: {
      nodes: { type: Schema.Types.Mixed, default: [] },
      edges: { type: Schema.Types.Mixed, default: [] },
    },
    durationMs: { type: Number, default: 0 },
    errorMessage: { type: String },
  },
  { timestamps: true },
);

investigationSchema.index({ workspaceId: 1, status: 1, createdAt: -1 });
investigationSchema.index({ incidentId: 1 });

export const Investigation = mongoose.model<IInvestigation>('Investigation', investigationSchema);
