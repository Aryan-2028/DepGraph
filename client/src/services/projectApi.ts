import type {
  BuildOrderAnalysisDTO,
  CreateDependencyInput,
  CreateModuleInput,
  CreateProjectInput,
  CreateSimulationInput,
  CriticalPathResult,
  CycleDetectionResult,
  DependencyEdgeDTO,
  ImpactAnalysisResult,
  ModuleDTO,
  ProfileDTO,
  ProjectDTO,
  ProjectGraphDTO,
  ProjectSummaryDTO,
  SimulationResultDTO,
  UpdateModuleInput,
  UpdateProfileInput,
  UpdateProjectInput,
} from '../types';
import { apiRequest } from './apiClient';

export const projectApi = {
  listProjects(token: string) {
    return apiRequest<ProjectSummaryDTO[]>('/projects', token);
  },

  createProject(token: string, input: CreateProjectInput) {
    return apiRequest<ProjectDTO>('/projects', token, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  createSampleProject(token: string) {
    return apiRequest<ProjectGraphDTO>('/projects/sample', token, {
      method: 'POST',
    });
  },

  getProjectGraph(token: string, projectId: string) {
    return apiRequest<ProjectGraphDTO>(`/projects/${projectId}`, token);
  },

  updateProject(token: string, projectId: string, input: UpdateProjectInput) {
    return apiRequest<ProjectDTO>(`/projects/${projectId}`, token, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },

  deleteProject(token: string, projectId: string) {
    return apiRequest<{ deleted: boolean }>(`/projects/${projectId}`, token, {
      method: 'DELETE',
    });
  },

  createModule(token: string, projectId: string, input: CreateModuleInput) {
    return apiRequest<ModuleDTO>(`/projects/${projectId}/modules`, token, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  updateModule(
    token: string,
    projectId: string,
    moduleId: string,
    input: UpdateModuleInput
  ) {
    return apiRequest<ModuleDTO>(`/projects/${projectId}/modules/${moduleId}`, token, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },

  deleteModule(token: string, projectId: string, moduleId: string) {
    return apiRequest<{ deleted: boolean }>(
      `/projects/${projectId}/modules/${moduleId}`,
      token,
      { method: 'DELETE' }
    );
  },

  createDependency(token: string, projectId: string, input: CreateDependencyInput) {
    return apiRequest<DependencyEdgeDTO>(`/projects/${projectId}/dependencies`, token, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  deleteDependency(token: string, projectId: string, dependencyId: string) {
    return apiRequest<{ deleted: boolean }>(
      `/projects/${projectId}/dependencies/${dependencyId}`,
      token,
      { method: 'DELETE' }
    );
  },

  getBuildOrder(token: string, projectId: string) {
    return apiRequest<BuildOrderAnalysisDTO>(`/projects/${projectId}/build-order`, token);
  },

  getCycles(token: string, projectId: string) {
    return apiRequest<CycleDetectionResult>(`/projects/${projectId}/cycles`, token);
  },

  getImpact(token: string, projectId: string, moduleId: string) {
    return apiRequest<ImpactAnalysisResult>(
      `/projects/${projectId}/impact/${moduleId}`,
      token
    );
  },

  getCriticalPath(token: string, projectId: string) {
    return apiRequest<CriticalPathResult>(`/projects/${projectId}/critical-path`, token);
  },

  listSimulations(token: string, projectId: string) {
    return apiRequest<SimulationResultDTO[]>(`/projects/${projectId}/simulations`, token);
  },

  createSimulation(token: string, projectId: string, input: CreateSimulationInput) {
    return apiRequest<SimulationResultDTO>(`/projects/${projectId}/simulations`, token, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  getSimulation(token: string, projectId: string, simulationId: string) {
    return apiRequest<SimulationResultDTO>(
      `/projects/${projectId}/simulations/${simulationId}`,
      token
    );
  },

  getProfile(token: string) {
    return apiRequest<ProfileDTO>('/profile', token);
  },

  updateProfile(token: string, input: UpdateProfileInput) {
    return apiRequest<ProfileDTO>('/profile', token, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },
};
