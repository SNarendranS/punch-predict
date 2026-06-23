import { Response, NextFunction } from 'express';
import { dailyLogService } from '../services/dailyLogService';
import { AuthRequest } from '../types';

export class DailyLogController {
  async getToday(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const result = await dailyLogService.getToday(req.userId!);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  async save(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { timestamps } = req.body;
      const result = await dailyLogService.saveTimestamps(req.userId!, timestamps);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  async append(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { timestamp } = req.body;
      const result = await dailyLogService.appendTimestamp(req.userId!, timestamp);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  async reset(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const result = await dailyLogService.reset(req.userId!);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }
}

export const dailyLogController = new DailyLogController();