import { Router } from 'express';
import { ChannelCollectionController } from '../../controllers/channel/collection.controller.js';
import { validateChannelCollection, validateChannelCollect } from '../../validators/channel/collection.validator.js';

const router = Router();
const controller = new ChannelCollectionController();

router.get('/', controller.listCollections.bind(controller));
router.post('/', validateChannelCollection, controller.createCollection.bind(controller));
router.get('/collects', controller.listCollects.bind(controller));
router.post('/collects', validateChannelCollect, controller.createCollect.bind(controller));

export { router };