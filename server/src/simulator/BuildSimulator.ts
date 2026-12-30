import type {
  BuildEventDTO,
  BuildPlanResult,
  ModuleStatus,
  SimulationSnapshotDTO,
  SimulationStatus,
} from '@depgraph/shared';
import { BuildPlanner } from '../graph/BuildPlanner.js';
import type { IReadOnlyDependencyGraph } from '../interfaces/IGraph.js';
import { BuildEvent } from '../models/BuildEvent.js';
import { CyclicGraphError, GraphDomainError, ModuleNotFoundError } from '../models/GraphErrors.js';

export class InvalidSimulationTransitionError extends GraphDomainError {
  constructor(message: string) {
    super(message, 'INVALID_SIMULATION_TRANSITION', 400);
  }
}

/**
 * Explicit state-machine simulator for software module build execution.
 *
 * Global states:
 *   idle -> running -> (paused <-> running) -> completed | failed
 *
 * Module states:
 *   pending -> ready -> building -> success | failed
 *   pending -> blocked (propagated downstream when an upstream prerequisite fails/blocks)
 *
 * Respects Kahn's parallel execution batches and allows independent branches
 * to keep executing even when a sibling branch fails.
 */
export class BuildSimulator {
  private readonly graph: IReadOnlyDependencyGraph;
  private readonly buildPlan: BuildPlanResult;
  private readonly injectedFailures = new Set<string>();

  private status: SimulationStatus = 'idle';
  private moduleStates = new Map<string, ModuleStatus>();
  private events: BuildEvent[] = [];
  private stepCounter = 0;
  private currentBatchIndex = 0;
  private batchPhase: 'prepare' | 'start_building' | 'resolve_batch' | 'done' = 'prepare';
  private elapsedSimulatedDuration = 0;
  private startedAt: string | null = null;
  private completedAt: string | null = null;

  constructor(
    graph: IReadOnlyDependencyGraph,
    options?: { injectedFailureModuleIds?: string[] }
  ) {
    this.graph = graph;
    const planner = new BuildPlanner();
    const plan = planner.createPlan(graph);

    if (!plan.canExecute) {
      throw new CyclicGraphError(
        plan.blockedReason ??
          'Simulation cannot run while the graph contains circular dependencies.'
      );
    }

    this.buildPlan = plan;

    for (const modId of options?.injectedFailureModuleIds ?? []) {
      if (!this.graph.hasModule(modId)) {
        throw new ModuleNotFoundError(modId);
      }
      this.injectedFailures.add(modId);
    }

    this.initializeModuleStates();
  }

  getStatus(): SimulationStatus {
    return this.status;
  }

  getSnapshot(): SimulationSnapshotDTO {
    const moduleStatesObj: Record<string, ModuleStatus> = {};
    const succeededModuleIds: string[] = [];
    const failedModuleIds: string[] = [];
    const blockedModuleIds: string[] = [];

    for (const [id, state] of this.moduleStates.entries()) {
      moduleStatesObj[id] = state;
      if (state === 'success') succeededModuleIds.push(id);
      else if (state === 'failed') failedModuleIds.push(id);
      else if (state === 'blocked') blockedModuleIds.push(id);
    }

    const totalModules = this.graph.getModuleCount();
    const completedCount =
      succeededModuleIds.length + failedModuleIds.length + blockedModuleIds.length;
    const progressPercent =
      totalModules === 0 ? 100 : Math.round((completedCount / totalModules) * 100);

    return {
      status: this.status,
      currentStep: this.stepCounter,
      currentBatchIndex: this.currentBatchIndex,
      totalBatches: this.buildPlan.batches.length,
      totalModules,
      completedCount,
      progressPercent,
      elapsedSimulatedDuration: this.elapsedSimulatedDuration,
      moduleStates: moduleStatesObj,
      failedModuleIds,
      blockedModuleIds,
      succeededModuleIds,
      events: this.events.map((e) => e.toJSON()),
    };
  }

  getEvents(): BuildEventDTO[] {
    return this.events.map((e) => e.toJSON());
  }

  getTimestamps(): { startedAt: string | null; completedAt: string | null } {
    return {
      startedAt: this.startedAt,
      completedAt: this.completedAt,
    };
  }

  setInjectedFailures(moduleIds: string[]): void {
    if (this.status !== 'idle') {
      throw new InvalidSimulationTransitionError(
        'Injected failures can only be reconfigured while the simulator is idle. Reset first.'
      );
    }
    this.injectedFailures.clear();
    for (const modId of moduleIds) {
      if (!this.graph.hasModule(modId)) {
        throw new ModuleNotFoundError(modId);
      }
      this.injectedFailures.add(modId);
    }
  }

