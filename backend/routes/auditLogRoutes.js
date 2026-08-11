import { Router } from 'express';
import * as auditLogController from '../controllers/auditLogController.js';
import { validate } from '../middleware/validate.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { PERMISSIONS } from '../utils/constants.js';
import { listAuditLogsQuerySchema } from '../validators/auditLogValidators.js';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  authorize(PERMISSIONS.AUDIT_VIEW),
  validate(listAuditLogsQuerySchema, 'query'),
  auditLogController.listAuditLogs
);

router.get('/verify-chain', authorize(PERMISSIONS.AUDIT_VIEW), auditLogController.getChainIntegrity);

export default router;
