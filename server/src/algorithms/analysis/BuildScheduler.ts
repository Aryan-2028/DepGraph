import type { BuildBatch, BuildPlanResult } from '@depgraph/shared';
import type { IBuildPlanner, IReadOnlyDependencyGraph } from '../../interfaces/IGraph.js';
import { CycleDetector } from '../cycle-detection/CycleDetector.js';
import { KahnsTopologicalSort } from '../sorting/TopologicalSort.js';

/**
 * Generates an executable build schedule with parallel execution batches.
 *
 * Blocks execution if Tarjan's CycleDetector identifies unresolved cycles.
 *
 * Time Complexity: O(V + E)
 * Space Complexity: O(V + E)
 */
export class BuildScheduler implements IBuildPlanner {
  private readonly cycleDetector = new CycleDetector();
  private readonly topologicalSort = new KahnsTopologicalSort();

  createPlan(graph: IReadOnlyDependencyGraph): BuildPlanResult {
    const cycles = this.cycleDetector.detect(graph);
    if (cycles.hasCycles) {
      return {
        canExecute: false,
        blockedReason: cycles.summary,
        executionOrder: [],
        batches: [],
        totalSequentialDuration: 0,
        totalParallelDuration: 0,
        reasoning: cycles.cyclicComponents.map((c) => c.diagnostic),
      };
    }

    const topo = this.topologicalSort.sort(graph);
    const batches: BuildBatch[] = topo.batches.map((moduleIds, batchIndex) => {
      let estimatedBatchDuration = 0;
      const moduleNames: string[] = [];

      for (const id of moduleIds) {
        const mod = graph.getModule(id)!;
        moduleNames.push(mod.name);
        if (mod.duration > estimatedBatchDuration) {
          estimatedBatchDuration = mod.duration;
        }
      }

      return {
        batchIndex,
        moduleIds,
        moduleNames,
        estimatedBatchDuration,
      };
    });

    const totalSequentialDuration = graph
      .getAllModules()
      .reduce((sum, mod) => sum + mod.duration, 0);

    const totalParallelDuration = batches.reduce(
      (sum, batch) => sum + batch.estimatedBatchDuration,
      0
    );

    return {
      canExecute: true,
      blockedReason: null,
      executionOrder: topo.order,
      batches,
      totalSequentialDuration,
      totalParallelDuration,
      reasoning: topo.reasoning,
    };
  }
}
