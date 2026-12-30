import type {
  CreateDependencyInput,
  CreateModuleInput,
  CreateProjectInput,
  DependencyEdgeDTO,
  ModuleDTO,
  ProfileDTO,
  ProjectDTO,
  ProjectSummaryDTO,
  SimulationResultDTO,
  UpdateModuleInput,
  UpdateProfileInput,
  UpdateProjectInput,
} from '@depgraph/shared';

export interface AuthContext {
  userId: string;
  email?: string;
  accessToken: string;
}

export interface IProjectRepository {
  listByUser(auth: AuthContext): Promise<ProjectSummaryDTO[]>;
  findById(auth: AuthContext, projectId: string): Promise<ProjectDTO | null>;
  create(
    auth: AuthContext,
    input: CreateProjectInput & { isSample?: boolean }
  ): Promise<ProjectDTO>;
  update(
    auth: AuthContext,
    projectId: string,
    input: UpdateProjectInput
  ): Promise<ProjectDTO | null>;
  delete(auth: AuthContext, projectId: string): Promise<boolean>;
}

export interface IModuleRepository {
  listByProject(auth: AuthContext, projectId: string): Promise<ModuleDTO[]>;
  findById(auth: AuthContext, projectId: string, moduleId: string): Promise<ModuleDTO | null>;
  create(auth: AuthContext, projectId: string, input: CreateModuleInput): Promise<ModuleDTO>;
  createMany(
    auth: AuthContext,
    projectId: string,
    inputs: CreateModuleInput[]
  ): Promise<ModuleDTO[]>;
  update(
    auth: AuthContext,
    projectId: string,
    moduleId: string,
    input: UpdateModuleInput
  ): Promise<ModuleDTO | null>;
  delete(auth: AuthContext, projectId: string, moduleId: string): Promise<boolean>;
}

export interface IDependencyRepository {
  listByProject(auth: AuthContext, projectId: string): Promise<DependencyEdgeDTO[]>;
  findById(
    auth: AuthContext,
    projectId: string,
    dependencyId: string
  ): Promise<DependencyEdgeDTO | null>;
  create(
    auth: AuthContext,
    projectId: string,
    input: CreateDependencyInput
  ): Promise<DependencyEdgeDTO>;
  createMany(
    auth: AuthContext,
    projectId: string,
    inputs: CreateDependencyInput[]
  ): Promise<DependencyEdgeDTO[]>;
  delete(auth: AuthContext, projectId: string, dependencyId: string): Promise<boolean>;
}

export interface IProfileRepository {
  getOwnProfile(auth: AuthContext): Promise<ProfileDTO>;
  updateOwnProfile(auth: AuthContext, input: UpdateProfileInput): Promise<ProfileDTO>;
}

export interface CreateSimulationRecordInput {
  projectId: string;
  status: SimulationResultDTO['status'];
  startedAt: string | null;
  completedAt: string | null;
  results: Omit<SimulationResultDTO, 'id' | 'projectId' | 'status' | 'startedAt' | 'completedAt' | 'createdAt'>;
}

export interface ISimulationRepository {
  listByProject(auth: AuthContext, projectId: string): Promise<SimulationResultDTO[]>;
  findById(
    auth: AuthContext,
    projectId: string,
    simulationId: string
  ): Promise<SimulationResultDTO | null>;
  create(auth: AuthContext, input: CreateSimulationRecordInput): Promise<SimulationResultDTO>;
}

