import { Preference } from '../models/Preference';
import { AppError } from '../middlewares/errorHandler';

export class PreferenceService {
  async getPreferences(userId: string) {
    const preferences = await Preference.findOne({ userId });
    if (!preferences) {
      return await Preference.create({ userId });
    }
    return preferences;
  }

  async updatePreferences(userId: string, updates: Partial<{
    targetHours: number;
    futureBreakScenarios: number[];
    usualDailyBreakMinutes: number;
    theme: 'light' | 'dark' | 'system';
  }>) {
    const preferences = await Preference.findOneAndUpdate(
      { userId },
      { $set: updates },
      { new: true, upsert: true }
    );
    return preferences;
  }
}

export const preferenceService = new PreferenceService();