import mongoose from 'mongoose';
import { ALL_CUSTODY_ACTIONS } from '../utils/constants.js';

const { Schema } = mongoose;

const custodyEventSchema = new Schema(
  {
    eventId: { type: String, required: true, unique: true },
    evidenceId: { type: Schema.Types.ObjectId, ref: 'Evidence', required: true },
    caseId: { type: Schema.Types.ObjectId, ref: 'Case', required: true },
    action: { type: String, enum: ALL_CUSTODY_ACTIONS, required: true },
    fromUser: { type: Schema.Types.ObjectId, ref: 'User' },
    toUser: { type: Schema.Types.ObjectId, ref: 'User' },
    performedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    reason: { type: String, trim: true, maxlength: 1000 },
    timestamp: { type: Date, default: Date.now, required: true },
    ipAddress: { type: String },
    userAgent: { type: String },
    // Snapshot of the evidence's SHA-256 hash at the time of this event, so the
    // custody timeline can show whether integrity held throughout the chain.
    evidenceHash: { type: String, required: true },
  },
  { timestamps: true }
);

custodyEventSchema.index({ evidenceId: 1, timestamp: 1 });
custodyEventSchema.index({ caseId: 1 });
custodyEventSchema.index({ action: 1 });

const CustodyEvent = mongoose.model('CustodyEvent', custodyEventSchema);

export default CustodyEvent;
