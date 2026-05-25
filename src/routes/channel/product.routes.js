import { Router } from 'express';
import { ChannelProductController } from '../../controllers/channel/product.controller.js';
import { validateChannelProduct } from '../../validators/channel/product.validator.js';

const router = Router();
const controller = new ChannelProductController();

router.get('/', controller.listProducts.bind(controller));
router.get('/:id', controller.getProduct.bind(controller));
router.post('/', validateChannelProduct, controller.createProduct.bind(controller));
router.put('/:id', validateChannelProduct, controller.updateProduct.bind(controller));

export { router };