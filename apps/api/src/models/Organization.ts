import mongoose, { type Document, Schema, type Types } from 'mongoose';
import type { PlanTier } from '@tracemind/types';

export interface IOrganization extends Document {
  name: string;
  slug: string;
  ownerId: Types.ObjectId;
  planTier: PlanTier;
  createdAt: Date;
  updatedAt: Date;
}

const organizationSchema = new Schema<IOrganization>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    planTier: {
      type: String,
      enum: ['FREE', 'DEVELOPER', 'TEAM', 'ENTERPRISE'],
      default: 'FREE',
    },
  },
  { timestamps: true },
);

export const Organization = mongoose.model<IOrganization>('Organization', organizationSchema);
