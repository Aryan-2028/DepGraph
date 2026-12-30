import type {
  CreateDependencyInput,
  CreateModuleInput,
  CreateProjectInput,
  DependencyEdgeDTO,
  ModuleDTO,
  ProjectDTO,
  ProjectGraphDTO,
  ProjectSummaryDTO,
  UpdateModuleInput,
  UpdateProjectInput,
} from '@depgraph/shared';
import { DependencyGraph } from '../graph/DependencyGraph.js';
import type {
  AuthContext,
  IDependencyRepository,
  IModuleRepository,
  IProjectRepository,
} from '../interfaces/IRepositories.js';
import { NotFoundError } from '../models/ApiErrors.js';
import { Module } from '../models/Module.js';

export class ProjectService {
  constructor(
    private readonly projectRepo: IProjectRepository,
    private readonly moduleRepo: IModuleRepository,
    private readonly dependencyRepo: IDependencyRepository
  ) {}

  async listProjects(auth: AuthContext): Promise<ProjectSummaryDTO[]> {
    return this.projectRepo.listByUser(auth);
  }

  async ensureOwnedProject(auth: AuthContext, projectId: string): Promise<ProjectDTO> {
    const project = await this.projectRepo.findById(auth, projectId);
    if (!project || project.userId !== auth.userId) {
      throw new NotFoundError(`Project "${projectId}" was not found.`);
    }
    return project;
  }

  async getProjectGraph(auth: AuthContext, projectId: string): Promise<ProjectGraphDTO> {
    const project = await this.ensureOwnedProject(auth, projectId);
    const [modules, dependencies] = await Promise.all([
      this.moduleRepo.listByProject(auth, projectId),
      this.dependencyRepo.listByProject(auth, projectId),
    ]);

    return { project, modules, dependencies };
  }

  async loadDomainGraph(auth: AuthContext, projectId: string): Promise<DependencyGraph> {
    const { modules, dependencies } = await this.getProjectGraph(auth, projectId);
    return DependencyGraph.fromDTOs(projectId, modules, dependencies);
  }

  async createProject(auth: AuthContext, input: CreateProjectInput): Promise<ProjectDTO> {
    return this.projectRepo.create(auth, {
      name: input.name,
      description: input.description,
      isSample: false,
    });
  }

  async updateProject(
    auth: AuthContext,
    projectId: string,
    input: UpdateProjectInput
  ): Promise<ProjectDTO> {
    await this.ensureOwnedProject(auth, projectId);
    const updated = await this.projectRepo.update(auth, projectId, input);
    if (!updated) {
      throw new NotFoundError(`Project "${projectId}" was not found.`);
    }
    return updated;
  }

  async deleteProject(auth: AuthContext, projectId: string): Promise<void> {
    await this.ensureOwnedProject(auth, projectId);
    const deleted = await this.projectRepo.delete(auth, projectId);
    if (!deleted) {
      throw new NotFoundError(`Project "${projectId}" was not found.`);
    }
  }

  async createModule(
    auth: AuthContext,
    projectId: string,
    input: CreateModuleInput
  ): Promise<ModuleDTO> {
    await this.ensureOwnedProject(auth, projectId);

    // Validate domain invariants via Module before persisting
    new Module({
      id: 'pending-validation',
      projectId,
      name: input.name,
      description: input.description,
      duration: input.duration,
      position: input.position,
    });

    return this.moduleRepo.create(auth, projectId, input);
  }

  async updateModule(
    auth: AuthContext,
    projectId: string,
    moduleId: string,
    input: UpdateModuleInput
  ): Promise<ModuleDTO> {
    await this.ensureOwnedProject(auth, projectId);
    const existing = await this.moduleRepo.findById(auth, projectId, moduleId);
    if (!existing) {
      throw new NotFoundError(`Module "${moduleId}" was not found in project "${projectId}".`);
    }

    // Validate domain patch invariants via Module
    const domainModule = Module.fromDTO(existing);
    domainModule.update(input);

    const updated = await this.moduleRepo.update(auth, projectId, moduleId, input);
    if (!updated) {
      throw new NotFoundError(`Module "${moduleId}" was not found in project "${projectId}".`);
    }
    return updated;
  }

