import { z } from 'zod';

const healthStatuses = ['healthy', 'moderate_stress', 'monitoring', 'diseased'];

const dateOnly = z.string().trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must use YYYY-MM-DD format.')
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  }, 'Date is invalid.');

const photo = z.string()
  .max(400000, 'Photo must be 300 KB or smaller.')
  .refine(
    (value) => value === '' || /^data:image\/(?:png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/.test(value),
    'Photo must be a PNG, JPEG, or WebP image.',
  );

const fields = {
  date: dateOnly,
  height: z.coerce.number().finite().min(0.1).max(120),
  dbh: z.coerce.number().finite().min(0.5).max(500),
  healthStatus: z.enum(healthStatuses),
  notes: z.string().trim().min(10).max(2000),
  photo: photo.optional(),
};

export const CreateGrowthUpdateSchema = z.object(fields).strict();

export const UpdateGrowthUpdateSchema = z.object({
  date: fields.date.optional(),
  height: fields.height.optional(),
  dbh: fields.dbh.optional(),
  healthStatus: fields.healthStatus.optional(),
  notes: fields.notes.optional(),
  photo: fields.photo,
}).strict().refine((value) => Object.keys(value).length > 0, {
  message: 'At least one field must be provided.',
});
