import { Router } from 'express';
import * as userController from '../controllers/userController.js';
import { validate } from '../middleware/validate.js';
import { authenticate, authorize, authorizeAny } from '../middleware/auth.js';
import { PERMISSIONS } from '../utils/constants.js';
import {
  createUserSchema,
  updateUserSchema,
  updateUserRoleSchema,
  updateUserStatusSchema,
  updateUserPermissionsSchema,
  listUsersQuerySchema,
  userIdParamSchema,
} from '../validators/userValidators.js';

const router = Router();

router.use(authenticate);

router.get('/', authorize(PERMISSIONS.USER_EDIT), validate(listUsersQuerySchema, 'query'), userController.listUsers);

// Must come before the generic '/:id' route below.
router.get(
  '/assignable',
  authorizeAny(PERMISSIONS.CASE_CREATE, PERMISSIONS.CASE_EDIT),
  userController.listAssignableUsers
);

router.get(
  '/:id',
  authorize(PERMISSIONS.USER_EDIT),
  validate(userIdParamSchema, 'params'),
  userController.getUser
);

router.post('/', authorize(PERMISSIONS.USER_CREATE), validate(createUserSchema), userController.createUser);

router.patch(
  '/:id',
  authorize(PERMISSIONS.USER_EDIT),
  validate(userIdParamSchema, 'params'),
  validate(updateUserSchema),
  userController.updateUser
);

router.patch(
  '/:id/role',
  authorize(PERMISSIONS.USER_EDIT),
  validate(userIdParamSchema, 'params'),
  validate(updateUserRoleSchema),
  userController.updateUserRole
);

router.patch(
  '/:id/status',
  authorize(PERMISSIONS.USER_EDIT),
  validate(userIdParamSchema, 'params'),
  validate(updateUserStatusSchema),
  userController.updateUserStatus
);

router.patch(
  '/:id/permissions',
  authorize(PERMISSIONS.USER_EDIT),
  validate(userIdParamSchema, 'params'),
  validate(updateUserPermissionsSchema),
  userController.updateUserPermissions
);

router.delete(
  '/:id',
  authorize(PERMISSIONS.USER_DELETE),
  validate(userIdParamSchema, 'params'),
  userController.deleteUser
);

export default router;
