import { Router } from 'express';
import { SourceMetaController } from '../../controllers/source/meta.controller.js';
import { validateSourceMeta } from '../../validators/source/meta.validator.js';

const router = Router();
const controller = new SourceMetaController();

router.get('/', controller.getSourceMeta.bind(controller));
router.post('/', validateSourceMeta, controller.createSourceMeta.bind(controller));

export { router };