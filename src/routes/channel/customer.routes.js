import { Router } from 'express';
import { ChannelCustomerController } from '../../controllers/channel/customer.controller.js';
import { validateChannelCustomer } from '../../validators/channel/customer.validator.js';

const router = Router();
const controller = new ChannelCustomerController();

router.get('/', controller.listCustomers.bind(controller));
router.post('/', validateChannelCustomer, controller.createCustomer.bind(controller));

export { router };