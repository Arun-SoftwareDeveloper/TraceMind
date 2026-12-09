import mongoose, { type Document, Schema, type Types } from 'mongoose';

export interface IIntegration extends Document {
  workspaceId: Types.ObjectId;
  type: 'OLLAMA' | 'GEMINI' | 'OPENAI' | 'SLACK' | 'DISCORD' | 'WEBHOOK';
  name: string;
  endpointOrTarget: string;
  isEnabled: boolean;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const integrationSchema = new Schema<IIntegration>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    type: {
      type: String,
      enum: ['OLLAMA', 'GEMINI', 'OPENAI', 'SLACK', 'DISCORD', 'WEBHOOK'],
      required: true,
    },
    name: { type: String, required: true, trim: true },
    endpointOrTarget: { type: String, required: true, trim: true },
    isEnabled: { type: Boolean, default: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

integrationSchema.index({ workspaceId: 1, type: 1 });

export const Integration = mongoose.model<IIntegration>('Integration', integrationSchema);
