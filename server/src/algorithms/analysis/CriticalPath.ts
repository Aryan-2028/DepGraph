import type { CriticalPathResult, ModuleScheduleTiming } from '@depgraph/shared';
import type { ICriticalPathAnalyzer, IReadOnlyDependencyGraph } from '../../interfaces/IGraph.js';
import { KahnsTopologicalSort } from '../sorting/TopologicalSort.js';

const SLACK_EPSILON = 1e-9;

/**
 * Calculates the weighted Critical Path on a Directed Acyclic Graph (DAG)
 * using Topological Ordering + Dynamic Programming (Forward & Backward Pass).
 *
 * Explicit scheduling model assumptions:
 * - Unlimited parallel execution capacity (any number of ready modules can build concurrently).
 * - Weighted by module estimated durations (NOT node count).
 *
 * Time Complexity: O(V + E)
 * Space Complexity: O(V + E)
 */
export class CriticalPathAlgorithm implements ICriticalPathAnalyzer {
  private readonly topologicalSort = new KahnsTopologicalSort();

  private static readonly ASSUMPTIONS = [
    'Assumes unlimited parallel execution capacity across independent modules.',
    'Path length is weighted by estimated module build durations rather than hop count.',
  ];

  analyze(graph: IReadOnlyDependencyGraph): CriticalPathResult {
    const topo = this.topologicalSort.sort(graph);

    if (!topo.isValidDag) {
      return {
        isValidDag: false,
        blockedReason: 'Critical path cannot be computed while the graph contains circular dependencies.',
        criticalPathModuleIds: [],
        criticalPathModuleNames: [],
        criticalPathEdgeIds: [],
        criticalModuleIds: [],
        nonCriticalModuleIds: [],
        totalCriticalDuration: 0,
        earliestCompletionTime: 0,
        assumptions: [...CriticalPathAlgorithm.ASSUMPTIONS],
        timings: {},
      };
    }

    const order = topo.order;
    if (order.length === 0) {
      return {
        isValidDag: true,
        blockedReason: null,
        criticalPathModuleIds: [],
        criticalPathModuleNames: [],
        criticalPathEdgeIds: [],
        criticalModuleIds: [],
        nonCriticalModuleIds: [],
        totalCriticalDuration: 0,
        earliestCompletionTime: 0,
        assumptions: [...CriticalPathAlgorithm.ASSUMPTIONS],
        timings: {},
      };
    }

    const earliestStart = new Map<string, number>();
    const earliestFinish = new Map<string, number>();
    const predecessor = new Map<string, string | null>();

    // Forward Pass DP: compute Earliest Start (ES) and Earliest Finish (EF) in O(V + E).
    for (const moduleId of order) {
      const mod = graph.getModule(moduleId)!;
      const prereqs = graph.getPrerequisites(moduleId);

      let maxPrereqFinish = 0;
      let bestPrereqId: string | null = null;

      for (const prereqId of prereqs) {
        const prereqFinish = earliestFinish.get(prereqId) ?? 0;
        if (bestPrereqId === null || prereqFinish > maxPrereqFinish) {
          maxPrereqFinish = prereqFinish;
          bestPrereqId = prereqId;
        }
      }

      earliestStart.set(moduleId, maxPrereqFinish);
      earliestFinish.set(moduleId, maxPrereqFinish + mod.duration);
      predecessor.set(moduleId, bestPrereqId);
    }

    let totalCriticalDuration = 0;
    let endModuleId: string | null = null;

    for (const moduleId of order) {
      const finish = earliestFinish.get(moduleId) ?? 0;
      if (endModuleId === null || finish > totalCriticalDuration) {
        totalCriticalDuration = finish;
        endModuleId = moduleId;
      }
    }

    const latestStart = new Map<string, number>();
    const latestFinish = new Map<string, number>();

    // Backward Pass DP: compute Latest Finish (LF) and Latest Start (LS) in O(V + E).
    for (let i = order.length - 1; i >= 0; i--) {
      const moduleId = order[i];
      const mod = graph.getModule(moduleId)!;
      const dependents = graph.getDependents(moduleId);

      let minDependentStart = totalCriticalDuration;
      if (dependents.size > 0) {
        minDependentStart = Number.POSITIVE_INFINITY;
        for (const depId of dependents) {
          const depLatestStart = latestStart.get(depId) ?? totalCriticalDuration;
          if (depLatestStart < minDependentStart) {
            minDependentStart = depLatestStart;
          }
        }
      }

      latestFinish.set(moduleId, minDependentStart);
      latestStart.set(moduleId, minDependentStart - mod.duration);
    }

    const timings: Record<string, ModuleScheduleTiming> = {};
    const criticalModuleIds: string[] = [];
    const nonCriticalModuleIds: string[] = [];

    for (const moduleId of order) {
      const mod = graph.getModule(moduleId)!;
      const es = earliestStart.get(moduleId) ?? 0;
      const ef = earliestFinish.get(moduleId) ?? 0;
      const ls = latestStart.get(moduleId) ?? 0;
      const lf = latestFinish.get(moduleId) ?? 0;
      const rawSlack = ls - es;
      const slack = Math.abs(rawSlack) < SLACK_EPSILON ? 0 : rawSlack;
      const isCritical = slack === 0;

      if (isCritical) {
        criticalModuleIds.push(moduleId);
      } else {
        nonCriticalModuleIds.push(moduleId);
      }

      timings[moduleId] = {
        moduleId,
        moduleName: mod.name,
        duration: mod.duration,
        earliestStart: es,
        earliestFinish: ef,
        latestStart: ls,
        latestFinish: lf,
        slack,
        isCritical,
      };
    }

    // Reconstruct one longest weighted path from root to endModuleId.
    const criticalPathModuleIds: string[] = [];
    let cursor: string | null = endModuleId;
    while (cursor !== null) {
      criticalPathModuleIds.push(cursor);
      cursor = predecessor.get(cursor) ?? null;
    }
    criticalPathModuleIds.reverse();

    const criticalPathModuleNames = criticalPathModuleIds.map(
      (id) => graph.getModule(id)?.name ?? id
    );

    const criticalPathEdgeIds: string[] = [];
    for (let i = 0; i < criticalPathModuleIds.length - 1; i++) {
      const edge = graph.getEdgeBetween(
        criticalPathModuleIds[i],
        criticalPathModuleIds[i + 1]
      );
      if (edge) {
        criticalPathEdgeIds.push(edge.id);
      }
    }

    return {
      isValidDag: true,
      blockedReason: null,
      criticalPathModuleIds,
      criticalPathModuleNames,
      criticalPathEdgeIds,
      criticalModuleIds,
      nonCriticalModuleIds,
      totalCriticalDuration,
      earliestCompletionTime: totalCriticalDuration,
      assumptions: [...CriticalPathAlgorithm.ASSUMPTIONS],
      timings,
    };
  }
}
