import { Router } from 'express';
import { CartController } from '../controllers/cart.controller.js';
import { validateCart, validateCartItem } from '../validators/cart.validator.js';

const router = Router();
const controller = new CartController();

router.get('/', controller.getCurrentCart.bind(controller));
router.post('/', validateCart, controller.createCart.bind(controller));
router.post('/items', validateCartItem, controller.addCartItem.bind(controller));

export { router };