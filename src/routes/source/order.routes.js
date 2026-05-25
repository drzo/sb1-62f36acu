import { Router } from 'express';
import { SourceOrderController } from '../../controllers/source/order.controller.js';
import { validateSourceOrder } from '../../validators/source/order.validator.js';

const router = Router();
const controller = new SourceOrderController();

router.get('/', controller.listOrders.bind(controller));
router.get('/:id', controller.getOrder.bind(controller));
router.post('/', validateSourceOrder, controller.createOrder.bind(controller));
router.put('/:id', validateSourceOrder, controller.updateOrder.bind(controller));

export { router };