import { Router } from 'express';
import { OrderController } from '../controllers/order.controller.js';
import { validateOrder } from '../validators/order.validator.js';

const router = Router();
const controller = new OrderController();

router.get('/', controller.list.bind(controller));
router.get('/:id', controller.get.bind(controller));
router.post('/', validateOrder, controller.create.bind(controller));
router.put('/:id', validateOrder, controller.update.bind(controller));
router.delete('/:id', controller.delete.bind(controller));

export { router };