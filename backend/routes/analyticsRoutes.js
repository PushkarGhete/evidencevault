import { Router } from 'express';
import * as analyticsController from '../controllers/analyticsController.js';
import { validate } from '../middleware/validate.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { PERMISSIONS } from '../utils/constants.js';
import { dashboardQuerySchema } from '../validators/analyticsValidators.js';

const router = Router();

router.use(authenticate);
// Gated by CASE_VIEW (held by every role by default, same reasoning as
// Global Search) — every figure returned is still scoped to what the actor
// can actually see, and a couple of platform-wide fields are additionally
// gated inside the service itself (see analyticsService.js).
router.use(authorize(PERMISSIONS.CASE_VIEW));

router.get('/operations', analyticsController.getOperationsDashboard);
router.get('/investigation', analyticsController.getInvestigationDashboard);
router.get('/evidence', validate(dashboardQuerySchema, 'query'), analyticsController.getEvidenceDashboard);
router.get('/trends', validate(dashboardQuerySchema, 'query'), analyticsController.getAnalyticsDashboard);

export default router;
