import mongoose, { type Document, Schema, type Types } from 'mongoose';

export interface IIncidentReport extends Document {
  workspaceId: Types.ObjectId;
  investigationId: Types.ObjectId;
  incidentId: Types.ObjectId;
  title: string;
  summary: string;
  markdownContent: string;
  jsonPayload: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const reportSchema = new Schema<IIncidentReport>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    investigationId: { type: Schema.Types.ObjectId, ref: 'Investigation', required: true },
    incidentId: { type: Schema.Types.ObjectId, ref: 'Incident', required: true },
    title: { type: String, required: true },
    summary: { type: String, required: true },
    markdownContent: { type: String, required: true },
    jsonPayload: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

reportSchema.index({ workspaceId: 1, createdAt: -1 });

export const IncidentReport = mongoose.model<IIncidentReport>('IncidentReport', reportSchema);
