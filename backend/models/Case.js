import mongoose from 'mongoose';
import { ALL_CASE_STATUSES, CASE_STATUS, ALL_CASE_PRIORITIES, CASE_PRIORITY } from '../utils/constants.js';

const { Schema } = mongoose;

const caseSchema = new Schema(
  {
    caseId: { type: String, required: true, unique: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 5000 },
    caseType: { type: String, required: true, trim: true, maxlength: 100 },
    priority: { type: String, enum: ALL_CASE_PRIORITIES, default: CASE_PRIORITY.MEDIUM },
    status: { type: String, enum: ALL_CASE_STATUSES, default: CASE_STATUS.OPEN },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    assignedInvestigators: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    evidenceCount: { type: Number, default: 0, min: 0 },
    closedAt: { type: Date },
    closedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

caseSchema.index({ status: 1 });
caseSchema.index({ priority: 1 });
caseSchema.index({ assignedInvestigators: 1 });
caseSchema.index({ createdAt: -1 });
caseSchema.index({ title: 'text', description: 'text' });

const Case = mongoose.model('Case', caseSchema);

export default Case;
