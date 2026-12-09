import mongoose, { type Document, Schema, type Types } from 'mongoose';

export interface IIncidentTimeline extends Document {
  workspaceId: Types.ObjectId;
  investigationId: Types.ObjectId;
  timestamp: Date;
  service: string;
  eventType: 'NORMAL' | 'WARNING' | 'ERROR' | 'CRITICAL';
  description: string;
  logEntryId: string;
  entryCode: string;
  traceId?: string;
}

const timelineSchema = new Schema<IIncidentTimeline>({
  workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
  investigationId: { type: Schema.Types.ObjectId, ref: 'Investigation', required: true },
  timestamp: { type: Date, required: true },
  service: { type: String, required: true },
  eventType: { type: String, enum: ['NORMAL', 'WARNING', 'ERROR', 'CRITICAL'], required: true },
  description: { type: String, required: true },
  logEntryId: { type: String, required: true },
  entryCode: { type: String, required: true },
  traceId: { type: String },
});

timelineSchema.index({ workspaceId: 1, investigationId: 1, timestamp: 1 });

export const IncidentTimeline = mongoose.model<IIncidentTimeline>(
  'IncidentTimeline',
  timelineSchema,
);
