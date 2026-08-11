import { Router } from 'express';
import * as reportController from '../controllers/reportController.js';
import { validate } from '../middleware/validate.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { PERMISSIONS } from '../utils/constants.js';
import { reportIdParamSchema } from '../validators/reportValidators.js';

const router = Router();

router.use(authenticate);

// Downloading the actual file content is gated by REPORT_EXPORT — a
// narrower, admin-by-default permission than REPORT_VIEW (which only lets
// you see that a report exists), matching the granular permission set from
// the spec (REPORT_CREATE / REPORT_VIEW / REPORT_EXPORT are distinct).
router.get(
  '/:id/download',
  authorize(PERMISSIONS.REPORT_EXPORT),
  validate(reportIdParamSchema, 'params'),
  reportController.downloadReport
);

export default router;
