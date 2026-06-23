import { DailyLog } from '../models/DailyLog';
import { Preference } from '../models/Preference';
import { BreakTemplate } from '../models/BreakTemplate';
import { AppError } from '../middlewares/errorHandler';
import { getTodayDateString } from '../utils/timeParser';
import {
  calculateDay,
  calculatePredictions,
  calculateCustomPrediction,
  getCurrentStatus,
  generateInsights,
} from '../utils/calculations';

export class DailyLogService {
  async getToday(userId: string) {
    const today = getTodayDateString();
    let log = await DailyLog.findOne({ userId, date: today });

    if (!log) {
      log = await DailyLog.create({ userId, date: today, timestamps: [] });
    }

    const preferences = await Preference.findOne({ userId });
    const targetHours = preferences?.targetHours || 8;
    const futureBreakScenarios = preferences?.futureBreakScenarios || [0, 30, 60, 90, 120];
    const usualBreakMinutes = preferences?.usualDailyBreakMinutes || 80;

    // Fetch break templates for calculations
    const templates = await BreakTemplate.find({ userId }).sort({ name: 1 });
    const templatesJson = templates.map(t => ({
      _id: t._id.toString(),
      name: t.name,
      durationMinutes: t.durationMinutes,
      preferredTime: t.preferredTime,
    }));

    const now = new Date();
    const calculations = calculateDay(log.timestamps, now);
    const status = getCurrentStatus(log.timestamps, now);
    const insights = generateInsights(
      log.timestamps,
      targetHours,
      usualBreakMinutes,
      futureBreakScenarios,
      now,
      templatesJson
    );

    // Generate prediction matrix for 7h, 8h, 9h with template-aware scenarios
    const predictionMatrix = calculatePredictions(
      log.timestamps,
      [7, 8, 9],
      futureBreakScenarios,
      targetHours,
      now,
      templatesJson
    );

    // Generate custom predictions
    const customPredictions = futureBreakScenarios.map(breakMin =>
      calculateCustomPrediction(log.timestamps, breakMin, targetHours, now)
    );

    return {
      date: today,
      timestamps: log.timestamps,
      status,
      calculations,
      predictionMatrix,
      customPredictions,
      insights,
      preferences: {
        targetHours,
        futureBreakScenarios,
        usualBreakMinutes,
      },
      templates: templatesJson,
    };
  }

  async saveTimestamps(userId: string, timestamps: string[]) {
    const today = getTodayDateString();
    const log = await DailyLog.findOneAndUpdate(
      { userId, date: today },
      { $set: { timestamps } },
      { upsert: true, new: true }
    );
    return await this.getToday(userId);
  }

  async appendTimestamp(userId: string, timestamp: string) {
    const today = getTodayDateString();
    const log = await DailyLog.findOne({ userId, date: today });

    let updatedLog: any;
    if (log) {
      log.timestamps.push(timestamp);
      updatedLog = await log.save();
    } else {
      updatedLog = await DailyLog.create({ userId, date: today, timestamps: [timestamp] });
    }

    return await this.getToday(userId);
  }

  async reset(userId: string) {
    const today = getTodayDateString();
    await DailyLog.findOneAndUpdate(
      { userId, date: today },
      { $set: { timestamps: [] } },
      { upsert: true }
    );
    return await this.getToday(userId);
  }

  async deleteLog(logId: string, userId: string) {
    const log = await DailyLog.findOneAndDelete({ _id: logId, userId });
    if (!log) {
      throw new AppError('Log not found', 404);
    }
    return { message: 'Log deleted' };
  }
}

export const dailyLogService = new DailyLogService();