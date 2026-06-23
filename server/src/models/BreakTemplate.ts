import mongoose, { Document, Schema } from 'mongoose';

export interface IBreakTemplate extends Document {
  userId: mongoose.Types.ObjectId;
  name: string;
  durationMinutes: number;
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
  },
  { timestamps: true }
);

export const BreakTemplate = mongoose.model<IBreakTemplate>('BreakTemplate', breakTemplateSchema);