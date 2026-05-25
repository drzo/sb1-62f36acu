import { Router } from 'express';
import { ChannelSourceController } from '../../controllers/channel/source.controller.js';
import { validateChannelSource } from '../../validators/channel/source.validator.js';

const router = Router();
const controller = new ChannelSourceController();

router.get('/', controller.listSources.bind(controller));
router.post('/', validateChannelSource, controller.createSource.bind(controller));

export { router };