import type {
  IGraphTraversal,
  IReadOnlyDependencyGraph,
  TraversalDirection,
  TraversalResult,
} from '../../interfaces/IGraph.js';
import { ModuleNotFoundError } from '../../models/GraphErrors.js';

/**
 * Manual Depth-First Search (DFS) traversal over a DependencyGraph.
 *
 * Explores each reachable branch as deeply as possible before backtracking.
 *
 * Time Complexity: O(V + E)
 * Space Complexity: O(V) for visited tracking and recursion stack.
 */
export class DepthFirstTraversal implements IGraphTraversal {
  traverse(
    graph: IReadOnlyDependencyGraph,
    startModuleId: string,
    direction: TraversalDirection = 'dependents'
  ): TraversalResult {
    if (!graph.hasModule(startModuleId)) {
      throw new ModuleNotFoundError(startModuleId);
    }

    const visited = new Set<string>();
    const visitedOrder: string[] = [];
    const depthByModuleId: Record<string, number> = {};
    const parentByModuleId: Record<string, string | null> = {};

    const visit = (moduleId: string, depth: number, parentId: string | null): void => {
      visited.add(moduleId);
      visitedOrder.push(moduleId);
      depthByModuleId[moduleId] = depth;
      parentByModuleId[moduleId] = parentId;

      const neighbors =
        direction === 'dependents'
          ? graph.getDependents(moduleId)
          : graph.getPrerequisites(moduleId);

      for (const neighborId of neighbors) {
        if (!visited.has(neighborId)) {
          visit(neighborId, depth + 1, moduleId);
        }
      }
    };

    visit(startModuleId, 0, null);

    return {
      startModuleId,
      direction,
      visitedOrder,
      depthByModuleId,
      parentByModuleId,
    };
  }
}
