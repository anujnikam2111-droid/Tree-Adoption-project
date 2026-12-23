import { Router } from 'express';
import { requireRole } from '../middleware/auth.js';
import { getAdoption, getCertificate, listAdoptions } from '../controllers/adoption.controller.js';

const router = Router();
router.get('/certificates/:certificateId', getCertificate);
router.use(requireRole('ADOPTER'));
router.get('/', listAdoptions);
router.get('/:id', getAdoption);
export default router;
