import { BreakTemplate } from '../models/BreakTemplate';
import { AppError } from '../middlewares/errorHandler';

export class BreakTemplateService {
  async getAll(userId: string) {
    return await BreakTemplate.find({ userId }).sort({ name: 1 });
  }

  async create(userId: string, name: string, durationMinutes: number, preferredTime?: string | null) {
    return await BreakTemplate.create({ userId, name, durationMinutes, preferredTime: preferredTime || undefined });
  }

  async update(userId: string, templateId: string, updates: Partial<{ name: string; durationMinutes: number; preferredTime?: string | null }>) {
    // Map null preferredTime to undefined for removal
    const cleanUpdates: any = { ...updates };
    if (cleanUpdates.preferredTime === null) {
      cleanUpdates.preferredTime = undefined;
    }
    const template = await BreakTemplate.findOneAndUpdate(
      { _id: templateId, userId },
      { $set: cleanUpdates },
      { new: true }
    );
    if (!template) {
      throw new AppError('Break template not found', 404);
    }
    return template;
  }

  async delete(userId: string, templateId: string) {
    const template = await BreakTemplate.findOneAndDelete({ _id: templateId, userId });
    if (!template) {
      throw new AppError('Break template not found', 404);
    }
    return { message: 'Break template deleted' };
  }
}

export const breakTemplateService = new BreakTemplateService();