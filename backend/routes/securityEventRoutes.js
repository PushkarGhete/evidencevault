import { Router } from 'express';
import * as securityEventController from '../controllers/securityEventController.js';
import { validate } from '../middleware/validate.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { PERMISSIONS } from '../utils/constants.js';
import {
  listSecurityEventsQuerySchema,
  securityEventIdParamSchema,
  resolveSecurityEventSchema,
} from '../validators/securityEventValidators.js';

const router = Router();

router.use(authenticate);
router.use(authorize(PERMISSIONS.AUDIT_VIEW));

router.get('/dashboard', securityEventController.getSecurityDashboard);

router.get('/', validate(listSecurityEventsQuerySchema, 'query'), securityEventController.listSecurityEvents);

router.patch(
  '/:id/resolve',
  validate(securityEventIdParamSchema, 'params'),
  validate(resolveSecurityEventSchema),
  securityEventController.resolveSecurityEvent
);

export default router;
