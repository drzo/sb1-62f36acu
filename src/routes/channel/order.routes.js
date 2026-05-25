import { Router } from 'express';
import { ChannelOrderController } from '../../controllers/channel/order.controller.js';
import { validateChannelOrder } from '../../validators/channel/order.validator.js';

const router = Router();
const controller = new ChannelOrderController();

router.get('/', controller.listOrders.bind(controller));
router.get('/:id', controller.getOrder.bind(controller));
router.post('/', validateChannelOrder, controller.createOrder.bind(controller));
router.put('/:id', validateChannelOrder, controller.updateOrder.bind(controller));

export { router };