import { Router } from 'express';
import { router as authRoutes } from './auth.routes.js';
import { router as cartRoutes } from './cart.routes.js';
import { router as productRoutes } from './product.routes.js';
import { router as orderRoutes } from './order.routes.js';
import { router as customerRoutes } from './customer.routes.js';
import { router as channelRoutes } from './channel/index.js';
import { router as exportRoutes } from './export.routes.js';
import { router as fulfillmentRoutes } from './fulfillment/index.js';
import { router as importRoutes } from './import.routes.js';
import { router as sourceRoutes } from './source/index.js';
import { router as systemRoutes } from './system/index.js';
import { router as webhookRoutes } from './webhook/index.js';
import { router as integrationRoutes } from './integrations/index.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/cart', cartRoutes);
router.use('/products', productRoutes);
router.use('/orders', orderRoutes);
router.use('/customers', customerRoutes);
router.use('/channels', channelRoutes);
router.use('/export', exportRoutes);
router.use('/fulfillment', fulfillmentRoutes);
router.use('/import', importRoutes);
router.use('/sources', sourceRoutes);
router.use('/system', systemRoutes);
router.use('/webhooks', webhookRoutes);
router.use('/integrations', integrationRoutes);

export { router };