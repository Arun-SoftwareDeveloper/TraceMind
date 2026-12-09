import mongoose, { type Document, Schema, type Types } from 'mongoose';

export interface IWorkspace extends Document {
  organizationId: Types.ObjectId;
  name: string;
  slug: string;
  settings: {
    retentionDays: number;
    errorSpikeThreshold: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const workspaceSchema = new Schema<IWorkspace>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    settings: {
      retentionDays: { type: Number, default: 7 },
      errorSpikeThreshold: { type: Number, default: 10 },
    },
  },
  { timestamps: true },
);

export const Workspace = mongoose.model<IWorkspace>('Workspace', workspaceSchema);
