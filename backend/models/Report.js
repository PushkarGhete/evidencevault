import mongoose from 'mongoose';
import { ALL_REPORT_FORMATS } from '../utils/constants.js';

const { Schema } = mongoose;

const reportSchema = new Schema(
  {
    reportId: { type: String, required: true, unique: true },
    caseId: { type: Schema.Types.ObjectId, ref: 'Case', required: true },
    title: { type: String, required: true, trim: true, maxlength: 300 },
    format: { type: String, enum: ALL_REPORT_FORMATS, required: true },
    generatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    generatedAt: { type: Date, default: Date.now, required: true },
    filePath: { type: String, select: false },
    // A structured snapshot of everything included in the report at generation
    // time (evidence inventory, custody history, verification/audit history),
    // so the report content itself is preserved even if underlying data changes later.
    contentSnapshot: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

reportSchema.index({ caseId: 1 });
reportSchema.index({ generatedBy: 1 });
reportSchema.index({ generatedAt: -1 });

const Report = mongoose.model('Report', reportSchema);

export default Report;
