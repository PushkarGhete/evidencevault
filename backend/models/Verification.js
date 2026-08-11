import mongoose from 'mongoose';
import { ALL_VERIFICATION_STATUSES } from '../utils/constants.js';

const { Schema } = mongoose;

const verificationSchema = new Schema(
  {
    evidenceId: { type: Schema.Types.ObjectId, ref: 'Evidence', required: true },
    originalHash: { type: String, required: true },
    calculatedHash: { type: String, required: true },
    verificationStatus: { type: String, enum: ALL_VERIFICATION_STATUSES, required: true },
    verifiedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    verifiedAt: { type: Date, default: Date.now, required: true },
    notes: { type: String, trim: true, maxlength: 1000 },
  },
  { timestamps: true }
);

verificationSchema.index({ evidenceId: 1, verifiedAt: -1 });
verificationSchema.index({ verificationStatus: 1 });

const Verification = mongoose.model('Verification', verificationSchema);

export default Verification;
