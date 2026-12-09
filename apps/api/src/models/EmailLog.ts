import mongoose, { type Document, Schema, type Types } from 'mongoose';

export type EmailDeliveryStatus =
  | 'QUEUED'
  | 'PROCESSING'
  | 'ACCEPTED'
  | 'DELIVERED'
  | 'BOUNCED'
  | 'REJECTED'
  | 'FAILED';

export interface IEmailLog extends Document {
  workspaceId?: Types.ObjectId;
  recipientEmail: string;
  eventType: string;
  templateId: string;
  subject: string;
  idempotencyKey: string;
  status: EmailDeliveryStatus;
  provider: string;
  providerMessageId?: string;
  retryCount: number;
  errorMessage?: string;
  payloadSnapshot: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const emailLogSchema = new Schema<IEmailLog>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', index: true },
    recipientEmail: { type: String, required: true, lowercase: true, trim: true },
    eventType: { type: String, required: true, index: true },
    templateId: { type: String, required: true },
    subject: { type: String, required: true },
    idempotencyKey: { type: String, required: true, unique: true },
    status: {
      type: String,
      enum: ['QUEUED', 'PROCESSING', 'ACCEPTED', 'DELIVERED', 'BOUNCED', 'REJECTED', 'FAILED'],
      default: 'QUEUED',
    },
    provider: { type: String, required: true },
    providerMessageId: { type: String },
    retryCount: { type: Number, default: 0 },
    errorMessage: { type: String },
    payloadSnapshot: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

emailLogSchema.index({ createdAt: -1 });
emailLogSchema.index({ status: 1, createdAt: -1 });

export const EmailLog = mongoose.model<IEmailLog>('EmailLog', emailLogSchema);
