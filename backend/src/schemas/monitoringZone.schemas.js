import { z } from 'zod';
import { FirestoreIdSchema } from './common.schemas.js';

const coordinates = z.tuple([z.number().finite(), z.number().finite()])
  .refine(([longitude]) => longitude >= -180 && longitude <= 180, 'Longitude is invalid')
  .refine(([, latitude]) => latitude >= -90 && latitude <= 90, 'Latitude is invalid');

export const ZoneListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  search: z.string().trim().max(160).optional(),
  status: z.enum(['NO_DEVICE', 'ONLINE', 'STALE', 'OFFLINE']).optional(),
  organizationId: FirestoreIdSchema.optional(),
}).strict();

export const CreateMonitoringZoneSchema = z.object({
  zoneCode: z.string().trim().min(2).max(80),
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().max(2000).optional(),
  organizationId: FirestoreIdSchema.optional(),
  centerLocation: z.string().trim().max(300).optional(),
  coordinates: coordinates.optional(),
  radiusMeters: z.number().finite().positive().max(100000).optional(),
  expectedReportingInterval: z.number().int().positive().max(86400).optional(),
}).strict();

export const UpdateMonitoringZoneSchema = CreateMonitoringZoneSchema.partial().omit({ organizationId: true, zoneCode: true });
export const ZoneTreeMembershipSchema = z.object({ treeIds: z.array(FirestoreIdSchema).min(1).max(500) }).strict();
export const AssignZoneDeviceSchema = z.object({ deviceId: z.string().trim().min(1).max(120) }).strict();
