import { Preference } from '../models/Preference';
import { DailyLog } from '../models/DailyLog';
import { BreakTemplate } from '../models/BreakTemplate';
import { getTodayDateString } from '../utils/timeParser';
import {
  calculatePredictions,
  calculateCustomPrediction,
  generateInsights,
} from '../utils/calculations';

export class PredictionService {
  async getPredictions(userId: string) {
    const today = getTodayDateString();
    const log = await DailyLog.findOne({ userId, date: today });
    const preferences = await Preference.findOne({ userId });

    const timestamps = log?.timestamps || [];
    const targetHours = preferences?.targetHours || 8;
    const futureBreakScenarios = preferences?.futureBreakScenarios || [0, 30, 60, 90, 120];
    const usualBreakMinutes = preferences?.usualDailyBreakMinutes || 80;

    // Fetch break templates
    const templates = await BreakTemplate.find({ userId }).sort({ name: 1 });
    const templatesJson = templates.map(t => ({
      _id: t._id.toString(),
      name: t.name,
      durationMinutes: t.durationMinutes,
      preferredTime: t.preferredTime,
    }));

    const now = new Date();

    const predictionMatrix = calculatePredictions(
      timestamps,
      [7, 8, 9],
      futureBreakScenarios,
      targetHours,
      now,
      templatesJson
    );

    const customPredictions = futureBreakScenarios.map(breakMin =>
      calculateCustomPrediction(timestamps, breakMin, targetHours, now)
    );

    const insights = generateInsights(
      timestamps,
      targetHours,
      usualBreakMinutes,
      futureBreakScenarios,
      now,
      templatesJson
    );

    return {
      predictionMatrix,
      customPredictions,
      insights,
      targetHours,
      futureBreakScenarios,
      templates: templatesJson,
    };
  }

  async calculateCustom(userId: string, futureBreakMinutes: number, targetHours?: number) {
    const today = getTodayDateString();
    const log = await DailyLog.findOne({ userId, date: today });
    const preferences = await Preference.findOne({ userId });

    const timestamps = log?.timestamps || [];
    const hours = targetHours || preferences?.targetHours || 8;
    const now = new Date();

    const prediction = calculateCustomPrediction(timestamps, futureBreakMinutes, hours, now);
    return prediction;
  }
}

export const predictionService = new PredictionService();