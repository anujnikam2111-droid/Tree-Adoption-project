import { Router } from 'express';
import { authRateLimiter } from '../middleware/rateLimiter.js';
import { authenticateUser } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { LoginSchema, RefreshSchema, RegisterSchema } from '../schemas/auth.schemas.js';
import { currentUser, login, logout, refresh, register } from '../controllers/auth.controller.js';

const router = Router();
router.post('/register', authRateLimiter, validate(RegisterSchema), register);
router.post('/login', authRateLimiter, validate(LoginSchema), login);
router.post('/refresh', authRateLimiter, validate(RefreshSchema), refresh);
router.post('/logout', authenticateUser, logout);
router.get('/me', authenticateUser, currentUser);
export default router;
