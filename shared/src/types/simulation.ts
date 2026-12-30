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
 * Snapshot of live module states and scheduling progress inside a simulation run.
 */
export interface SimulationSnapshotDTO {
  status: SimulationStatus;
  currentStep: number;
  currentBatchIndex: number;
  totalBatches: number;
  totalModules: number;
  completedCount: number;
  progressPercent: number;
  elapsedSimulatedDuration: number;
  moduleStates: Record<string, ModuleStatus>;
  failedModuleIds: string[];
  blockedModuleIds: string[];
  succeededModuleIds: string[];
  events: BuildEventDTO[];
}

/**
 * Request payload to execute/persist a build simulation run on the backend.
 */
export interface CreateSimulationInput {
  /** Optional module IDs configured to fail when reached during simulation. */
  injectedFailureModuleIds?: string[];
  /** Optional pre-stepped client snapshot when saving an interactive run. */
  snapshot?: SimulationSnapshotDTO;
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
  injectedFailureModuleIds: string[];
  elapsedSimulatedDuration: number;
  moduleStates: Record<string, ModuleStatus>;
  events: BuildEventDTO[];
  createdAt?: string;
}
