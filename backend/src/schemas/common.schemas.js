import { z } from 'zod';
import { isValidFirestoreId } from '../utils/firestoreId.js';

export const FirestoreIdSchema = z.string().trim().min(1).max(1500)
  .refine(isValidFirestoreId, 'Invalid Firestore document ID.');

export const ResourceIdSchema = z.string().trim().min(1).max(128);

export const PaginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});
