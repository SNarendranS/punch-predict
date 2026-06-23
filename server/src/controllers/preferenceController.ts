import { Response, NextFunction } from 'express';
import { preferenceService } from '../services/preferenceService';
import { AuthRequest } from '../types';

export class PreferenceController {
  async get(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const preferences = await preferenceService.getPreferences(req.userId!);
      res.json(preferences);
    } catch (error) {
      next(error);
    }
  }

  async update(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const preferences = await preferenceService.updatePreferences(req.userId!, req.body);
      res.json(preferences);
    } catch (error) {
      next(error);
    }
  }
}

export const preferenceController = new PreferenceController();