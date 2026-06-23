import { parseTimeString } from './timeParser';
import {
  WorkSession,
  BreakSession,
  DayCalculation,
  LeavePrediction,
  PredictionMatrix,
  BreakTemplateInfo,
} from '../types';

export function calculateDay(timestamps: string[], now: Date = new Date()): DayCalculation {
  const parsedDates: Date[] = [];

  for (const ts of timestamps) {
    const parsed = parseTimeString(ts);
    if (parsed) {
      parsedDates.push(parsed);
    }
  }

  // Sort chronologically
  parsedDates.sort((a, b) => a.getTime() - b.getTime());

  const workSessions: WorkSession[] = [];
  const breakSessions: BreakSession[] = [];

  // Timestamps alternate: IN, OUT, IN, OUT, ...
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

  const targetMs = 8 * 60 * 60 * 1000;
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
  now: Date = new Date(),
  templates: BreakTemplateInfo[] = []
): PredictionMatrix {
  const dayCalc = calculateDay(timestamps, now);
  const predictions: LeavePrediction[] = [];

  // Merge template durations into futureBreakScenarios if not already present
  const templateDurations = templates.map(t => t.durationMinutes);
  const allScenarios = [...new Set([...futureBreakScenarios, ...templateDurations])].sort((a, b) => a - b);

  for (const targetHours of targetHoursList) {
    const targetMs = targetHours * 60 * 60 * 1000;
    const remainingWorkMs = Math.max(0, targetMs - dayCalc.totalWorkMs);

    for (const breakMinutes of allScenarios) {
      const breakMs = breakMinutes * 60 * 1000;
      const totalRemainingMs = remainingWorkMs + breakMs;
      const predictedLeaveTime = new Date(now.getTime() + totalRemainingMs);

      // Find if this duration matches a template
      const matchingTemplate = templates.find(t => t.durationMinutes === breakMinutes);

      predictions.push({
        targetHours,
        futureBreakMinutes: breakMinutes,
        predictedLeaveTime: predictedLeaveTime,
        formattedLeaveTime: predictedLeaveTime.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        }),
        templateName: matchingTemplate?.name,
      });
    }
  }

  return {
    targetHours: targetHoursList,
    futureBreakScenarios: allScenarios,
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

  const lastTimestamp = parsedDates[parsedDates.length - 1];
  const diffHours = (now.getTime() - lastTimestamp.getTime()) / (1000 * 60 * 60);

  if (parsedDates.length % 2 === 1) {
    return 'working';
  }

  if (diffHours > 4) return 'completed';

  return 'on-break';
}

/**
 * Detect missed breaks based on templates with preferredTime.
 * A break is "missed" if:
 * - The template has a preferredTime
 * - That time has passed today
 * - The user hasn't taken a break whose start time is within 60 minutes of the preferred time
 */
export function detectMissedBreaks(
  timestamps: string[],
  templates: BreakTemplateInfo[],
  now: Date = new Date()
): { template: BreakTemplateInfo; preferredTime: string }[] {
  if (!templates?.length) return [];

  const parsedDates: Date[] = [];
  for (const ts of timestamps) {
    const parsed = parseTimeString(ts);
    if (parsed) parsedDates.push(parsed);
  }

  const missed: { template: BreakTemplateInfo; preferredTime: string }[] = [];

  for (const template of templates) {
    if (!template.preferredTime) continue;

    // Parse preferredTime into today's date
    const [hours, minutes] = template.preferredTime.split(':').map(Number);
    const preferredDate = new Date(now);
    preferredDate.setHours(hours, minutes, 0, 0);

    // Skip if preferred time hasn't happened yet
    if (preferredDate > now) continue;

    // Check if any break session (odd→even pairs) started near the preferred time
    // A break starts at odd indices
    let breakTaken = false;
    for (let i = 1; i < parsedDates.length; i += 2) {
      const breakStart = parsedDates[i];
      const diffMs = Math.abs(breakStart.getTime() - preferredDate.getTime());
      const diffMinutes = diffMs / (1000 * 60);
      if (diffMinutes <= 60) {
        breakTaken = true;
        break;
      }
    }

    // Also check if a break was taken before the preferred time and ended near it
    // This covers the case where someone started break at 1:55 PM vs preferred 2:00 PM
    if (!breakTaken) {
      for (let i = 1; i < parsedDates.length; i += 2) {
        const breakStart = parsedDates[i];
        const breakEnd = parsedDates[i + 1];
        if (breakEnd) {
          const diffMs = Math.abs(breakEnd.getTime() - preferredDate.getTime());
          const diffMinutes = diffMs / (1000 * 60);
          if (diffMinutes <= 60) {
            breakTaken = true;
            break;
          }
        }
      }
    }

    if (!breakTaken) {
      missed.push({ template, preferredTime: template.preferredTime });
    }
  }

  return missed;
}

export function generateInsights(
  timestamps: string[],
  targetHours: number,
  usualBreakMinutes: number,
  futureBreakScenarios: number[],
  now: Date = new Date(),
  templates: BreakTemplateInfo[] = []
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

  // Template-based insights: predictions using templates
  if (templates?.length > 0) {
    for (const template of templates) {
      const pred = calculateCustomPrediction(timestamps, template.durationMinutes, targetHours, now);
      insights.push(`If you take ${template.name} (${template.durationMinutes} min), you can leave at ${pred.formattedLeaveTime}.`);
    }

    // Missed break detection
    const missedBreaks = detectMissedBreaks(timestamps, templates, now);
    for (const missed of missedBreaks) {
      const timeFormatted = new Date(now);
      const [h, m] = missed.preferredTime.split(':').map(Number);
      timeFormatted.setHours(h, m, 0, 0);
      const time12h = timeFormatted.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
      insights.push(`You haven't taken your ${missed.template.name} break yet (usual time at ${time12h}).`);
    }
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