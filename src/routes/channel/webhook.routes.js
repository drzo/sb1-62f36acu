import { Router } from 'express';
import { ChannelWebhookController } from '../../controllers/channel/webhook.controller.js';
import { validateChannelWebhook } from '../../validators/channel/webhook.validator.js';

const router = Router();
const controller = new ChannelWebhookController();

router.get('/', controller.listWebhooks.bind(controller));
router.post('/', validateChannelWebhook, controller.createWebhook.bind(controller));

export { router };