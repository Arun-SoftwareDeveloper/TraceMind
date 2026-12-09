import mongoose, { type Document, Schema, type Types } from 'mongoose';
import type { EvidenceRef, IncidentSeverity } from '@tracemind/types';

export interface IInvestigationFinding extends Document {
  workspaceId: Types.ObjectId;
  investigationId: Types.ObjectId;
  category: string;
  summary: string;
  severity: IncidentSeverity;
  evidenceRefs: EvidenceRef[];
}

const findingSchema = new Schema<IInvestigationFinding>({
  workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
  investigationId: { type: Schema.Types.ObjectId, ref: 'Investigation', required: true },
  category: { type: String, required: true },
  summary: { type: String, required: true },
  severity: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'], required: true },
  evidenceRefs: { type: Schema.Types.Mixed, default: [] },
});

findingSchema.index({ workspaceId: 1, investigationId: 1 });

export const InvestigationFinding = mongoose.model<IInvestigationFinding>(
  'InvestigationFinding',
  findingSchema,
);
