import { Router } from 'express';
import * as searchController from '../controllers/searchController.js';
import { validate } from '../middleware/validate.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { PERMISSIONS } from '../utils/constants.js';
import { globalSearchQuerySchema } from '../validators/searchValidators.js';

const router = Router();

router.use(authenticate);

router.get('/', authorize(PERMISSIONS.CASE_VIEW), validate(globalSearchQuerySchema, 'query'), searchController.globalSearch);

export default router;
