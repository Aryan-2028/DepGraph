import type { ModuleStatus } from './graph.js';

/**
 * Global state machine values for the BuildSimulator.
 */
export type SimulationStatus =
  | 'idle'
  | 'running'
  | 'paused'
  | 'completed'
  | 'failed';

/**
 * Immutable audit record describing a state transition during build simulation.
 */
export interface BuildEventDTO {
  id: string;
  step: number;
  timestamp: string;
  elapsedTime: number;
  type:
    | 'simulation_started'
    | 'simulation_paused'
    | 'simulation_resumed'
    | 'simulation_reset'
    | 'simulation_completed'
    | 'simulation_failed'
    | 'batch_started'
    | 'module_ready'
    | 'module_building'
    | 'module_succeeded'
    | 'module_failed'
    | 'module_blocked';
  moduleId: string | null;
  moduleName: string | null;
  previousStatus: ModuleStatus | null;
  newStatus: ModuleStatus | null;
  batchIndex: number | null;
  message: string;
}

/**
 * Persisted or live summary of a build simulation run.
 */
export interface SimulationResultDTO {
  id: string;
  projectId: string;
  status: SimulationStatus;
  startedAt: string | null;
  completedAt: string | null;
  totalModules: number;
  succeededModuleIds: string[];
  failedModuleIds: string[];
  blockedModuleIds: string[];
  elapsedSimulatedDuration: number;
  events: BuildEventDTO[];
}
