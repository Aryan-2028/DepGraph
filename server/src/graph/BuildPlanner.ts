import type { BuildPlanResult, TopologicalOrderResult } from '@depgraph/shared';
import { BuildScheduler } from '../algorithms/analysis/BuildScheduler.js';
import { CycleDetector } from '../algorithms/cycle-detection/CycleDetector.js';
import { KahnsTopologicalSort } from '../algorithms/sorting/TopologicalSort.js';
import type {
  IBuildPlanner,
  ICycleDetector,
  IReadOnlyDependencyGraph,
  ITopologicalSorter,
} from '../interfaces/IGraph.js';
import { CyclicGraphError } from '../models/GraphErrors.js';

/**
 * High-level planner responsible for validating build readiness,
 * computing topological build order, and generating parallel execution batches.
 */
export class BuildPlanner implements IBuildPlanner {
  private readonly cycleDetector: ICycleDetector;
  private readonly topologicalSorter: ITopologicalSorter;
  private readonly scheduler: IBuildPlanner;

  constructor(deps?: {
    cycleDetector?: ICycleDetector;
    topologicalSorter?: ITopologicalSorter;
    scheduler?: IBuildPlanner;
  }) {
    this.cycleDetector = deps?.cycleDetector ?? new CycleDetector();
    this.topologicalSorter = deps?.topologicalSorter ?? new KahnsTopologicalSort();
    this.scheduler = deps?.scheduler ?? new BuildScheduler();
  }

  isExecutionReady(graph: IReadOnlyDependencyGraph): boolean {
    return !this.cycleDetector.detect(graph).hasCycles;
  }

  getTopologicalOrder(graph: IReadOnlyDependencyGraph): TopologicalOrderResult {
    return this.topologicalSorter.sort(graph);
  }

  createPlan(graph: IReadOnlyDependencyGraph): BuildPlanResult {
    return this.scheduler.createPlan(graph);
  }

  createPlanOrThrow(graph: IReadOnlyDependencyGraph): BuildPlanResult {
    const plan = this.scheduler.createPlan(graph);
    if (!plan.canExecute) {
      throw new CyclicGraphError(plan.blockedReason ?? undefined);
    }
    return plan;
  }
}
