import { Router } from 'express';
import * as notificationController from '../controllers/notificationController.js';
import { validate } from '../middleware/validate.js';
import { authenticate } from '../middleware/auth.js';
import { listNotificationsQuerySchema, notificationIdParamSchema } from '../validators/notificationValidators.js';

const router = Router();

// No extra permission gate — notifications are inherently self-scoped
// (every handler below only ever reads/writes req.user's own records), so
// any authenticated user can access their own notification feed.
router.use(authenticate);

router.get('/', validate(listNotificationsQuerySchema, 'query'), notificationController.listNotifications);

router.get('/unread-count', notificationController.getUnreadCount);

router.patch('/read-all', notificationController.markAllAsRead);

router.patch('/:id/read', validate(notificationIdParamSchema, 'params'), notificationController.markAsRead);

export default router;
