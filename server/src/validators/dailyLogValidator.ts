import { z } from 'zod';

export const saveLogSchema = z.object({
  timestamps: z.array(z.string()),
});

export const appendTimestampSchema = z.object({
  timestamp: z.string().min(1, 'Timestamp is required'),
});