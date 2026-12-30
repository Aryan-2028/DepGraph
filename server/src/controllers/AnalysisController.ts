import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import type { AnalysisService } from '../services/AnalysisService.js';

export class AnalysisController {
  constructor(private readonly analysisService: AnalysisService) {}

  getBuildOrder = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const result = await this.analysisService.getBuildOrder(req.auth!, req.params.projectId);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  };

  getCycles = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const result = await this.analysisService.getCycles(req.auth!, req.params.projectId);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  };

  getImpact = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const result = await this.analysisService.getImpact(
        req.auth!,
        req.params.projectId,
        req.params.moduleId
      );
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  };

  getCriticalPath = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const result = await this.analysisService.getCriticalPath(req.auth!, req.params.projectId);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  };
}
