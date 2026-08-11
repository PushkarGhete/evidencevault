import mongoose from 'mongoose';
import { ALL_EVIDENCE_TYPES, ALL_EVIDENCE_STATUSES, EVIDENCE_STATUS } from '../utils/constants.js';

const { Schema } = mongoose;

const metadataSchema = new Schema(
  {
    source: { type: String, trim: true, maxlength: 300 },
    collectionDate: { type: Date },
    collectionLocation: { type: String, trim: true, maxlength: 300 },
    deviceInformation: { type: String, trim: true, maxlength: 500 },
    description: { type: String, trim: true, maxlength: 2000 },
    notes: { type: String, trim: true, maxlength: 2000 },
  },
  { _id: false }
);

const evidenceSchema = new Schema(
  {
    evidenceId: { type: String, required: true, unique: true },
    caseId: { type: Schema.Types.ObjectId, ref: 'Case', required: true },
    originalFileName: { type: String, required: true, trim: true, maxlength: 500 },
    fileType: { type: String, enum: ALL_EVIDENCE_TYPES, required: true },
    mimeType: { type: String, required: true },
    fileSize: { type: Number, required: true, min: 0 },

    // Cryptographic integrity — always computed server-side from the actual
    // uploaded file, never trusted from the client. See services/hashService.js.
    sha256Hash: { type: String, required: true, index: true },

    // Envelope encryption metadata: each file gets its own random AES-256 data
    // key, which is itself encrypted (RSA-OAEP) with the platform RSA public
    // key before being stored here. The plaintext data key never touches disk
    // or memory outside of `services/encryptionService.js`.
    encryptionAlgorithm: { type: String, required: true, default: 'aes-256-gcm' },
    encryptionIv: { type: String, required: true, select: false },
    encryptionAuthTag: { type: String, required: true, select: false },
    encryptedDataKey: { type: String, required: true, select: false },

    storagePath: { type: String, required: true, select: false },
    encryptedFilePath: { type: String, required: true, select: false },

    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    currentCustodian: { type: Schema.Types.ObjectId, ref: 'User', required: true },

    status: { type: String, enum: ALL_EVIDENCE_STATUSES, default: EVIDENCE_STATUS.ACTIVE },

    metadata: { type: metadataSchema, default: () => ({}) },

    lastVerifiedAt: { type: Date },
    lastVerificationStatus: { type: String },
  },
  { timestamps: true }
);

evidenceSchema.index({ caseId: 1 });
evidenceSchema.index({ currentCustodian: 1 });
evidenceSchema.index({ status: 1 });
evidenceSchema.index({ fileType: 1 });
evidenceSchema.index({ originalFileName: 'text' });

const Evidence = mongoose.model('Evidence', evidenceSchema);

export default Evidence;
