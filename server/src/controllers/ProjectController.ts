import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import type { ProjectService } from '../services/ProjectService.js';

export class ProjectController {
  constructor(private readonly projectService: ProjectService) {}

  listProjects = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const projects = await this.projectService.listProjects(req.auth!);
      res.json({ success: true, data: projects });
    } catch (err) {
      next(err);
    }
  };

  getProjectGraph = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const graph = await this.projectService.getProjectGraph(req.auth!, req.params.projectId);
      res.json({ success: true, data: graph });
    } catch (err) {
      next(err);
    }
  };

  createProject = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const project = await this.projectService.createProject(req.auth!, req.body);
      res.status(201).json({ success: true, data: project });
    } catch (err) {
      next(err);
    }
  };

  createSampleProject = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const sampleGraph = await this.projectService.createSampleProject(req.auth!);
      res.status(201).json({ success: true, data: sampleGraph });
    } catch (err) {
      next(err);
    }
  };

  updateProject = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const project = await this.projectService.updateProject(
        req.auth!,
        req.params.projectId,
        req.body
      );
      res.json({ success: true, data: project });
    } catch (err) {
      next(err);
    }
  };

  deleteProject = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      await this.projectService.deleteProject(req.auth!, req.params.projectId);
      res.json({ success: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  };

  createModule = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const created = await this.projectService.createModule(
        req.auth!,
        req.params.projectId,
        req.body
      );
      res.status(201).json({ success: true, data: created });
    } catch (err) {
      next(err);
    }
  };

  updateModule = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const updated = await this.projectService.updateModule(
        req.auth!,
        req.params.projectId,
        req.params.moduleId,
        req.body
      );
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  };

  deleteModule = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      await this.projectService.deleteModule(
        req.auth!,
        req.params.projectId,
        req.params.moduleId
      );
      res.json({ success: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  };

  createDependency = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const created = await this.projectService.createDependency(
        req.auth!,
        req.params.projectId,
        req.body
      );
      res.status(201).json({ success: true, data: created });
    } catch (err) {
      next(err);
    }
  };

  deleteDependency = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      await this.projectService.deleteDependency(
        req.auth!,
        req.params.projectId,
        req.params.dependencyId
      );
      res.json({ success: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  };
}
