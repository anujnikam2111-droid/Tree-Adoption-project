import { z } from 'zod';

export const CreateAdoptionSchema = z.object({
  dedication: z.string().trim().max(500).optional(),
}).strict();
