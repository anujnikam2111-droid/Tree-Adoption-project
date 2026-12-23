import { z } from 'zod';
import { CONFIG } from '../config/constants.js';
import { FirestoreIdSchema } from './common.schemas.js';

const role = z.enum([
  CONFIG.ROLES.ADOPTER,
  CONFIG.ROLES.NGO,
  CONFIG.ROLES.GOVERNMENT,
  CONFIG.ROLES.ADMIN,
]);

export const AdminUserListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  search: z.string().trim().max(160).optional(),
  role: role.optional(),
}).strict();

export const UpdateUserRoleSchema = z.object({
  role,
  organizationId: FirestoreIdSchema.nullable().optional(),
}).strict();

export const AdminAdoptionListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  search: z.string().trim().max(160).optional(),
  status: z.string().trim().min(1).max(40).optional(),
}).strict();
