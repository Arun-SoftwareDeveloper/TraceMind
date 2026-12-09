import mongoose, { type Document, Schema, type Types } from 'mongoose';

export interface IService extends Document {
  workspaceId: Types.ObjectId;
  name: string;
  healthStatus: 'HEALTHY' | 'DEGRADED' | 'CRITICAL';
  errorCount: number;
  lastSeenAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const serviceSchema = new Schema<IService>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    name: { type: String, required: true, trim: true },
    healthStatus: {
      type: String,
      enum: ['HEALTHY', 'DEGRADED', 'CRITICAL'],
      default: 'HEALTHY',
    },
    errorCount: { type: Number, default: 0 },
    lastSeenAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

serviceSchema.index({ workspaceId: 1, name: 1 }, { unique: true });

export const Service = mongoose.model<IService>('Service', serviceSchema);
