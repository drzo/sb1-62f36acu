import { Router } from 'express';
import { ChannelUserController } from '../../controllers/channel/user.controller.js';
import { validateChannelUser } from '../../validators/channel/user.validator.js';

const router = Router();
const controller = new ChannelUserController();

router.get('/', controller.listUsers.bind(controller));
router.post('/', validateChannelUser, controller.createUser.bind(controller));

export { router };