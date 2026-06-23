import { z } from 'zod';

export const createBreakTemplateSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  durationMinutes: z.number().min(1, 'Duration must be at least 1 minute'),
  preferredTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Must be in HH:mm format').optional().nullable(),
});

export const updateBreakTemplateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  durationMinutes: z.number().min(1).optional(),
  preferredTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Must be in HH:mm format').optional().nullable(),
});
