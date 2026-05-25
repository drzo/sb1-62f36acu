import { Router } from 'express';
import { router as channelCollectionRoutes } from './collection.routes.js';
import { router as channelCustomerRoutes } from './customer.routes.js';
import { router as channelOrderRoutes } from './order.routes.js';
import { router as channelProductRoutes } from './product.routes.js';
import { router as channelSourceRoutes } from './source.routes.js';
import { router as channelUserRoutes } from './user.routes.js';
import { router as channelWebhookRoutes } from './webhook.routes.js';

const router = Router();

router.use('/collections', channelCollectionRoutes);
router.use('/customers', channelCustomerRoutes);
router.use('/orders', channelOrderRoutes);
router.use('/products', channelProductRoutes);
router.use('/sources', channelSourceRoutes);
router.use('/users', channelUserRoutes);
router.use('/webhooks', channelWebhookRoutes);

export { router };