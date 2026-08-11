import { Router } from 'express';
import authRoutes from './authRoutes.js';
import userRoutes from './userRoutes.js';
import roleRoutes from './roleRoutes.js';
import caseRoutes from './caseRoutes.js';
import evidenceRoutes from './evidenceRoutes.js';
import auditLogRoutes from './auditLogRoutes.js';
import securityEventRoutes from './securityEventRoutes.js';
import searchRoutes from './searchRoutes.js';
import notificationRoutes from './notificationRoutes.js';
import analyticsRoutes from './analyticsRoutes.js';
import reportRoutes from './reportRoutes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/roles', roleRoutes);
router.use('/cases', caseRoutes);
router.use('/evidence', evidenceRoutes);
router.use('/audit-logs', auditLogRoutes);
router.use('/security-events', securityEventRoutes);
router.use('/search', searchRoutes);
router.use('/notifications', notificationRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/reports', reportRoutes);

export default router;
