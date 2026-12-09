import mongoose, { type Document, Schema, type Types } from 'mongoose';

export interface IVerificationStep {
  id: string;
  text: string;
  completed: boolean;
}

export interface IResolutionRecommendation extends Document {
  workspaceId: Types.ObjectId;
  investigationId: Types.ObjectId;
  action: string;
  debuggingSteps: string[];
  verificationSteps: IVerificationStep[];
  rollbackNote: string;
  approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
}

const recommendationSchema = new Schema<IResolutionRecommendation>({
  workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
  investigationId: { type: Schema.Types.ObjectId, ref: 'Investigation', required: true },
  action: { type: String, required: true },
  debuggingSteps: { type: [String], default: [] },
  verificationSteps: { type: Schema.Types.Mixed, default: [] },
  rollbackNote: { type: String, default: '' },
  approvalStatus: {
    type: String,
    enum: ['PENDING', 'APPROVED', 'REJECTED'],
    default: 'PENDING',
  },
});

recommendationSchema.index({ workspaceId: 1, investigationId: 1 });

export const ResolutionRecommendation = mongoose.model<IResolutionRecommendation>(
  'ResolutionRecommendation',
  recommendationSchema,
);
