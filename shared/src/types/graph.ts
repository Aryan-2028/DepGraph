/**
 * Lifecycle status of an individual module during graph editing and build simulation.
 */
export type ModuleStatus =
  | 'pending'
  | 'ready'
  | 'building'
  | 'success'
  | 'failed'
  | 'blocked';

/**
 * 2D canvas coordinates persisted for visual layout in React Flow.
 */
export interface NodePosition {
  x: number;
  y: number;
}

/**
 * Canonical serializable representation of a software module node.
 */
export interface ModuleDTO {
  id: string;
  projectId: string;
  name: string;
  description: string;
  /** Estimated build duration in seconds (must be >= 0). */
  duration: number;
  status: ModuleStatus;
  position: NodePosition;
  createdAt: string;
  updatedAt: string;
}

export interface CreateModuleInput {
  name: string;
  description?: string;
  duration: number;
  position?: NodePosition;
}

export interface UpdateModuleInput {
  name?: string;
  description?: string;
  duration?: number;
  status?: ModuleStatus;
  position?: NodePosition;
}

/**
 * Directed dependency edge: sourceModuleId -> targetModuleId.
 * Convention: targetModuleId depends on sourceModuleId (prerequisite -> dependent).
 */
export interface DependencyEdgeDTO {
  id: string;
  projectId: string;
  sourceModuleId: string;
  targetModuleId: string;
  createdAt: string;
}

export interface CreateDependencyInput {
  sourceModuleId: string;
  targetModuleId: string;
}

/**
 * Project container owning a dependency graph and its simulation history.
 */
export interface ProjectDTO {
  id: string;
  userId: string;
  name: string;
  description: string;
  isSample: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProjectInput {
  name: string;
  description?: string;
}

export interface UpdateProjectInput {
  name?: string;
  description?: string;
}

export interface ProjectSummaryDTO extends ProjectDTO {
  moduleCount: number;
  dependencyCount: number;
}

export interface ProjectGraphDTO {
  project: ProjectDTO;
  modules: ModuleDTO[];
  dependencies: DependencyEdgeDTO[];
}

export interface ProfileDTO {
  id: string;
  displayName: string;
  email: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateProfileInput {
  displayName: string;
}

