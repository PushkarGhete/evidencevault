import mongoose from 'mongoose';
import { ALL_SECURITY_EVENT_TYPES, ALL_SECURITY_EVENT_SEVERITIES, SECURITY_EVENT_SEVERITY } from '../utils/constants.js';

const { Schema } = mongoose;

const securityEventSchema = new Schema(
  {
    eventType: { type: String, enum: ALL_SECURITY_EVENT_TYPES, required: true },
    severity: { type: String, enum: ALL_SECURITY_EVENT_SEVERITIES, default: SECURITY_EVENT_SEVERITY.MEDIUM },
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    relatedResourceType: { type: String, trim: true },
    relatedResourceId: { type: Schema.Types.ObjectId },
    ipAddress: { type: String },
    userAgent: { type: String },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    metadata: { type: Schema.Types.Mixed },
    resolved: { type: Boolean, default: false },
    resolvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

securityEventSchema.index({ eventType: 1, createdAt: -1 });
securityEventSchema.index({ severity: 1 });
securityEventSchema.index({ resolved: 1 });

const SecurityEvent = mongoose.model('SecurityEvent', securityEventSchema);

export default SecurityEvent;
