import { Router } from 'express';
import * as roleController from '../controllers/roleController.js';
import { validate } from '../middleware/validate.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { PERMISSIONS } from '../utils/constants.js';
import { roleNameParamSchema, updateRolePermissionsSchema } from '../validators/roleValidators.js';

const router = Router();

router.use(authenticate);

router.get('/', authorize(PERMISSIONS.USER_EDIT), roleController.listRoles);

router.get('/:name', authorize(PERMISSIONS.USER_EDIT), validate(roleNameParamSchema, 'params'), roleController.getRole);

router.patch(
  '/:name/permissions',
  authorize(PERMISSIONS.ROLE_MANAGE),
  validate(roleNameParamSchema, 'params'),
  validate(updateRolePermissionsSchema),
  roleController.updateRolePermissions
);

export default router;
