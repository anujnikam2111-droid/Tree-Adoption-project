import { z } from 'zod';

// Telemetry payload submitted by physical ESP32 station
export const TelemetryPayloadSchema = z.object({
  deviceId: z.string().trim().min(1, 'deviceId is required').max(120),
  payloadId: z.string().trim().min(1).max(160).optional(),
  idempotencyKey: z.string().trim().min(1).max(160).optional(),
  // ISO-8601 with a timezone offset (e.g. +05:30) or UTC Z.
  timestamp: z.string().datetime({ offset: true, message: 'Sensor timestamp must be an ISO-8601 string with a timezone offset' }),
  // Optional legacy metric: stations without an oxygen sensor must not be forced to send one.
  oxygen: z.object({
    value: z.number().finite(),
    unit: z.string().trim().min(1).max(32),
  }).strict().optional(),
  airQuality: z.object({
    value: z.number().finite().nonnegative(),
    metric: z.string().trim().min(1).max(64),
    unit: z.string().trim().min(1).max(32),
  }).strict(),
  temperature: z.object({
    value: z.number().finite(),
    unit: z.string().trim().min(1).max(32),
    metric: z.string().trim().min(1).max(64).optional(),
  }).strict().optional(),
  humidity: z.object({
    value: z.number().finite(),
    unit: z.string().trim().min(1).max(32),
    metric: z.string().trim().min(1).max(64).optional(),
  }).strict().optional(),
  firmwareVersion: z.string().trim().max(80).optional(),
}).strict().refine((payload) => Boolean(payload.payloadId || payload.idempotencyKey), {
  message: 'payloadId or idempotencyKey is required for idempotent ingestion',
  path: ['payloadId'],
});

// Create Monitoring Zone schema
export const CreateZoneSchema = z.object({
  zoneCode: z.string().min(2, 'Zone code is required (e.g. ZONE-01)'),
  name: z.string().min(2, 'Zone name is required'),
  description: z.string().optional().default(''),
  organizationId: z.string().optional().default('org-ngo-01'),
  centerLocation: z.string().min(2, 'Center location is required'),
  coordinates: z.array(z.number()).length(2).optional().default([21.9497, 89.1833]),
  radiusMeters: z.number().positive().optional().default(250),
  expectedIntervalSeconds: z.number().int().positive().optional().default(60),
});

// Update Zone schema
export const UpdateZoneSchema = CreateZoneSchema.partial();

// Register ESP32 Device schema
export const RegisterDeviceSchema = z.object({
  deviceId: z.string().min(2, 'Device ID is required (e.g. ESP32-001)'),
  name: z.string().trim().min(1).max(120).optional(),
  organizationId: z.string().optional().default('org-ngo-01'),
  monitoringZoneId: z.string().nullable().optional(),
  expectedIntervalSeconds: z.number().int().positive().optional().default(60),
  firmwareVersion: z.string().optional().default('1.0.0'),
});

// Assign Device to Zone schema
export const AssignDeviceSchema = z.object({
  monitoringZoneId: z.string().min(1, 'monitoringZoneId is required'),
});

// Add Trees to Zone schema
export const AddTreesToZoneSchema = z.object({
  treeIds: z.array(z.string()).min(1, 'At least one treeId is required'),
});
