import { z } from 'zod';

export const updatePreferencesSchema = z.object({
  targetHours: z.number().min(1).max(24).optional(),
  futureBreakScenarios: z.array(z.number().min(0)).optional(),
  usualDailyBreakMinutes: z.number().min(0).optional(),
  theme: z.enum(['light', 'dark', 'system']).optional(),
});