import mongoose, { type Document, Schema, type Types } from 'mongoose';
import type { LogFormat, SimulationScenarioId } from '@tracemind/types';

export interface ILogFile extends Document {
  workspaceId: Types.ObjectId;
  uploadedBy: Types.ObjectId;
  filename: string;
  format: LogFormat;
  sizeBytes: number;
  storageKey: string;
  status: 'UPLOADED' | 'PROCESSING' | 'PROCESSED' | 'FAILED';
  isSimulated: boolean;
  scenarioId?: SimulationScenarioId;
  stats: {
    totalLines: number;
    parsedEntries: number;
    malformedLines: number;
    errorCount: number;
  };
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

const logFileSchema = new Schema<ILogFile>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    filename: { type: String, required: true, trim: true },
    format: { type: String, enum: ['json', 'txt', 'csv'], required: true },
    sizeBytes: { type: Number, required: true },
    storageKey: { type: String, required: true },
    status: {
      type: String,
      enum: ['UPLOADED', 'PROCESSING', 'PROCESSED', 'FAILED'],
      default: 'UPLOADED',
    },
    isSimulated: { type: Boolean, default: false },
    scenarioId: { type: String, enum: ['A', 'B', 'C', 'D', 'E', 'F'] },
    stats: {
      totalLines: { type: Number, default: 0 },
      parsedEntries: { type: Number, default: 0 },
      malformedLines: { type: Number, default: 0 },
      errorCount: { type: Number, default: 0 },
    },
    errorMessage: { type: String },
  },
  { timestamps: true },
);

logFileSchema.index({ workspaceId: 1, createdAt: -1 });

export const LogFile = mongoose.model<ILogFile>('LogFile', logFileSchema);
