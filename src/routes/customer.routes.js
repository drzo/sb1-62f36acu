import { Router } from 'express';
import { CustomerController } from '../controllers/customer.controller.js';
import { validateCustomer } from '../validators/customer.validator.js';

const router = Router();
const controller = new CustomerController();

router.get('/', controller.list.bind(controller));
router.get('/:id', controller.get.bind(controller));
router.post('/', validateCustomer, controller.create.bind(controller));
router.put('/:id', validateCustomer, controller.update.bind(controller));
router.delete('/:id', controller.delete.bind(controller));

export { router };