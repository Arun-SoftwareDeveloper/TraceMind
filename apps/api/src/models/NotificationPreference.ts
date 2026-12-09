import mongoose, { type Document, Schema, type Types } from 'mongoose';

export interface INotificationPreference extends Document {
  userId: Types.ObjectId;
  securityAlerts: boolean;
  incidentCompleted: boolean;
  criticalIncidents: boolean;
  reportReady: boolean;
  aiExecution: boolean;
  teamNotifications: boolean;
  systemAnnouncements: boolean;
  frequency: 'INSTANT' | 'DAILY_DIGEST';
  unsubscribedOptional: boolean;
  updatedAt: Date;
}

const notificationPreferenceSchema = new Schema<INotificationPreference>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    securityAlerts: { type: Boolean, default: true },
    incidentCompleted: { type: Boolean, default: true },
    criticalIncidents: { type: Boolean, default: true },
    reportReady: { type: Boolean, default: true },
    aiExecution: { type: Boolean, default: false },
    teamNotifications: { type: Boolean, default: true },
    systemAnnouncements: { type: Boolean, default: true },
    frequency: { type: String, enum: ['INSTANT', 'DAILY_DIGEST'], default: 'INSTANT' },
    unsubscribedOptional: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const NotificationPreference = mongoose.model<INotificationPreference>(
  'NotificationPreference',
  notificationPreferenceSchema,
);
