import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import type { SimulationService } from '../services/SimulationService.js';

export class SimulationController {
  constructor(private readonly simulationService: SimulationService) {}

  listSimulations = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const list = await this.simulationService.listSimulations(
        req.auth!,
        req.params.projectId
      );
      res.json({ success: true, data: list });
    } catch (err) {
      next(err);
    }
  };

  getSimulation = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const sim = await this.simulationService.getSimulation(
        req.auth!,
        req.params.projectId,
        req.params.simulationId
      );
      res.json({ success: true, data: sim });
    } catch (err) {
      next(err);
    }
  };

  createSimulation = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const created = await this.simulationService.createSimulation(
        req.auth!,
        req.params.projectId,
        req.body
      );
      res.status(201).json({ success: true, data: created });
    } catch (err) {
      next(err);
    }
  };
}
