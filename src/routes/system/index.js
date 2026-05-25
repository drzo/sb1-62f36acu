import { Router } from 'express';
import { router as notificationRoutes } from './notification.routes.js';
import { router as segmentRoutes } from './segment.routes.js';
import { router as settingRoutes } from './setting.routes.js';
import { router as storageRoutes } from './storage.routes.js';
import { router as taskRoutes } from './task.routes.js';
import { router as workerRoutes } from './worker.routes.js';

const router = Router();

router.use('/notifications', notificationRoutes);
router.use('/segments', segmentRoutes);
router.use('/settings', settingRoutes);
router.use('/storage', storageRoutes);
router.use('/tasks', taskRoutes);
router.use('/worker', workerRoutes);

export { router };