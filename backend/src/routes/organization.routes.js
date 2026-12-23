import { Router } from 'express';
import { authenticateUser, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { OrganizationListQuerySchema, CreateOrganizationSchema, UpdateOrganizationSchema } from '../schemas/organization.schemas.js';
import { createOrganization, getOrganization, listOrganizations, updateOrganization } from '../controllers/organization.controller.js';

const router = Router();
router.use(authenticateUser);
router.get('/', requireRole('NGO', 'GOVERNMENT'), validate(OrganizationListQuerySchema, 'query'), listOrganizations);
router.get('/:id', requireRole('NGO', 'GOVERNMENT'), getOrganization);
router.post('/', requireRole('GOVERNMENT'), validate(CreateOrganizationSchema), createOrganization);
router.patch('/:id', requireRole('NGO', 'GOVERNMENT'), validate(UpdateOrganizationSchema), updateOrganization);
export default router;
