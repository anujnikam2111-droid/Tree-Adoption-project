import { z } from 'zod';
import { FirestoreIdSchema } from './common.schemas.js';

const coordinates = z.tuple([z.number().finite(), z.number().finite()])
  .refine(([longitude]) => longitude >= -180 && longitude <= 180, 'Longitude is invalid')
  .refine(([, latitude]) => latitude >= -90 && latitude <= 90, 'Latitude is invalid');

export const TreeListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(160).optional(),
  speciesId: z.string().trim().max(100).optional(),
  organizationId: FirestoreIdSchema.optional(),
  status: z.enum(['AVAILABLE', 'ADOPTED', 'MAINTENANCE', 'REMOVED', 'INACTIVE']).optional(),
  adoptionStatus: z.enum(['AVAILABLE', 'RESERVED', 'ADOPTED']).optional(),
  verificationStatus: z.enum(['PENDING', 'VERIFIED', 'REJECTED']).optional(),
  monitoringZoneId: FirestoreIdSchema.optional(),
  sort: z.enum(['newest', 'oldest', 'species']).default('newest'),
}).strict();

export const CreateTreeSchema = z.object({
  treeCode: z.string().trim().min(1).max(80),
  speciesId: z.string().trim().min(1).max(100),
  speciesName: z.string().trim().min(1).max(160),
  plantationDate: z.coerce.date().optional(),
  location: z.object({ coordinates }).optional(),
  organizationId: FirestoreIdSchema.optional(),
  activeMonitoringZoneId: FirestoreIdSchema.nullable().optional(),
  status: z.enum(['AVAILABLE', 'ADOPTED', 'MAINTENANCE', 'REMOVED', 'INACTIVE']).optional(),
  adoptionStatus: z.enum(['AVAILABLE', 'RESERVED', 'ADOPTED']).optional(),
}).strict();

export const UpdateTreeSchema = CreateTreeSchema.partial().omit({ organizationId: true, treeCode: true });