  start(): SimulationSnapshotDTO {
    if (this.status !== 'idle') {
      throw new InvalidSimulationTransitionError(
        `Cannot start simulation from state "${this.status}". Reset first.`
      );
    }

    this.startedAt = new Date().toISOString();
    this.completedAt = null;
    this.status = 'running';

    this.recordEvent({
      type: 'simulation_started',
      message:
        this.graph.getModuleCount() === 0
          ? 'Simulation started on an empty graph.'
          : `Simulation started across ${this.buildPlan.batches.length} execution batch(es).`,
    });

    if (this.graph.getModuleCount() === 0) {
      this.finishSimulation();
    }

    return this.getSnapshot();
  }

  pause(): SimulationSnapshotDTO {
    if (this.status !== 'running') {
      throw new InvalidSimulationTransitionError(
        `Cannot pause simulation from state "${this.status}".`
      );
    }
    this.status = 'paused';
    this.recordEvent({
      type: 'simulation_paused',
      message: 'Simulation paused by user.',
    });
    return this.getSnapshot();
  }

  resume(): SimulationSnapshotDTO {
    if (this.status !== 'paused') {
      throw new InvalidSimulationTransitionError(
        `Cannot resume simulation from state "${this.status}".`
      );
    }
    this.status = 'running';
    this.recordEvent({
      type: 'simulation_resumed',
      message: 'Simulation resumed.',
    });
    return this.getSnapshot();
  }

  reset(): SimulationSnapshotDTO {
    this.status = 'idle';
    this.stepCounter = 0;
    this.currentBatchIndex = 0;
    this.batchPhase = 'prepare';
    this.elapsedSimulatedDuration = 0;
    this.startedAt = null;
    this.completedAt = null;
    this.events = [];
    this.initializeModuleStates();
    return this.getSnapshot();
  }

  /**
   * Advances the simulation by one deterministic phase:
   * - If idle, starts automatically.
   * - If paused, resumes and executes the next step.
   * - Within each batch:
   *   1) 'prepare': transitions unblocked pending modules in the batch to 'ready'.
   *   2) 'start_building': transitions 'ready' modules to 'building'.
   *   3) 'resolve_batch': resolves 'building' modules to 'success' or 'failed',
   *      propagates 'blocked' downstream via BFS on failure, and advances batch index.
   */
  step(): SimulationSnapshotDTO {
    if (this.status === 'completed' || this.status === 'failed') {
      return this.getSnapshot();
    }

    if (this.status === 'idle') {
      const startedSnapshot = this.start();
      if (startedSnapshot.status !== 'running') {
        return startedSnapshot;
      }
    } else if (this.status === 'paused') {
      this.resume();
    }

    // Advance past any batch whose modules were all already blocked by earlier failures.
    while (this.currentBatchIndex < this.buildPlan.batches.length) {
      const batch = this.buildPlan.batches[this.currentBatchIndex];
      const activeIds = batch.moduleIds.filter((id) => {
        const state = this.moduleStates.get(id);
        return state !== 'blocked' && state !== 'success' && state !== 'failed';
      });

      if (activeIds.length === 0) {
        this.currentBatchIndex += 1;
        this.batchPhase = 'prepare';
        continue;
      }

      if (this.batchPhase === 'prepare') {
        this.recordEvent({
          type: 'batch_started',
          batchIndex: batch.batchIndex,
          message: `Batch ${batch.batchIndex + 1} prepared (${activeIds.length} runnable module(s)).`,
        });

        for (const id of activeIds) {
          this.transitionModule(id, 'ready', 'module_ready', batch.batchIndex);
        }
        this.batchPhase = 'start_building';
        return this.getSnapshot();
      }

      if (this.batchPhase === 'start_building') {
        for (const id of activeIds) {
          if (this.moduleStates.get(id) === 'ready') {
            this.transitionModule(id, 'building', 'module_building', batch.batchIndex);
          }
        }
        this.batchPhase = 'resolve_batch';
        return this.getSnapshot();
      }

      if (this.batchPhase === 'resolve_batch') {
        let maxExecutedDuration = 0;
        const newlyFailedIds: string[] = [];

        for (const id of activeIds) {
          if (this.moduleStates.get(id) !== 'building') continue;

          const mod = this.graph.getModule(id)!;
          if (mod.duration > maxExecutedDuration) {
            maxExecutedDuration = mod.duration;
          }

          if (this.injectedFailures.has(id)) {
            this.transitionModule(id, 'failed', 'module_failed', batch.batchIndex);
            newlyFailedIds.push(id);
          } else {
            this.transitionModule(id, 'success', 'module_succeeded', batch.batchIndex);
          }
        }

        this.elapsedSimulatedDuration += maxExecutedDuration;

        // Propagate blocked state to all reachable downstream dependents of failed modules.
        if (newlyFailedIds.length > 0) {
          this.propagateBlockedDownstream(newlyFailedIds, batch.batchIndex);
        }

        this.currentBatchIndex += 1;
        this.batchPhase = 'prepare';

        // Advance past any trailing batches whose modules are already blocked
        while (this.currentBatchIndex < this.buildPlan.batches.length) {
          const nextBatch = this.buildPlan.batches[this.currentBatchIndex];
          const hasActive = nextBatch.moduleIds.some((id) => {
            const s = this.moduleStates.get(id);
            return s !== 'blocked' && s !== 'success' && s !== 'failed';
          });
          if (hasActive) break;
          this.currentBatchIndex += 1;
        }
        break;
      }
    }

    if (this.currentBatchIndex >= this.buildPlan.batches.length) {
      this.finishSimulation();
    }

    return this.getSnapshot();
  }

