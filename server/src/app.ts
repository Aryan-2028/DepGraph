import cors from 'cors';
import express, {
  type Express,
  type NextFunction,
  type Request,
  type RequestHandler,
  type Response,
} from 'express';
import { isSupabaseServerConfigured, serverEnv } from './config/env.js';
import { AnalysisController } from './controllers/AnalysisController.js';
import { ProfileController } from './controllers/ProfileController.js';
import { ProjectController } from './controllers/ProjectController.js';
import { SimulationController } from './controllers/SimulationController.js';
import type {
  IDependencyRepository,
  IModuleRepository,
  IProfileRepository,
  IProjectRepository,
  ISimulationRepository,
} from './interfaces/IRepositories.js';
import { requireAuth } from './middleware/auth.js';
import { ValidationError } from './models/ApiErrors.js';
import { GraphDomainError } from './models/GraphErrors.js';
import { SupabaseDependencyRepository } from './repositories/SupabaseDependencyRepository.js';
import { SupabaseModuleRepository } from './repositories/SupabaseModuleRepository.js';
import { SupabaseProfileRepository } from './repositories/SupabaseProfileRepository.js';
import { SupabaseProjectRepository } from './repositories/SupabaseProjectRepository.js';
import { SupabaseSimulationRepository } from './repositories/SupabaseSimulationRepository.js';
import { createProfileRouter } from './routes/profileRoutes.js';
import { createProjectRouter } from './routes/projectRoutes.js';
import { AnalysisService } from './services/AnalysisService.js';
import { ProfileService } from './services/ProfileService.js';
import { ProjectService } from './services/ProjectService.js';
import { SimulationService } from './services/SimulationService.js';

export interface AppDependencies {
  authMiddleware?: RequestHandler;
  projectRepo?: IProjectRepository;
  moduleRepo?: IModuleRepository;
  dependencyRepo?: IDependencyRepository;
  profileRepo?: IProfileRepository;
  simulationRepo?: ISimulationRepository;
}

function parseCorsOrigins(rawOrigin: string): string[] {
  return rawOrigin
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export function createApp(deps?: AppDependencies): Express {
  const app = express();
  const allowedOrigins = parseCorsOrigins(serverEnv.corsOrigin);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error(`Origin "${origin}" is not allowed by CORS policy.`));
      },
      credentials: true,
    })
  );
  app.use(express.json());

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      success: true,
      data: {
        service: 'depgraph-server',
        status: 'ok',
        supabaseConfigured: isSupabaseServerConfigured(),
      },
    });
  });

  const authMiddleware = deps?.authMiddleware ?? requireAuth;
  const projectRepo = deps?.projectRepo ?? new SupabaseProjectRepository();
  const moduleRepo = deps?.moduleRepo ?? new SupabaseModuleRepository();
  const dependencyRepo = deps?.dependencyRepo ?? new SupabaseDependencyRepository();
  const profileRepo = deps?.profileRepo ?? new SupabaseProfileRepository();
  const simulationRepo = deps?.simulationRepo ?? new SupabaseSimulationRepository();

  const projectService = new ProjectService(projectRepo, moduleRepo, dependencyRepo);
  const analysisService = new AnalysisService(projectService);
  const profileService = new ProfileService(profileRepo);
  const simulationService = new SimulationService(projectService, simulationRepo);

  const projectController = new ProjectController(projectService);
  const analysisController = new AnalysisController(analysisService);
  const profileController = new ProfileController(profileService);
  const simulationController = new SimulationController(simulationService);

  app.use(
    '/api/projects',
    createProjectRouter(
      authMiddleware,
      projectController,
      analysisController,
      simulationController
    )
  );
  app.use('/api/profile', createProfileRouter(authMiddleware, profileController));

  app.use((_req: Request, res: Response) => {
    res.status(404).json({
      success: false,
      error: {
        code: 'ROUTE_NOT_FOUND',
        message: 'Requested API endpoint does not exist.',
      },
    });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ValidationError) {
      res.status(err.statusCode).json({
        success: false,
        error: {
          code: err.code,
          message: err.message,
          details: err.details,
        },
      });
      return;
    }

    if (err instanceof GraphDomainError) {
      res.status(err.statusCode).json({
        success: false,
        error: {
          code: err.code,
          message: err.message,
        },
      });
      return;
    }

    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message,
      },
    });
  });

  return app;
}
