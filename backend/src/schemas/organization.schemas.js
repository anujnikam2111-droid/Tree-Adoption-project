import { z } from 'zod';

export const OrganizationListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(160).optional(),
  type: z.enum(['NGO', 'GOVERNMENT', 'PARTNER']).optional(),
  status: z.enum(['ACTIVE', 'SUSPENDED']).optional(),
  verificationStatus: z.enum(['PENDING', 'VERIFIED', 'REJECTED']).optional(),
}).strict();

export const CreateOrganizationSchema = z.object({
  name: z.string().trim().min(1).max(200),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  type: z.enum(['NGO', 'GOVERNMENT', 'PARTNER']),
  description: z.string().trim().max(2000).optional(),
  contactEmail: z.string().email().optional(),
  address: z.string().trim().max(500).optional(),
}).strict();

export const UpdateOrganizationSchema = CreateOrganizationSchema.partial().omit({ slug: true, type: true }).extend({
  status: z.enum(['ACTIVE', 'SUSPENDED']).optional(),
  verificationStatus: z.enum(['PENDING', 'VERIFIED', 'REJECTED']).optional(),
});