  async deleteModule(auth: AuthContext, projectId: string, moduleId: string): Promise<void> {
    await this.ensureOwnedProject(auth, projectId);
    const deleted = await this.moduleRepo.delete(auth, projectId, moduleId);
    if (!deleted) {
      throw new NotFoundError(`Module "${moduleId}" was not found in project "${projectId}".`);
    }
  }

  async createDependency(
    auth: AuthContext,
    projectId: string,
    input: CreateDependencyInput
  ): Promise<DependencyEdgeDTO> {
    const graph = await this.loadDomainGraph(auth, projectId);

    // Enforce graph invariants (missing modules, self-loop, duplicate dependency)
    graph.addDependency(input.sourceModuleId, input.targetModuleId);

    return this.dependencyRepo.create(auth, projectId, input);
  }

  async deleteDependency(
    auth: AuthContext,
    projectId: string,
    dependencyId: string
  ): Promise<void> {
    await this.ensureOwnedProject(auth, projectId);
    const deleted = await this.dependencyRepo.delete(auth, projectId, dependencyId);
    if (!deleted) {
      throw new NotFoundError(
        `Dependency "${dependencyId}" was not found in project "${projectId}".`
      );
    }
  }

  /**
   * Provisions a clearly labeled sample project so first-time users can explore
   * topological sorting, parallel batches, impact analysis, and critical path immediately.
   */
  async createSampleProject(auth: AuthContext): Promise<ProjectGraphDTO> {
    const project = await this.projectRepo.create(auth, {
      name: 'Sample: Microservice Build Pipeline',
      description:
        'Sample dependency graph demonstrating shared libraries, parallel build waves, and a 21s critical path.',
      isSample: true,
    });

    const moduleInputs: CreateModuleInput[] = [
      {
        name: 'shared-types',
        description: 'Canonical TypeScript schemas and shared contracts',
        duration: 2,
        position: { x: 80, y: 180 },
      },
      {
        name: 'core-utils',
        description: 'Logging, configuration, and error primitives',
        duration: 3,
        position: { x: 80, y: 340 },
      },
      {
        name: 'auth-sdk',
        description: 'JWT verification and session middleware',
        duration: 4,
        position: { x: 360, y: 110 },
      },
      {
        name: 'db-client',
        description: 'PostgreSQL query builder and connection pool',
        duration: 5,
        position: { x: 360, y: 290 },
      },
      {
        name: 'api-gateway',
        description: 'REST API server and request routing layer',
        duration: 6,
        position: { x: 660, y: 170 },
      },
      {
        name: 'worker-queue',
        description: 'Asynchronous background job processor',
        duration: 3,
        position: { x: 660, y: 360 },
      },
      {
        name: 'web-frontend',
        description: 'React + Vite production client bundle',
        duration: 7,
        position: { x: 960, y: 200 },
      },
    ];

    const createdModules = await this.moduleRepo.createMany(auth, project.id, moduleInputs);
    const idByName = new Map(createdModules.map((m) => [m.name, m.id]));

    const edgePairs: Array<[string, string]> = [
      ['shared-types', 'auth-sdk'],
      ['core-utils', 'auth-sdk'],
      ['shared-types', 'db-client'],
      ['core-utils', 'db-client'],
      ['auth-sdk', 'api-gateway'],
      ['db-client', 'api-gateway'],
      ['db-client', 'worker-queue'],
      ['shared-types', 'web-frontend'],
      ['api-gateway', 'web-frontend'],
    ];

    const dependencyInputs: CreateDependencyInput[] = edgePairs.map(([source, target]) => ({
      sourceModuleId: idByName.get(source)!,
      targetModuleId: idByName.get(target)!,
    }));

    const createdDependencies = await this.dependencyRepo.createMany(
      auth,
      project.id,
      dependencyInputs
    );

    return {
      project,
      modules: createdModules,
      dependencies: createdDependencies,
    };
  }
}
