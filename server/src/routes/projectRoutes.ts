import { Router, type RequestHandler } from 'express';
import type { AnalysisController } from '../controllers/AnalysisController.js';
import type { ProjectController } from '../controllers/ProjectController.js';
import type { SimulationController } from '../controllers/SimulationController.js';
import { validateBody, validateParams } from '../middleware/validate.js';
import {
  createDependencySchema,
  createModuleSchema,
  createProjectSchema,
  createSimulationSchema,
  dependencyRouteParamsSchema,
  moduleRouteParamsSchema,
  projectIdParamsSchema,
  simulationRouteParamsSchema,
  updateModuleSchema,
  updateProjectSchema,
} from '../validators/graphSchemas.js';

export function createProjectRouter(
  authMiddleware: RequestHandler,
  projectController: ProjectController,
  analysisController: AnalysisController,
  simulationController: SimulationController
): Router {
  const router = Router();

  router.use(authMiddleware);

  // Projects
  router.get('/', projectController.listProjects);
  router.post('/', validateBody(createProjectSchema), projectController.createProject);
  router.post('/sample', projectController.createSampleProject);

  router.get(
    '/:projectId',
    validateParams(projectIdParamsSchema),
    projectController.getProjectGraph
  );
  router.patch(
    '/:projectId',
    validateParams(projectIdParamsSchema),
    validateBody(updateProjectSchema),
    projectController.updateProject
  );
  router.delete(
    '/:projectId',
    validateParams(projectIdParamsSchema),
    projectController.deleteProject
  );

  // Modules
  router.post(
    '/:projectId/modules',
    validateParams(projectIdParamsSchema),
    validateBody(createModuleSchema),
    projectController.createModule
  );
  router.patch(
    '/:projectId/modules/:moduleId',
    validateParams(moduleRouteParamsSchema),
    validateBody(updateModuleSchema),
    projectController.updateModule
  );
  router.delete(
    '/:projectId/modules/:moduleId',
    validateParams(moduleRouteParamsSchema),
    projectController.deleteModule
  );

  // Dependencies
  router.post(
    '/:projectId/dependencies',
    validateParams(projectIdParamsSchema),
    validateBody(createDependencySchema),
    projectController.createDependency
  );
  router.delete(
    '/:projectId/dependencies/:dependencyId',
    validateParams(dependencyRouteParamsSchema),
    projectController.deleteDependency
  );

  // Graph Analysis Endpoints
  router.get(
    '/:projectId/build-order',
    validateParams(projectIdParamsSchema),
    analysisController.getBuildOrder
  );
  router.get(
    '/:projectId/cycles',
    validateParams(projectIdParamsSchema),
    analysisController.getCycles
  );
  router.get(
    '/:projectId/impact/:moduleId',
    validateParams(moduleRouteParamsSchema),
    analysisController.getImpact
  );
  router.get(
    '/:projectId/critical-path',
    validateParams(projectIdParamsSchema),
    analysisController.getCriticalPath
  );

  // Build Simulations
  router.get(
    '/:projectId/simulations',
    validateParams(projectIdParamsSchema),
    simulationController.listSimulations
  );
  router.post(
    '/:projectId/simulations',
    validateParams(projectIdParamsSchema),
    validateBody(createSimulationSchema),
    simulationController.createSimulation
  );
  router.get(
    '/:projectId/simulations/:simulationId',
    validateParams(simulationRouteParamsSchema),
    simulationController.getSimulation
  );

  return router;
}
