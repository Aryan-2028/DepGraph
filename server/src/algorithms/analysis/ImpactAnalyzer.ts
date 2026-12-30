import type { ImpactAnalysisResult } from '@depgraph/shared';
import type { IImpactAnalyzer, IReadOnlyDependencyGraph } from '../../interfaces/IGraph.js';
import { ModuleNotFoundError } from '../../models/GraphErrors.js';
import { BreadthFirstTraversal } from '../traversal/BFS.js';

/**
 * Analyzes downstream impact when a module changes or fails.
 *
 * Distinguishes direct dependents (distance = 1) from indirect dependents (distance >= 2)
 * using manual Breadth-First Search along outgoing dependency edges.
 *
 * Time Complexity: O(V + E)
 * Space Complexity: O(V)
 */
export class ImpactAnalyzer implements IImpactAnalyzer {
  private readonly bfs = new BreadthFirstTraversal();

  analyze(graph: IReadOnlyDependencyGraph, moduleId: string): ImpactAnalysisResult {
    const sourceModule = graph.getModule(moduleId);
    if (!sourceModule) {
      throw new ModuleNotFoundError(moduleId);
    }

    const traversal = this.bfs.traverse(graph, moduleId, 'dependents');

    const directDependentIds: string[] = [];
    const indirectDependentIds: string[] = [];
    const allAffectedModuleIds: string[] = [];
    const affectedDepthMap: Record<string, number> = {};

    for (const visitedId of traversal.visitedOrder) {
      if (visitedId === moduleId) {
        continue;
      }
      const depth = traversal.depthByModuleId[visitedId];
      affectedDepthMap[visitedId] = depth;
      allAffectedModuleIds.push(visitedId);

      if (depth === 1) {
        directDependentIds.push(visitedId);
      } else {
        indirectDependentIds.push(visitedId);
      }
    }

    const impactedScopeSet = new Set<string>([moduleId, ...allAffectedModuleIds]);
    const affectedEdgeIds: string[] = [];

    for (const edge of graph.getEdges()) {
      if (
        impactedScopeSet.has(edge.sourceModuleId) &&
        impactedScopeSet.has(edge.targetModuleId) &&
        edge.targetModuleId !== moduleId
      ) {
        affectedEdgeIds.push(edge.id);
      }
    }

    return {
      sourceModuleId: moduleId,
      sourceModuleName: sourceModule.name,
      directDependentIds,
      indirectDependentIds,
      allAffectedModuleIds,
      affectedEdgeIds,
      depthByModuleId: affectedDepthMap,
      totalImpactedCount: allAffectedModuleIds.length,
    };
  }
}
