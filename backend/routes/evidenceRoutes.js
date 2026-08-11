import { Router } from 'express';
import * as evidenceController from '../controllers/evidenceController.js';
import { validate } from '../middleware/validate.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { singleEvidenceFile, handleUploadError } from '../middleware/upload.js';
import { PERMISSIONS } from '../utils/constants.js';
import {
  uploadEvidenceSchema,
  listEvidenceQuerySchema,
  evidenceIdParamSchema,
  transferCustodySchema,
} from '../validators/evidenceValidators.js';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  authorize(PERMISSIONS.EVIDENCE_VIEW),
  validate(listEvidenceQuerySchema, 'query'),
  evidenceController.listEvidence
);

router.post(
  '/',
  authorize(PERMISSIONS.EVIDENCE_UPLOAD),
  singleEvidenceFile,
  handleUploadError,
  validate(uploadEvidenceSchema),
  evidenceController.uploadEvidence
);

router.get(
  '/:id',
  authorize(PERMISSIONS.EVIDENCE_VIEW),
  validate(evidenceIdParamSchema, 'params'),
  evidenceController.getEvidence
);

router.get(
  '/:id/download',
  authorize(PERMISSIONS.EVIDENCE_DOWNLOAD),
  validate(evidenceIdParamSchema, 'params'),
  evidenceController.downloadEvidence
);

router.post(
  '/:id/verify',
  authorize(PERMISSIONS.EVIDENCE_VERIFY),
  validate(evidenceIdParamSchema, 'params'),
  evidenceController.verifyEvidence
);

router.post(
  '/:id/transfer',
  authorize(PERMISSIONS.EVIDENCE_TRANSFER),
  validate(evidenceIdParamSchema, 'params'),
  validate(transferCustodySchema),
  evidenceController.transferCustody
);

router.get(
  '/:id/custody-events',
  authorize(PERMISSIONS.EVIDENCE_VIEW),
  validate(evidenceIdParamSchema, 'params'),
  evidenceController.getEvidenceCustodyEvents
);

export default router;