  /**
   * Executes all remaining steps until the simulation reaches 'completed' or 'failed'.
   */
  runToCompletion(): SimulationSnapshotDTO {
    if (this.status === 'idle') {
      this.start();
    } else if (this.status === 'paused') {
      this.resume();
    }

    while (this.status === 'running') {
      this.step();
    }

    return this.getSnapshot();
  }

  private initializeModuleStates(): void {
    this.moduleStates.clear();
    for (const mod of this.graph.getAllModules()) {
      this.moduleStates.set(mod.id, 'pending');
    }
  }

  private propagateBlockedDownstream(failedIds: string[], batchIndex: number): void {
    const queue: string[] = [...failedIds];
    const visited = new Set<string>(failedIds);
    let head = 0;

    while (head < queue.length) {
      const currentId = queue[head++];
      for (const dependentId of this.graph.getDependents(currentId)) {
        if (visited.has(dependentId)) continue;
        visited.add(dependentId);

        const currentState = this.moduleStates.get(dependentId);
        if (currentState === 'pending' || currentState === 'ready') {
          this.transitionModule(
            dependentId,
            'blocked',
            'module_blocked',
            batchIndex,
            `Blocked because upstream dependency "${this.graph.getModule(currentId)?.name ?? currentId}" failed.`
          );
        }

        queue.push(dependentId);
      }
    }
  }

  private finishSimulation(): void {
    this.batchPhase = 'done';
    this.completedAt = new Date().toISOString();

    const hasFailure = Array.from(this.moduleStates.values()).some((s) => s === 'failed');
    if (hasFailure) {
      this.status = 'failed';
      this.recordEvent({
        type: 'simulation_failed',
        message: 'Simulation finished with module failure(s) and downstream blocked modules.',
      });
    } else {
      this.status = 'completed';
      this.recordEvent({
        type: 'simulation_completed',
        message: `Simulation completed successfully in ${this.elapsedSimulatedDuration}s simulated time.`,
      });
    }
  }

  private transitionModule(
    moduleId: string,
    newStatus: ModuleStatus,
    eventType: BuildEventDTO['type'],
    batchIndex: number,
    customMessage?: string
  ): void {
    const mod = this.graph.getModule(moduleId);
    const previousStatus = this.moduleStates.get(moduleId) ?? null;
    this.moduleStates.set(moduleId, newStatus);

    const name = mod?.name ?? moduleId;
    const defaultMessage =
      eventType === 'module_ready'
        ? `Module "${name}" prerequisites satisfied (ready).`
        : eventType === 'module_building'
          ? `Building "${name}" (${mod?.duration ?? 0}s)...`
          : eventType === 'module_succeeded'
            ? `Module "${name}" succeeded.`
            : eventType === 'module_failed'
              ? `Module "${name}" failed during build.`
              : `Module "${name}" transitioned to ${newStatus}.`;

    this.recordEvent({
      type: eventType,
      moduleId,
      moduleName: name,
      previousStatus,
      newStatus,
      batchIndex,
      message: customMessage ?? defaultMessage,
    });
  }

  private recordEvent(params: {
    type: BuildEventDTO['type'];
    moduleId?: string | null;
    moduleName?: string | null;
    previousStatus?: ModuleStatus | null;
    newStatus?: ModuleStatus | null;
    batchIndex?: number | null;
    message: string;
  }): void {
    this.stepCounter += 1;
    this.events.push(
      new BuildEvent({
        step: this.stepCounter,
        elapsedTime: this.elapsedSimulatedDuration,
        type: params.type,
        moduleId: params.moduleId ?? null,
        moduleName: params.moduleName ?? null,
        previousStatus: params.previousStatus ?? null,
        newStatus: params.newStatus ?? null,
        batchIndex: params.batchIndex ?? null,
        message: params.message,
      })
    );
  }
}
