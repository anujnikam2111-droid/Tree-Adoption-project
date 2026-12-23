import { Router } from 'express';
import { requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { CONFIG } from '../config/constants.js';
import {
  AdminAdoptionListQuerySchema,
  AdminUserListQuerySchema,
  UpdateUserRoleSchema,
} from '../schemas/admin.schemas.js';
import {
  impact,
  listAdoptions,
  listOrganizations,
  listUsers,
  overview,
  updateUserRole,
} from '../controllers/admin.controller.js';

const router = Router();

router.use(requireRole(CONFIG.ROLES.ADMIN));
router.get('/overview', overview);
router.get('/impact', impact);
router.get('/users', validate(AdminUserListQuerySchema, 'query'), listUsers);
router.patch('/users/:userId/role', validate(UpdateUserRoleSchema), updateUserRole);
router.get('/organizations', listOrganizations);
router.get('/adoptions', validate(AdminAdoptionListQuerySchema, 'query'), listAdoptions);

export default router;
