import { parseTimeString } from './timeParser';
import {
  WorkSession,
  BreakSession,
  DayCalculation,
  LeavePrediction,
  PredictionMatrix,
} from '../types';

export function calculateDay(timestamps: string[], now: Date = new Date()): DayCalculation {
  const parsedDates: Date[] = [];
  const errors: string[] = [];

  for (const ts of timestamps) {
    const parsed = parseTimeString(ts);
    if (parsed) {
      parsedDates.push(parsed);
    } else {
      errors.push(`Unable to parse: "${ts}"`);
    }
  }

  // Sort chronologically
  parsedDates.sort((a, b) => a.getTime() - b.getTime());

  const workSessions: WorkSession[] = [];
  const breakSessions: BreakSession[] = [];

  // Timestamps alternate: IN, OUT, IN, OUT, ...
  // Even indices (0, 2, 4...) = IN (work start)
  // Odd indices (1, 3, 5...) = OUT (work end / break start)
  for (let i = 0; i < parsedDates.length; i += 2) {
    const start = parsedDates[i];
    const end = i + 1 < parsedDates.length ? parsedDates[i + 1] : null;

    if (end) {
      workSessions.push({
        start,
        end,
        durationMs: end.getTime() - start.getTime(),
      });
    } else {
      // Active session - end is current time
      workSessions.push({
        start,
        end: null,
        durationMs: now.getTime() - start.getTime(),
      });
    }
  }

  // Break sessions are from OUT -> IN (odd to even)
  for (let i = 1; i + 1 < parsedDates.length; i += 2) {
    const start = parsedDates[i];
    const end = parsedDates[i + 1];
    breakSessions.push({
      start,
      end,
      durationMs: end.getTime() - start.getTime(),
    });
  }

  const totalWorkMs = workSessions.reduce((sum, s) => sum + s.durationMs, 0);
  const totalBreakMs = breakSessions.reduce((sum, s) => sum + s.durationMs, 0);
  const currentSession = workSessions.length > 0 && workSessions[workSessions.length - 1].end === null
    ? workSessions[workSessions.length - 1]
    : null;

  const targetMs = 8 * 60 * 60 * 1000; // Default 8 hours
  const remainingWorkMs = Math.max(0, targetMs - totalWorkMs);
  const completedPercent = Math.min(100, Math.round((totalWorkMs / targetMs) * 100));

  return {
    workSessions,
    breakSessions,
    totalWorkMs,
    totalBreakMs,
    currentSession,
    remainingWorkMs,
    completedPercent,
  };
}

export function calculatePredictions(
  timestamps: string[],
  targetHoursList: number[],
  futureBreakScenarios: number[],
  userTargetHours: number = 8,
  now: Date = new Date()
): PredictionMatrix {
  const dayCalc = calculateDay(timestamps, now);
  const predictions: LeavePrediction[] = [];

  for (const targetHours of targetHoursList) {
    const targetMs = targetHours * 60 * 60 * 1000;
    const remainingWorkMs = Math.max(0, targetMs - dayCalc.totalWorkMs);

    for (const breakMinutes of futureBreakScenarios) {
      const breakMs = breakMinutes * 60 * 1000;
      const totalRemainingMs = remainingWorkMs + breakMs;
      const predictedLeaveTime = new Date(now.getTime() + totalRemainingMs);

      predictions.push({
        targetHours,
        futureBreakMinutes: breakMinutes,
        predictedLeaveTime,
        formattedLeaveTime: predictedLeaveTime.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        }),
      });
    }
  }

  return {
    targetHours: targetHoursList,
    futureBreakScenarios,
    predictions,
  };
}

export function calculateCustomPrediction(
  timestamps: string[],
  futureBreakMinutes: number,
  targetHours: number = 8,
  now: Date = new Date()
): LeavePrediction {
  const dayCalc = calculateDay(timestamps, now);
  const targetMs = targetHours * 60 * 60 * 1000;
  const remainingWorkMs = Math.max(0, targetMs - dayCalc.totalWorkMs);
  const breakMs = futureBreakMinutes * 60 * 1000;
  const totalRemainingMs = remainingWorkMs + breakMs;
  const predictedLeaveTime = new Date(now.getTime() + totalRemainingMs);

  return {
    targetHours,
    futureBreakMinutes,
    predictedLeaveTime,
    formattedLeaveTime: predictedLeaveTime.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }),
  };
}

export function getCurrentStatus(timestamps: string[], now: Date = new Date()): 'working' | 'on-break' | 'completed' {
  if (timestamps.length === 0) return 'completed';

  const parsedDates: Date[] = [];
  for (const ts of timestamps) {
    const parsed = parseTimeString(ts);
    if (parsed) parsedDates.push(parsed);
  }

  if (parsedDates.length === 0) return 'completed';

  // If odd number of timestamps, user is currently working
  // If even, user is on break or day is complete
  const lastTimestamp = parsedDates[parsedDates.length - 1];
  const diffHours = (now.getTime() - lastTimestamp.getTime()) / (1000 * 60 * 60);

  if (parsedDates.length % 2 === 1) {
    return 'working';
  }

  // If last break was more than 4 hours ago, likely day completed
  if (diffHours > 4) return 'completed';

  return 'on-break';
}

export function generateInsights(
  timestamps: string[],
  targetHours: number,
  usualBreakMinutes: number,
  futureBreakScenarios: number[],
  now: Date = new Date()
): string[] {
  const dayCalc = calculateDay(timestamps, now);
  const insights: string[] = [];

  const remainingFormatted = Math.round(dayCalc.remainingWorkMs / 60000);
  if (remainingFormatted > 0) {
    const hours = Math.floor(remainingFormatted / 60);
    const mins = remainingFormatted % 60;
    if (hours > 0) {
      insights.push(`You need ${hours}h ${mins}m more to reach ${targetHours} hours.`);
    } else {
      insights.push(`You need ${mins}m more to reach ${targetHours} hours.`);
    }
  }

  insights.push(`You have completed ${dayCalc.completedPercent}% of today's target.`);

  const breakMinutes = Math.round(dayCalc.totalBreakMs / 60000);
  insights.push(`You have taken ${breakMinutes} minutes of breaks today.`);

  // Find the smallest future break scenario
  const smallestBreak = Math.min(...futureBreakScenarios);
  if (smallestBreak >= 0) {
    const pred = calculateCustomPrediction(timestamps, smallestBreak, targetHours, now);
    insights.push(`With ${smallestBreak} more minutes of breaks you can leave at ${pred.formattedLeaveTime}.`);
  }

  if (usualBreakMinutes > 0) {
    const usualPred = calculateCustomPrediction(timestamps, usualBreakMinutes, targetHours, now);
    insights.push(`Based on your usual break pattern of ${usualBreakMinutes} minutes, expected leave time is ${usualPred.formattedLeaveTime}.`);
  }

  return insights;
}

export function formatSessionDuration(start: Date, end: Date | null, now: Date = new Date()): string {
  const endTime = end || now;
  const diffMs = endTime.getTime() - start.getTime();
  const totalSeconds = Math.floor(diffMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const parts: string[] = [];
  if (hours > 0) parts.push(`${hours}h`);
  parts.push(`${minutes}m`);
  parts.push(`${seconds}s`);

  return parts.join(' ');
}