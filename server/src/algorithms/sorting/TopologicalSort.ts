import type { TopologicalOrderResult, TopologicalStep } from '@depgraph/shared';
import type { IReadOnlyDependencyGraph, ITopologicalSorter } from '../../interfaces/IGraph.js';

/**
 * Manual implementation of Kahn's Topological Sorting algorithm.
 *
 * Produces both a linear valid build order and level-by-level parallel batches
 * (modules whose prerequisites are all satisfied in earlier batches), together
 * with step-by-step reasoning and cycle detection when unprocessed nodes remain.
 *
 * Time Complexity: O(V + E)
 * Space Complexity: O(V + E)
 */
export class KahnsTopologicalSort implements ITopologicalSorter {
  sort(graph: IReadOnlyDependencyGraph): TopologicalOrderResult {
    const modules = graph.getAllModules();
    if (modules.length === 0) {
      return {
        isValidDag: true,
        order: [],
        batches: [],
        unprocessedModuleIds: [],
        steps: [],
        reasoning: ['The graph is empty; no modules require scheduling.'],
      };
    }

    // Step 1: Initialize in-degrees for every module in O(V).
    const inDegree = new Map<string, number>();
    for (const mod of modules) {
      inDegree.set(mod.id, graph.getInDegree(mod.id));
    }

    // Step 2: Enqueue all zero-indegree modules into the initial ready queue.
    let currentWaveQueue: string[] = [];
    for (const mod of modules) {
      if ((inDegree.get(mod.id) ?? 0) === 0) {
        currentWaveQueue.push(mod.id);
      }
    }

    const order: string[] = [];
    const batches: string[][] = [];
    const steps: TopologicalStep[] = [];
    const reasoning: string[] = [];
    const processed = new Set<string>();

    let batchIndex = 0;

    // Step 3: Process ready modules wave-by-wave using a manual queue pointer.
    while (currentWaveQueue.length > 0) {
      const batchModuleIds: string[] = [];
      const batchModuleNames: string[] = [];
      const unlockedModuleIds: string[] = [];
      const nextWaveQueue: string[] = [];

      let head = 0;
      while (head < currentWaveQueue.length) {
        const moduleId = currentWaveQueue[head++];
        const mod = graph.getModule(moduleId)!;

        processed.add(moduleId);
        order.push(moduleId);
        batchModuleIds.push(moduleId);
        batchModuleNames.push(mod.name);

        for (const dependentId of graph.getDependents(moduleId)) {
          const nextInDegree = (inDegree.get(dependentId) ?? 0) - 1;
          inDegree.set(dependentId, nextInDegree);
          if (nextInDegree === 0) {
            nextWaveQueue.push(dependentId);
            unlockedModuleIds.push(dependentId);
          }
        }
      }

      batches.push(batchModuleIds);

      const unlockedNames = unlockedModuleIds.map((id) => graph.getModule(id)?.name ?? id);
      const explanation =
        unlockedNames.length > 0
          ? `Batch ${batchIndex + 1}: [${batchModuleNames.join(', ')}] had in-degree 0 and unlocked [${unlockedNames.join(', ')}].`
          : `Batch ${batchIndex + 1}: [${batchModuleNames.join(', ')}] had in-degree 0 and completed with no remaining downstream unlocks.`;

      steps.push({
        batchIndex,
        readyModuleIds: batchModuleIds,
        readyModuleNames: batchModuleNames,
        unlockedModuleIds,
        explanation,
      });
      reasoning.push(explanation);

      currentWaveQueue = nextWaveQueue;
      batchIndex += 1;
    }

    // Step 4: Any remaining unprocessed modules indicate a cycle.
    const unprocessedModuleIds = modules
      .filter((mod) => !processed.has(mod.id))
      .map((mod) => mod.id);

    const isValidDag = unprocessedModuleIds.length === 0;
    if (!isValidDag) {
      const unprocessedNames = unprocessedModuleIds.map((id) => graph.getModule(id)?.name ?? id);
      reasoning.push(
        `Cycle detected: ${unprocessedModuleIds.length} module(s) [${unprocessedNames.join(', ')}] never reached in-degree 0.`
      );
    }

    return {
      isValidDag,
      order,
      batches,
      unprocessedModuleIds,
      steps,
      reasoning,
    };
  }
}
