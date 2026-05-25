import { Router } from 'express';
import { router as bigcommerceRoutes } from './bigcommerce.routes.js';
import { router as magentoRoutes } from './magento.routes.js';
import { router as shopifyRoutes } from './shopify.routes.js';
import { router as woocommerceRoutes } from './woocommerce.routes.js';
import { router as xeroRoutes } from './xero.routes.js';
import { router as ymmRoutes } from './ymm.routes.js';

const router = Router();

router.use('/bigcommerce', bigcommerceRoutes);
router.use('/magento', magentoRoutes);
router.use('/shopify', shopifyRoutes);
router.use('/woocommerce', woocommerceRoutes);
router.use('/xero', xeroRoutes);
router.use('/ymm', ymmRoutes);

export { router };