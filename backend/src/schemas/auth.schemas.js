import { z } from 'zod';
import { FirestoreIdSchema } from './common.schemas.js';

const email = z.string().trim().email().transform((value) => value.toLowerCase());
const password = z.string().min(12).max(128);

export const RegisterSchema = z.object({
  email,
  password,
  displayName: z.string().trim().min(1).max(160),
  role: z.enum(['ADOPTER', 'NGO', 'GOVERNMENT']).default('ADOPTER'),
  organizationId: FirestoreIdSchema.optional().nullable(),
}).strict();

export const LoginSchema = z.object({
  email,
  password: z.string().min(1).max(128),
}).strict();

export const RefreshSchema = z.object({
  refreshToken: z.string().min(32).max(4096),
}).strict();
