import { Request } from 'express';

export interface AuthRequest extends Request {
  userId?: string;
}

export interface TimeParseResult {
  hours: number;
  minutes: number;
  seconds: number;
}

export interface WorkSession {
  start: Date;
  end: Date | null;
  durationMs: number;
}

export interface BreakSession {
  start: Date;
  end: Date;
  durationMs: number;
}

export interface DayCalculation {
  workSessions: WorkSession[];
  breakSessions: BreakSession[];
  totalWorkMs: number;
  totalBreakMs: number;
  currentSession: WorkSession | null;
  remainingWorkMs: number;
  completedPercent: number;
}

export interface LeavePrediction {
  targetHours: number;
  futureBreakMinutes: number;
  predictedLeaveTime: Date;
  formattedLeaveTime: string;
  templateName?: string;
}

export interface PredictionMatrix {
  targetHours: number[];
  futureBreakScenarios: number[];
  predictions: LeavePrediction[];
}

export interface JwtPayload {
  userId: string;
  email: string;
}

export interface BreakTemplateInfo {
  _id: string;
  name: string;
  durationMinutes: number;
  preferredTime?: string;
}