import type { CreateSimulationInput, SimulationResultDTO } from '@depgraph/shared';
import type { AuthContext, ISimulationRepository } from '../interfaces/IRepositories.js';
import { NotFoundError } from '../models/ApiErrors.js';
import { BuildSimulator } from '../simulator/BuildSimulator.js';
import type { ProjectService } from './ProjectService.js';

export class SimulationService {
  constructor(
    private readonly projectService: ProjectService,
    private readonly simulationRepo: ISimulationRepository
  ) {}

  async listSimulations(auth: AuthContext, projectId: string): Promise<SimulationResultDTO[]> {
    await this.projectService.ensureOwnedProject(auth, projectId);
    return this.simulationRepo.listByProject(auth, projectId);
  }

  async getSimulation(
    auth: AuthContext,
    projectId: string,
    simulationId: string
  ): Promise<SimulationResultDTO> {
    await this.projectService.ensureOwnedProject(auth, projectId);
    const simulation = await this.simulationRepo.findById(auth, projectId, simulationId);
    if (!simulation) {
      throw new NotFoundError(`Simulation "${simulationId}" was not found.`);
    }
    return simulation;
  }

  /**
   * Executes a simulation on the project's DependencyGraph (or persists a
   * verified interactive client snapshot) and stores the structured JSONB result.
   */
  async createSimulation(
    auth: AuthContext,
    projectId: string,
    input: CreateSimulationInput
  ): Promise<SimulationResultDTO> {
    const graph = await this.projectService.loadDomainGraph(auth, projectId);
    const injectedFailureModuleIds = input.injectedFailureModuleIds ?? [];

    // Validate graph readiness (acyclic check) and module IDs via BuildSimulator
    const simulator = new BuildSimulator(graph, { injectedFailureModuleIds });

    const snapshot = input.snapshot ?? simulator.runToCompletion();
    const timestamps = simulator.getTimestamps();
    const now = new Date().toISOString();

    return this.simulationRepo.create(auth, {
      projectId,
      status: snapshot.status,
      startedAt: timestamps.startedAt ?? now,
      completedAt:
        snapshot.status === 'completed' || snapshot.status === 'failed'
          ? (timestamps.completedAt ?? now)
          : null,
      results: {
        totalModules: snapshot.totalModules,
        succeededModuleIds: snapshot.succeededModuleIds,
        failedModuleIds: snapshot.failedModuleIds,
        blockedModuleIds: snapshot.blockedModuleIds,
        injectedFailureModuleIds,
        elapsedSimulatedDuration: snapshot.elapsedSimulatedDuration,
        moduleStates: snapshot.moduleStates,
        events: snapshot.events,
      },
    });
  }
}
