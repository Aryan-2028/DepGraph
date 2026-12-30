import type {
  BuildEventDTO,
  BuildPlanResult,
  DependencyEdgeDTO,
  ModuleDTO,
  ModuleStatus,
  SimulationSnapshotDTO,
  SimulationStatus,
} from '../types';

export type BatchPhase = 'prepare' | 'start_building' | 'resolve_batch' | 'done';

export interface SimulationState {
  status: SimulationStatus;
  currentStep: number;
  currentBatchIndex: number;
  batchPhase: BatchPhase;
  elapsedSimulatedDuration: number;
  moduleStates: Record<string, ModuleStatus>;
  events: BuildEventDTO[];
}

function makeEvent(params: {
  step: number;
  elapsedTime: number;
  type: BuildEventDTO['type'];
  moduleId?: string | null;
  moduleName?: string | null;
  previousStatus?: ModuleStatus | null;
  newStatus?: ModuleStatus | null;
  batchIndex?: number | null;
  message: string;
}): BuildEventDTO {
  return {
    id: `evt-${params.step}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    step: params.step,
    timestamp: new Date().toISOString(),
    elapsedTime: params.elapsedTime,
    type: params.type,
    moduleId: params.moduleId ?? null,
    moduleName: params.moduleName ?? null,
    previousStatus: params.previousStatus ?? null,
    newStatus: params.newStatus ?? null,
    batchIndex: params.batchIndex ?? null,
    message: params.message,
  };
}

export function createInitialSimulationState(modules: ModuleDTO[]): SimulationState {
  const moduleStates: Record<string, ModuleStatus> = {};
  for (const mod of modules) {
    moduleStates[mod.id] = 'pending';
  }
  return {
    status: 'idle',
    currentStep: 0,
    currentBatchIndex: 0,
    batchPhase: 'prepare',
    elapsedSimulatedDuration: 0,
    moduleStates,
    events: [],
  };
}

export function toSimulationSnapshot(
  state: SimulationState,
  buildPlan: BuildPlanResult | null
): SimulationSnapshotDTO {
  const entries = Object.entries(state.moduleStates);
  const succeededModuleIds = entries.filter(([, s]) => s === 'success').map(([id]) => id);
  const failedModuleIds = entries.filter(([, s]) => s === 'failed').map(([id]) => id);
  const blockedModuleIds = entries.filter(([, s]) => s === 'blocked').map(([id]) => id);
  const totalModules = entries.length;
  const completedCount =
    succeededModuleIds.length + failedModuleIds.length + blockedModuleIds.length;

  return {
    status: state.status,
    currentStep: state.currentStep,
    currentBatchIndex: state.currentBatchIndex,
    totalBatches: buildPlan?.batches.length ?? 0,
    totalModules,
    completedCount,
    progressPercent: totalModules === 0 ? 100 : Math.round((completedCount / totalModules) * 100),
    elapsedSimulatedDuration: state.elapsedSimulatedDuration,
    moduleStates: { ...state.moduleStates },
    failedModuleIds,
    blockedModuleIds,
    succeededModuleIds,
    events: state.events,
  };
}

export function advanceSimulationStep(
  prev: SimulationState,
  modules: ModuleDTO[],
  dependencies: DependencyEdgeDTO[],
  buildPlan: BuildPlanResult,
  injectedFailureIds: Set<string>
): SimulationState {
  if (!buildPlan.canExecute) {
    return prev;
  }
  if (prev.status === 'completed' || prev.status === 'failed') {
    return prev;
  }

  const moduleById = new Map(modules.map((m) => [m.id, m]));
  const dependentsBySource = new Map<string, string[]>();
  for (const mod of modules) {
    dependentsBySource.set(mod.id, []);
  }
  for (const dep of dependencies) {
    dependentsBySource.get(dep.sourceModuleId)?.push(dep.targetModuleId);
  }

  let status: SimulationStatus = prev.status;
  let step = prev.currentStep;
  let currentBatchIndex = prev.currentBatchIndex;
  let batchPhase: BatchPhase = prev.batchPhase;
  let elapsed = prev.elapsedSimulatedDuration;
  const moduleStates: Record<string, ModuleStatus> = { ...prev.moduleStates };
  const events: BuildEventDTO[] = [...prev.events];

  const pushEvent = (
    payload: Omit<Parameters<typeof makeEvent>[0], 'step' | 'elapsedTime'>
  ) => {
    step += 1;
    events.push(makeEvent({ ...payload, step, elapsedTime: elapsed }));
  };

  if (status === 'idle') {
    status = 'running';
    pushEvent({
      type: 'simulation_started',
      message:
        modules.length === 0
          ? 'Simulation started on an empty graph.'
          : `Simulation started across ${buildPlan.batches.length} execution batch(es).`,
    });

    if (modules.length === 0) {
      status = 'completed';
      batchPhase = 'done';
      pushEvent({
        type: 'simulation_completed',
        message: 'Simulation completed (0 modules).',
      });
      return {
        status,
        currentStep: step,
        currentBatchIndex,
        batchPhase,
        elapsedSimulatedDuration: elapsed,
        moduleStates,
        events,
      };
    }
  } else if (status === 'paused') {
    status = 'running';
    pushEvent({
      type: 'simulation_resumed',
      message: 'Simulation resumed.',
    });
  }

  while (currentBatchIndex < buildPlan.batches.length) {
    const batch = buildPlan.batches[currentBatchIndex];
    const activeIds = batch.moduleIds.filter((id) => {
      const s = moduleStates[id];
      return s !== 'blocked' && s !== 'success' && s !== 'failed';
    });

    if (activeIds.length === 0) {
      currentBatchIndex += 1;
      batchPhase = 'prepare';
      continue;
    }

    if (batchPhase === 'prepare') {
      pushEvent({
        type: 'batch_started',
        batchIndex: batch.batchIndex,
        message: `Batch ${batch.batchIndex + 1} prepared (${activeIds.length} runnable module(s)).`,
      });
      for (const id of activeIds) {
        const mod = moduleById.get(id);
        const prevStatus = moduleStates[id] ?? 'pending';
        moduleStates[id] = 'ready';
        pushEvent({
          type: 'module_ready',
          moduleId: id,
          moduleName: mod?.name ?? id,
          previousStatus: prevStatus,
          newStatus: 'ready',
          batchIndex: batch.batchIndex,
          message: `Module "${mod?.name ?? id}" prerequisites satisfied (ready).`,
        });
      }
      batchPhase = 'start_building';
      return {
        status,
        currentStep: step,
        currentBatchIndex,
        batchPhase,
        elapsedSimulatedDuration: elapsed,
        moduleStates,
        events,
      };
    }

    if (batchPhase === 'start_building') {
      for (const id of activeIds) {
        if (moduleStates[id] === 'ready') {
          const mod = moduleById.get(id);
          moduleStates[id] = 'building';
          pushEvent({
            type: 'module_building',
            moduleId: id,
            moduleName: mod?.name ?? id,
            previousStatus: 'ready',
            newStatus: 'building',
            batchIndex: batch.batchIndex,
            message: `Building "${mod?.name ?? id}" (${mod?.duration ?? 0}s)...`,
          });
        }
      }
      batchPhase = 'resolve_batch';
      return {
        status,
        currentStep: step,
        currentBatchIndex,
        batchPhase,
        elapsedSimulatedDuration: elapsed,
        moduleStates,
        events,
      };
    }

    if (batchPhase === 'resolve_batch') {
      let maxBatchDuration = 0;
      const newlyFailedIds: string[] = [];

      for (const id of activeIds) {
        if (moduleStates[id] !== 'building') continue;
        const mod = moduleById.get(id);
        if ((mod?.duration ?? 0) > maxBatchDuration) {
          maxBatchDuration = mod?.duration ?? 0;
        }

        if (injectedFailureIds.has(id)) {
          moduleStates[id] = 'failed';
          newlyFailedIds.push(id);
          pushEvent({
            type: 'module_failed',
            moduleId: id,
            moduleName: mod?.name ?? id,
            previousStatus: 'building',
            newStatus: 'failed',
            batchIndex: batch.batchIndex,
            message: `Module "${mod?.name ?? id}" failed during build.`,
          });
        } else {
          moduleStates[id] = 'success';
          pushEvent({
            type: 'module_succeeded',
            moduleId: id,
            moduleName: mod?.name ?? id,
            previousStatus: 'building',
            newStatus: 'success',
            batchIndex: batch.batchIndex,
            message: `Module "${mod?.name ?? id}" succeeded.`,
          });
        }
      }

      elapsed += maxBatchDuration;

      // Propagate blocked state downstream via BFS
      if (newlyFailedIds.length > 0) {
        const queue = [...newlyFailedIds];
        const visited = new Set(newlyFailedIds);
        let head = 0;
        while (head < queue.length) {
          const currentId = queue[head++];
          const sourceName = moduleById.get(currentId)?.name ?? currentId;
          for (const depId of dependentsBySource.get(currentId) ?? []) {
            if (visited.has(depId)) continue;
            visited.add(depId);
            const curState = moduleStates[depId];
            if (curState === 'pending' || curState === 'ready') {
              const depName = moduleById.get(depId)?.name ?? depId;
              moduleStates[depId] = 'blocked';
              pushEvent({
                type: 'module_blocked',
                moduleId: depId,
                moduleName: depName,
                previousStatus: curState,
                newStatus: 'blocked',
                batchIndex: batch.batchIndex,
                message: `Blocked "${depName}" because upstream "${sourceName}" failed.`,
              });
            }
            queue.push(depId);
          }
        }
      }

      currentBatchIndex += 1;
      batchPhase = 'prepare';

      // Advance past any trailing batches whose modules are already blocked
      while (currentBatchIndex < buildPlan.batches.length) {
        const nextBatch = buildPlan.batches[currentBatchIndex];
        const hasActive = nextBatch.moduleIds.some((id) => {
          const s = moduleStates[id];
          return s !== 'blocked' && s !== 'success' && s !== 'failed';
        });
        if (hasActive) break;
        currentBatchIndex += 1;
      }
      break;
    }
  }

  if (currentBatchIndex >= buildPlan.batches.length) {
    batchPhase = 'done';
    const hasFailure = Object.values(moduleStates).some((s) => s === 'failed');
    if (hasFailure) {
      status = 'failed';
      pushEvent({
        type: 'simulation_failed',
        message: 'Simulation finished with module failure(s) and blocked downstream dependents.',
      });
    } else {
      status = 'completed';
      pushEvent({
        type: 'simulation_completed',
        message: `Simulation completed successfully in ${elapsed}s simulated time.`,
      });
    }
  }

  return {
    status,
    currentStep: step,
    currentBatchIndex,
    batchPhase,
    elapsedSimulatedDuration: elapsed,
    moduleStates,
    events,
  };
}
