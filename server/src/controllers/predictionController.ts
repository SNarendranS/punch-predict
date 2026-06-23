import { Response, NextFunction } from 'express';
import { predictionService } from '../services/predictionService';
import { AuthRequest } from '../types';

export class PredictionController {
  async calculate(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const result = await predictionService.getPredictions(req.userId!);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  async custom(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { futureBreakMinutes, targetHours } = req.body;
      const result = await predictionService.calculateCustom(req.userId!, futureBreakMinutes, targetHours);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }
}

export const predictionController = new PredictionController();