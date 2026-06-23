import { z } from 'zod';

export const createBreakTemplateSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  durationMinutes: z.number().min(1, 'Duration must be at least 1 minute'),
});

export const updateBreakTemplateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  durationMinutes: z.number().min(1).optional(),
});