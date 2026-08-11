import mongoose from 'mongoose';
import { ALL_AUDIT_ACTIONS, AUDIT_RESULT } from '../utils/constants.js';

const { Schema } = mongoose;

const auditLogSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    action: { type: String, enum: ALL_AUDIT_ACTIONS, required: true },
    resourceType: { type: String, trim: true },
    resourceId: { type: String, trim: true },
    timestamp: { type: Date, default: Date.now, required: true },
    ipAddress: { type: String },
    userAgent: { type: String },
    metadata: { type: Schema.Types.Mixed },
    result: { type: String, enum: Object.values(AUDIT_RESULT), required: true },

    // Hash-linked audit trail (NOT blockchain): each record's hash is derived
    // from the previous record's hash plus this record's own data, so any
    // retroactive edit or deletion breaks the chain and is detectable by
    // recomputing hashes forward from genesis. See services/auditService.js.
    previousHash: { type: String, required: true },
    currentHash: { type: String, required: true },
  },
  { timestamps: true }
);

auditLogSchema.index({ userId: 1, timestamp: -1 });
auditLogSchema.index({ action: 1 });
auditLogSchema.index({ resourceType: 1, resourceId: 1 });
auditLogSchema.index({ timestamp: -1 });

const AuditLog = mongoose.model('AuditLog', auditLogSchema);

export default AuditLog;
