import { Router } from 'express';
import * as caseController from '../controllers/caseController.js';
import * as reportController from '../controllers/reportController.js';
import { validate } from '../middleware/validate.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { PERMISSIONS } from '../utils/constants.js';
import {
  createCaseSchema,
  updateCaseSchema,
  updateCaseStatusSchema,
  updateCaseInvestigatorsSchema,
  listCasesQuerySchema,
  caseIdParamSchema,
} from '../validators/caseValidators.js';
import { caseAuditLogsQuerySchema } from '../validators/auditLogValidators.js';
import { generateReportSchema } from '../validators/reportValidators.js';

const router = Router();

router.use(authenticate);

router.get('/', authorize(PERMISSIONS.CASE_VIEW), validate(listCasesQuerySchema, 'query'), caseController.listCases);

router.post('/', authorize(PERMISSIONS.CASE_CREATE), validate(createCaseSchema), caseController.createCase);

router.get(
  '/:id',
  authorize(PERMISSIONS.CASE_VIEW),
  validate(caseIdParamSchema, 'params'),
  caseController.getCase
);

router.patch(
  '/:id',
  authorize(PERMISSIONS.CASE_EDIT),
  validate(caseIdParamSchema, 'params'),
  validate(updateCaseSchema),
  caseController.updateCase
);

router.patch(
  '/:id/status',
  authorize(PERMISSIONS.CASE_EDIT),
  validate(caseIdParamSchema, 'params'),
  validate(updateCaseStatusSchema),
  caseController.updateCaseStatus
);

router.patch(
  '/:id/investigators',
  authorize(PERMISSIONS.CASE_EDIT),
  validate(caseIdParamSchema, 'params'),
  validate(updateCaseInvestigatorsSchema),
  caseController.updateCaseInvestigators
);

router.delete(
  '/:id',
  authorize(PERMISSIONS.CASE_DELETE),
  validate(caseIdParamSchema, 'params'),
  caseController.deleteCase
);

router.get(
  '/:id/custody-events',
  authorize(PERMISSIONS.CASE_VIEW),
  validate(caseIdParamSchema, 'params'),
  caseController.getCaseCustodyEvents
);

router.get(
  '/:id/audit-logs',
  authorize(PERMISSIONS.CASE_VIEW),
  validate(caseIdParamSchema, 'params'),
  validate(caseAuditLogsQuerySchema, 'query'),
  caseController.getCaseAuditLogs
);

router.get(
  '/:id/reports',
  authorize(PERMISSIONS.REPORT_VIEW),
  validate(caseIdParamSchema, 'params'),
  reportController.listReports
);

router.post(
  '/:id/reports',
  authorize(PERMISSIONS.REPORT_CREATE),
  validate(caseIdParamSchema, 'params'),
  validate(generateReportSchema),
  reportController.generateReport
);

export default router;
