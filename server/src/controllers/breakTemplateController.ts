import { Response, NextFunction } from 'express';
import { breakTemplateService } from '../services/breakTemplateService';
import { AuthRequest } from '../types';

export class BreakTemplateController {
  async getAll(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const templates = await breakTemplateService.getAll(req.userId!);
      res.json(templates);
    } catch (error) {
      next(error);
    }
  }

  async create(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { name, durationMinutes, preferredTime } = req.body;
      const template = await breakTemplateService.create(req.userId!, name, durationMinutes, preferredTime);
      res.status(201).json(template);
    } catch (error) {
      next(error);
    }
  }

  async update(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const id = req.params.id as string;
      const template = await breakTemplateService.update(req.userId!, id, req.body);
      res.json(template);
    } catch (error) {
      next(error);
    }
  }

  async delete(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const id = req.params.id as string;
      const result = await breakTemplateService.delete(req.userId!, id);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }
}

export const breakTemplateController = new BreakTemplateController();