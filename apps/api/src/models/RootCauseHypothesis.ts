import mongoose, { type Document, Schema, type Types } from 'mongoose';
import type { ConfidenceLevel, EvidenceRef } from '@tracemind/types';

export interface IRootCauseHypothesis extends Document {
  workspaceId: Types.ObjectId;
  investigationId: Types.ObjectId;
  rank: number;
  title: string;
  explanation: string;
  confidence: ConfidenceLevel;
  confidenceReason: string;
  evidenceRefs: EvidenceRef[];
}

const hypothesisSchema = new Schema<IRootCauseHypothesis>({
  workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
  investigationId: { type: Schema.Types.ObjectId, ref: 'Investigation', required: true },
  rank: { type: Number, required: true },
  title: { type: String, required: true },
  explanation: { type: String, required: true },
  confidence: {
    type: String,
    enum: ['HIGH', 'MEDIUM', 'LOW', 'INCONCLUSIVE'],
    required: true,
  },
  confidenceReason: { type: String, required: true },
  evidenceRefs: { type: Schema.Types.Mixed, default: [] },
});

hypothesisSchema.index({ workspaceId: 1, investigationId: 1, rank: 1 });

export const RootCauseHypothesis = mongoose.model<IRootCauseHypothesis>(
  'RootCauseHypothesis',
  hypothesisSchema,
);
