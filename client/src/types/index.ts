export interface User {
  id: string;
  name: string;
  email: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface WorkSession {
  start: string;
  end: string | null;
  durationMs: number;
}

export interface BreakSession {
  start: string;
  end: string;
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
  predictedLeaveTime: string;
  formattedLeaveTime: string;
  templateName?: string;
}

export interface PredictionMatrix {
  targetHours: number[];
  futureBreakScenarios: number[];
  predictions: LeavePrediction[];
}

export interface DailyLogResponse {
  date: string;
  timestamps: string[];
  status: 'working' | 'on-break' | 'completed';
  calculations: DayCalculation;
  predictionMatrix: PredictionMatrix;
  customPredictions: LeavePrediction[];
  insights: string[];
  preferences: {
    targetHours: number;
    futureBreakScenarios: number[];
    usualBreakMinutes: number;
  };
  templates: BreakTemplate[];
}

export interface BreakTemplate {
  _id: string;
  name: string;
  durationMinutes: number;
  preferredTime?: string;
}

export interface Preferences {
  targetHours: number;
  futureBreakScenarios: number[];
  usualDailyBreakMinutes: number;
  theme: 'light' | 'dark' | 'system';
}