import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller.js';
import { validateAuthToken } from '../validators/auth.validator.js';
import { authLimiter } from '../middleware/rate-limit.middleware.js';

const router = Router();
const controller = new AuthController();

router.post('/token', authLimiter, validateAuthToken, controller.getAuthToken.bind(controller));
router.get('/make_oauth2_authorization_link', authLimiter, controller.getAuthorizeLink.bind(controller));

export { router };