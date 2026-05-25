import { Router } from 'express';
import { router as sourceCustomerRoutes } from './customer.routes.js';
import { router as sourceMetaRoutes } from './meta.routes.js';
import { router as sourceOrderRoutes } from './order.routes.js';
import { router as sourceProductRoutes } from './product.routes.js';
import { router as sourceUserRoutes } from './user.routes.js';

const router = Router();

router.use('/customers', sourceCustomerRoutes);
router.use('/meta', sourceMetaRoutes);
router.use('/orders', sourceOrderRoutes);
router.use('/products', sourceProductRoutes);
router.use('/users', sourceUserRoutes);

export { router };