import { Router } from 'express';
import { ProductController } from '../controllers/product.controller.js';
import { validateProduct } from '../validators/product.validator.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';

const router = Router();
const controller = new ProductController();

// Public routes
router.get('/', controller.list.bind(controller));
router.get('/:id', controller.get.bind(controller));

// Protected routes
router.post('/', authenticate, authorize(['products:create']), validateProduct, controller.create.bind(controller));
router.put('/:id', authenticate, authorize(['products:update']), validateProduct, controller.update.bind(controller));
router.delete('/:id', authenticate, authorize(['products:delete']), controller.delete.bind(controller));

export { router };