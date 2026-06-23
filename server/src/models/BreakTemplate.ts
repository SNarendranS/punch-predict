import mongoose, { Document, Schema } from 'mongoose';

export interface IBreakTemplate extends Document {
  userId: mongoose.Types.ObjectId;
  name: string;
  durationMinutes: number;
  preferredTime?: string; // HH:mm format, e.g. "14:00"
  createdAt: Date;
  updatedAt: Date;
}

const breakTemplateSchema = new Schema<IBreakTemplate>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    durationMinutes: {
      type: Number,
      required: true,
      min: 1,
    },
    preferredTime: {
      type: String,
      required: false,
      match: /^([01]\d|2[0-3]):([0-5]\d)$/, // HH:mm format validation
    },
  },
  { timestamps: true }
);

export const BreakTemplate = mongoose.model<IBreakTemplate>('BreakTemplate', breakTemplateSchema);