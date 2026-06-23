import mongoose, { Document, Schema } from 'mongoose';

export interface IPreference extends Document {
  userId: mongoose.Types.ObjectId;
  targetHours: number;
  futureBreakScenarios: number[];
  usualDailyBreakMinutes: number;
  theme: 'light' | 'dark' | 'system';
  createdAt: Date;
  updatedAt: Date;
}

const preferenceSchema = new Schema<IPreference>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    targetHours: {
      type: Number,
      default: 8,
      min: 1,
      max: 24,
    },
    futureBreakScenarios: {
      type: [Number],
      default: [0, 30, 60, 90, 120],
    },
    usualDailyBreakMinutes: {
      type: Number,
      default: 80,
    },
    theme: {
      type: String,
      enum: ['light', 'dark', 'system'],
      default: 'system',
    },
  },
  { timestamps: true }
);

export const Preference = mongoose.model<IPreference>('Preference', preferenceSchema);