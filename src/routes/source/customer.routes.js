import { Router } from 'express';
import { SourceCustomerController } from '../../controllers/source/customer.controller.js';
import { validateSourceCustomer } from '../../validators/source/customer.validator.js';

const router = Router();
const controller = new SourceCustomerController();

router.get('/', controller.listCustomers.bind(controller));
router.get('/:id', controller.getCustomer.bind(controller));
router.post('/', validateSourceCustomer, controller.createCustomer.bind(controller));
router.put('/:id', validateSourceCustomer, controller.updateCustomer.bind(controller));

export { router };